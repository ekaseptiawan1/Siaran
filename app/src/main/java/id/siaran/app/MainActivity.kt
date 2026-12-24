package id.siaran.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Ink = Color(0xFF101426)
private val Purple = Color(0xFF7257F5)
private val Muted = Color(0xFF8990A7)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { SiaranApp() }
    }
}

@Composable
fun SiaranApp() {
    var signedIn by remember { mutableStateOf(false) }
    var register by remember { mutableStateOf(false) }
    MaterialTheme(colorScheme = darkColorScheme(primary = Purple, background = Ink, surface = Color(0xFF1A2035))) {
        Surface(Modifier.fillMaxSize(), color = Ink) {
            if (!signedIn) AuthScreen(register, { register = it }, { signedIn = true })
            else MainScreen(onLogout = { signedIn = false })
        }
    }
}

@Composable
fun AuthScreen(register: Boolean, onMode: (Boolean) -> Unit, onContinue: () -> Unit) {
    var first by remember { mutableStateOf("") }
    var last by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF292052), Ink)))) {
        Column(Modifier.fillMaxWidth().align(Alignment.Center).padding(24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text("SIARAN", color = Color.White, fontSize = 34.sp, fontWeight = FontWeight.Black)
            Text("Terhubung lebih dekat.", color = Muted, fontSize = 16.sp)
            Spacer(Modifier.height(12.dp))
            Text(if (register) "Buat akun" else "Selamat datang kembali", color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
            if (register) {
                OutlinedTextField(first, { first = it }, label = { Text("Nama depan") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(last, { last = it }, label = { Text("Nama belakang") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            }
            OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            OutlinedTextField(password, { password = it }, label = { Text("Password") }, modifier = Modifier.fillMaxWidth(), singleLine = true, visualTransformation = PasswordVisualTransformation())
            Button(onClick = onContinue, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp)) {
                Text(if (register) "Daftar (demo UI)" else "Masuk (demo UI)", fontWeight = FontWeight.Bold)
            }
            TextButton(onClick = { onMode(!register) }, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                Text(if (register) "Sudah punya akun? Masuk" else "Belum punya akun? Daftar")
            }
            Text("Versi prototipe: autentikasi server belum diaktifkan. Jangan gunakan data akun asli.", color = Muted, fontSize = 11.sp)
        }
    }
}

@Composable
fun MainScreen(onLogout: () -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    val titles = listOf("Beranda", "Pesan", "Panggilan", "Live", "Dompet")
    Scaffold(
        containerColor = Ink,
        topBar = {
            TopAppBar(
                title = { Text("Siaran", color = Color.White, fontWeight = FontWeight.Black) },
                actions = { IconButton(onClick = onLogout) { Icon(Icons.Default.Logout, "Keluar", tint = Color.White) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Ink)
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Color(0xFF1A2035)) {
                val icons = listOf(Icons.Default.Home, Icons.Default.Chat, Icons.Default.Call, Icons.Default.Podcasts, Icons.Default.AccountBalanceWallet)
                titles.forEachIndexed { index, title ->
                    NavigationBarItem(selected = tab == index, onClick = { tab = index }, icon = { Icon(icons[index], title) }, label = { Text(title) })
                }
            }
        }
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize()) {
            when (tab) {
                0 -> HomeContent()
                1 -> Placeholder("Pesan", "Chat pribadi dan grup akan tersedia setelah backend pesan dibuat.", Icons.Default.Chat)
                2 -> Placeholder("Panggilan", "Panggilan suara dan video membutuhkan layanan signaling dan WebRTC.", Icons.Default.Call)
                3 -> Placeholder("Siaran langsung", "Live streaming untuk konten umum yang aman dan sesuai usia.", Icons.Default.Podcasts)
                else -> WalletContent()
            }
        }
    }
}

@Composable
fun HomeContent() {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Text("Halo, selamat datang 👋", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
            Text("Temukan percakapan dan komunitas baru.", color = Muted)
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                listOf("Chat", "Telepon", "Video", "Live").forEach { label ->
                    Column(Modifier.weight(1f).background(Color(0xFF202943), RoundedCornerShape(16.dp)).padding(vertical = 18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.FlashOn, null, tint = Purple)
                        Text(label, color = Color.White, fontSize = 12.sp)
                    }
                }
            }
        }
        item { SectionCard("Orang di sekitar", "Fitur lokasi akan meminta izin dan hanya menampilkan pengguna yang memilih untuk terlihat.") }
        item { SectionCard("Temukan komunitas", "Ikuti ruang obrolan berdasarkan minat dan topik favorit.") }
    }
}

@Composable
fun WalletContent() {
    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Dompet poin", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        Column(Modifier.fillMaxWidth().background(Brush.linearGradient(listOf(Purple, Color(0xFF4434A8))), RoundedCornerShape(22.dp)).padding(22.dp)) {
            Text("SALDO POIN", color = Color.White.copy(alpha = .8f), fontSize = 12.sp)
            Text("0 poin", color = Color.White, fontSize = 34.sp, fontWeight = FontWeight.Black)
            Text("Saldo contoh — belum terhubung ke transaksi server.", color = Color.White.copy(alpha = .8f), fontSize = 12.sp)
        }
        SectionCard("Beli poin", "Paket poin dan pembayaran akan diaktifkan setelah integrasi payment gateway dan validasi transaksi server.")
        SectionCard("Riwayat transaksi", "Belum ada transaksi.")
    }
}

@Composable
fun Placeholder(title: String, description: String, icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Column(Modifier.fillMaxSize().padding(28.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(icon, null, tint = Purple, modifier = Modifier.size(52.dp))
        Spacer(Modifier.height(14.dp))
        Text(title, color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
        Text(description, color = Muted)
    }
}

@Composable
fun SectionCard(title: String, body: String) {
    Column(Modifier.fillMaxWidth().background(Color(0xFF202943), RoundedCornerShape(18.dp)).padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        Text(body, color = Muted, fontSize = 13.sp)
    }
}
