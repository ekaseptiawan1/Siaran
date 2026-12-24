import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import jwt from "@fastify/jwt";
import { PrismaClient } from "@prisma/client";
import { authRoutes } from "./routes/auth.js";

const required = ["DATABASE_URL", "JWT_ACCESS_SECRET"] as const;
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if ((process.env.JWT_ACCESS_SECRET ?? "").length < 32) {
  throw new Error("JWT_ACCESS_SECRET must contain at least 32 characters.");
}

export const prisma = new PrismaClient();
const app = Fastify({
  logger: true,
  trustProxy: process.env.TRUST_PROXY === "true",
  bodyLimit: 16 * 1024
});

await app.register(helmet);
await app.register(cors, {
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map(v => v.trim()) : false,
  methods: ["GET", "POST"],
  allowedHeaders: ["content-type", "authorization"]
});
await app.register(rateLimit, { global: true, max: 120, timeWindow: "1 minute" });
await app.register(jwt, {
  secret: process.env.JWT_ACCESS_SECRET!,
  sign: { expiresIn: process.env.ACCESS_TOKEN_TTL ?? "15m" }
});

app.get("/health", async () => ({ status: "ok" }));
await app.register(authRoutes, { prefix: "/v1/auth" });

app.setErrorHandler((error, _request, reply) => {
  app.log.error(error);
  if (error.validation) {
    return reply.code(400).send({ error: "Permintaan tidak valid." });
  }
  return reply.code(500).send({ error: "Terjadi kesalahan pada server." });
});

const close = async () => {
  await app.close();
  await prisma.$disconnect();
};
process.on("SIGINT", () => void close().then(() => process.exit(0)));
process.on("SIGTERM", () => void close().then(() => process.exit(0)));

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? "0.0.0.0";
await app.listen({ port, host });