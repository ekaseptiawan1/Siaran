import { randomBytes, createHash } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "../server.js";

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128)
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});
const refreshSchema = z.object({ refreshToken: z.string().min(40).max(200) });

type TokenPayload = { sub: string; sid: string };
type AuthRequest = FastifyRequest & { user: TokenPayload };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const publicUser = (user: { id: string; firstName: string; lastName: string; email: string; createdAt: Date }) => ({
  id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email,
  createdAt: user.createdAt.toISOString()
});

async function issueSession(app: FastifyInstance, userId: string) {
  const refreshToken = randomBytes(48).toString("base64url");
  const days = Math.max(1, Math.min(90, Number(process.env.REFRESH_TOKEN_DAYS ?? 30)));
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const session = await prisma.session.create({
    data: { userId, tokenHash: hashToken(refreshToken), expiresAt }
  });
  const accessToken = app.jwt.sign({ sub: userId, sid: session.id });
  return { accessToken, refreshToken, expiresAt: expiresAt.toISOString() };
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const claims = request.user as TokenPayload;
    if (!claims.sub || !claims.sid) throw new Error("Invalid token claims");
    const session = await prisma.session.findFirst({
      where: { id: claims.sid, userId: claims.sub, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true }
    });
    if (!session) return reply.code(401).send({ error: "Sesi tidak berlaku. Silakan masuk kembali." });
  } catch {
    return reply.code(401).send({ error: "Autentikasi diperlukan." });
  }
}

export async function authRoutes(app: FastifyInstance) {
  app.post("/register", { config: { rateLimit: { max: 5, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Data pendaftaran tidak valid. Password minimal 12 karakter." });
    const input = parsed.data;
    const email = input.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return reply.code(409).send({ error: "Email sudah terdaftar." });

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1
    });
    try {
      const user = await prisma.user.create({
        data: { firstName: input.firstName, lastName: input.lastName, email, passwordHash }
      });
      const tokens = await issueSession(app, user.id);
      return reply.code(201).send({ user: publicUser(user), ...tokens });
    } catch (error) {
      // Handles the unique-email race without exposing database details.
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        return reply.code(409).send({ error: "Email sudah terdaftar." });
      }
      throw error;
    }
  });

  app.post("/login", { config: { rateLimit: { max: 8, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Email atau password tidak valid." });
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const valid = user ? await argon2.verify(user.passwordHash, parsed.data.password) : false;
    if (!user || !valid) return reply.code(401).send({ error: "Email atau password salah." });
    const tokens = await issueSession(app, user.id);
    return reply.send({ user: publicUser(user), ...tokens });
  });

  app.post("/refresh", async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Refresh token tidak valid." });
    const oldHash = hashToken(parsed.data.refreshToken);
    const oldSession = await prisma.session.findUnique({
      where: { tokenHash: oldHash }, include: { user: true }
    });
    if (!oldSession || oldSession.revokedAt || oldSession.expiresAt <= new Date()) {
      return reply.code(401).send({ error: "Sesi berakhir. Silakan masuk kembali." });
    }

    const nextRefresh = randomBytes(48).toString("base64url");
    const days = Math.max(1, Math.min(90, Number(process.env.REFRESH_TOKEN_DAYS ?? 30)));
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const rotated = await prisma.$transaction(async tx => {
      const result = await tx.session.updateMany({
        where: { id: oldSession.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() }
      });
      if (result.count !== 1) return false;
      await tx.session.create({
        data: { userId: oldSession.userId, tokenHash: hashToken(nextRefresh), expiresAt }
      });
      return true;
    });
    if (!rotated) return reply.code(401).send({ error: "Sesi sudah digunakan atau berakhir." });
    const accessToken = app.jwt.sign({ sub: oldSession.userId, sid: oldSession.id });
    // The old session is revoked; the replacement session id is retrieved by its unique token hash.
    const newSession = await prisma.session.findUniqueOrThrow({ where: { tokenHash: hashToken(nextRefresh) }, select: { id: true } });
    const newAccessToken = app.jwt.sign({ sub: oldSession.userId, sid: newSession.id });
    void accessToken;
    return reply.send({
      accessToken: newAccessToken, refreshToken: nextRefresh, expiresAt: expiresAt.toISOString(),
      user: publicUser(oldSession.user)
    });
  });

  app.post("/logout", { preHandler: authenticate }, async (request, reply) => {
    const claims = request.user as TokenPayload;
    await prisma.session.updateMany({
      where: { id: claims.sid, userId: claims.sub, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    return reply.send({ status: "ok" });
  });

  app.get("/me", { preHandler: authenticate }, async (request, reply) => {
    const claims = request.user as TokenPayload;
    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, firstName: true, lastName: true, email: true, createdAt: true }
    });
    if (!user) return reply.code(404).send({ error: "Akun tidak ditemukan." });
    return reply.send({ user: publicUser(user) });
  });
}