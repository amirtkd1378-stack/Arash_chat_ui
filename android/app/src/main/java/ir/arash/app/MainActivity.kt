package ir.arash.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Night = Color(0xFF07111F)
private val Panel = Color(0xFF10243A)
private val Gold = Color(0xFFF2CE83)
private val Cyan = Color(0xFF78CFFF)
private val White = Color(0xFFEEF7FF)
private val Muted = Color(0xFF9BB1C8)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { ArashApp() }
    }
}

@Composable
private fun ArashApp() {
    var message by remember { mutableStateOf("") }
    var sent by remember { mutableStateOf(listOf<String>()) }
    var selected by remember { mutableStateOf("خانه") }

    MaterialTheme(colorScheme = darkColorScheme(
        background = Night, surface = Panel, primary = Gold,
        onBackground = White, onSurface = White
    )) {
        Column(
            modifier = Modifier.fillMaxSize().background(Night)
                .padding(horizontal = 16.dp, vertical = 14.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()) {
                Column {
                    Text("ARASH", color = Gold, fontSize = 12.sp, letterSpacing = 3.sp)
                    Text("همراه هوشمند پارسی", color = Muted, fontSize = 11.sp)
                }
                Surface(shape = CircleShape, color = Color(0xFF123B35)) {
                    Text("● آنلاین", color = Color(0xFF52E6A0),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                        fontSize = 12.sp)
                }
            }

            Spacer(Modifier.height(18.dp))
            Text("آرش", color = Gold, fontSize = 30.sp, fontWeight = FontWeight.Bold,
                modifier = Modifier.align(Alignment.CenterHorizontally))
            Text("پل میان گذشته و آینده", color = White, fontSize = 14.sp,
                modifier = Modifier.align(Alignment.CenterHorizontally))
            Spacer(Modifier.height(16.dp))

            Card(colors = CardDefaults.cardColors(containerColor = Panel),
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    Text("وضعیت سامانه", color = Gold, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    StatusLine("رابط اپلیکیشن", "فعال")
                    StatusLine("اتصال به هسته ابری", "در انتظار اتصال")
                    StatusLine("حافظه و مأموریت‌ها", "در مرحله اتصال")
                }
            }

            Spacer(Modifier.height(14.dp))
            Text("گفت‌وگو با آرش", color = White, fontSize = 18.sp,
                fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF0B1A2B)),
                shape = RoundedCornerShape(18.dp), modifier = Modifier.weight(1f).fillMaxWidth()) {
                if (sent.isEmpty()) {
                    Column(Modifier.fillMaxSize().padding(20.dp),
                        verticalArrangement = Arrangement.Center,
                        horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("✦", color = Gold, fontSize = 42.sp)
                        Text("آماده‌ام. از اینجا گفت‌وگو را آغاز کن.",
                            color = Muted, textAlign = TextAlign.Center)
                        Text("این نسخه، پوسته اولیه اپ است؛ هنوز به موتور هوش مصنوعی متصل نشده.",
                            color = Muted, fontSize = 11.sp, textAlign = TextAlign.Center)
                    }
                } else {
                    LazyColumn(Modifier.fillMaxSize().padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(sent) { item ->
                            Surface(color = Color(0xFF173451),
                                shape = RoundedCornerShape(14.dp)) {
                                Text(item, color = White, modifier = Modifier.padding(12.dp))
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
                    .border(1.dp, Cyan.copy(alpha = .45f), RoundedCornerShape(18.dp))
                    .background(Panel, RoundedCornerShape(18.dp)).padding(8.dp)) {
                BasicTextField(value = message, onValueChange = { message = it },
                    modifier = Modifier.weight(1f).padding(10.dp),
                    textStyle = androidx.compose.ui.text.TextStyle(color = White, fontSize = 14.sp),
                    decorationBox = { inner ->
                        Box {
                            if (message.isEmpty()) Text("سؤال خود را بپرسید...", color = Muted)
                            inner()
                        }
                    })
                IconButton(onClick = {
                    if (message.isNotBlank()) {
                        sent = sent + message.trim()
                        message = ""
                    }
                }) {
                    Icon(Icons.Default.Send, contentDescription = "ارسال", tint = Cyan)
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                listOf("خانه", "چت", "پژوهش", "تنظیمات").forEach { item ->
                    TextButton(onClick = { selected = item }) {
                        Text(item, color = if (selected == item) Gold else Muted,
                            fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun StatusLine(label: String, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 5.dp),
        horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = Muted, fontSize = 12.sp)
        Text(value, color = if (value == "فعال") Color(0xFF52E6A0) else Gold,
            fontSize = 12.sp)
    }
}
