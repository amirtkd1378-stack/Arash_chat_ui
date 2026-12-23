package ir.arash.app

import android.content.Context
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
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Base64

private val Night = Color(0xFF07111F)
private val Panel = Color(0xFF10243A)
private val Gold = Color(0xFFF2CE83)
private val Cyan = Color(0xFF78CFFF)
private val White = Color(0xFFEEF7FF)
private val Muted = Color(0xFF9BB1C8)
private const val SUPABASE_URL = "https://epfnpyynmyxgtndoncah.supabase.co"
private const val SUPABASE_PUBLISHABLE_KEY = "sb_publishable_1eOY-P7d2SAZvyzxcVcDOw_dRKOt3mh"

data class ArashMessage(val role: String, val text: String)

class ArashApi(context: Context) {
    private val prefs = context.getSharedPreferences("arash_native_session", Context.MODE_PRIVATE)

    suspend fun ensureConnected() = withContext(Dispatchers.IO) { validAccessToken() }

    suspend fun sendMessage(message: String, conversationId: String?): JSONObject =
        withContext(Dispatchers.IO) {
            var token = validAccessToken()
            val payload = JSONObject().put("message", message)
            if (!conversationId.isNullOrBlank()) payload.put("conversation_id", conversationId)
            var response = request("/functions/v1/arash-chat", payload, token)
            if (response.first == 401) {
                token = refreshAccessToken() ?: throw IllegalStateException("نشست آرش منقضی شده است؛ اتصال را دوباره برقرار کن.")
                response = request("/functions/v1/arash-chat", payload, token)
            }
            if (response.first !in 200..299) {
                val detail = response.second.optString("error").ifBlank {
                    response.second.optString("message").ifBlank { "خطای سرور (" + response.first + ")" }
                }
                throw IllegalStateException(detail)
            }
            response.second
        }

    private fun validAccessToken(): String {
        val saved = prefs.getString("access_token", null)
        if (!saved.isNullOrBlank()) {
            if (tokenExpiry(saved) > System.currentTimeMillis() / 1000 + 90) return saved
            val refreshed = refreshAccessToken()
            if (!refreshed.isNullOrBlank()) return refreshed
        }
        val result = request("/auth/v1/signup", JSONObject(), null)
        if (result.first !in 200..299) {
            val detail = result.second.optString("msg").ifBlank {
                result.second.optString("message").ifBlank { "ساخت نشست مهمان ناموفق بود (" + result.first + ")." }
            }
            throw IllegalStateException(detail)
        }
        val access = result.second.optString("access_token")
        val refresh = result.second.optString("refresh_token")
        if (access.isBlank()) throw IllegalStateException("سرور نشست ورود معتبر برنگرداند.")
        prefs.edit().putString("access_token", access).putString("refresh_token", refresh).apply()
        return access
    }

    private fun refreshAccessToken(): String? {
        val refresh = prefs.getString("refresh_token", null) ?: return null
        if (refresh.isBlank()) return null
        return try {
            val result = request("/auth/v1/token?grant_type=refresh_token",
                JSONObject().put("refresh_token", refresh), null)
            if (result.first !in 200..299) return null
            val access = result.second.optString("access_token")
            if (access.isBlank()) return null
            prefs.edit().putString("access_token", access)
                .putString("refresh_token", result.second.optString("refresh_token", refresh)).apply()
            access
        } catch (_: Exception) { null }
    }

    private fun tokenExpiry(token: String): Long = try {
        val payload = token.split(".")[1]
        val decoded = Base64.getUrlDecoder().decode(payload)
        JSONObject(String(decoded, Charsets.UTF_8)).optLong("exp", 0L)
    } catch (_: Exception) { 0L }

    private fun request(path: String, body: JSONObject, bearer: String?): Pair<Int, JSONObject> {
        val connection = (URL(SUPABASE_URL + path).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15000
            readTimeout = 65000
            doOutput = true
            setRequestProperty("apikey", SUPABASE_PUBLISHABLE_KEY)
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Accept", "application/json")
            if (!bearer.isNullOrBlank()) setRequestProperty("Authorization", "Bearer " + bearer)
        }
        try {
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val raw = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: "{}"
            val json = try { JSONObject(raw) } catch (_: Exception) { JSONObject().put("message", raw.take(500)) }
            return status to json
        } finally { connection.disconnect() }
    }

    fun loadConversationId(): String? = prefs.getString("conversation_id", null)
    fun saveConversationId(id: String?) { prefs.edit().putString("conversation_id", id).apply() }

    fun loadMessages(): List<ArashMessage> = try {
        val array = JSONArray(prefs.getString("chat_history", "[]"))
        (0 until array.length()).mapNotNull { index ->
            val item = array.optJSONObject(index) ?: return@mapNotNull null
            ArashMessage(item.optString("role"), item.optString("text"))
        }
    } catch (_: Exception) { emptyList() }

    fun saveMessages(messages: List<ArashMessage>) {
        val array = JSONArray()
        messages.takeLast(100).forEach { array.put(JSONObject().put("role", it.role).put("text", it.text)) }
        prefs.edit().putString("chat_history", array.toString()).apply()
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { ArashApp(ArashApi(applicationContext)) }
    }
}

@Composable
private fun ArashApp(api: ArashApi) {
    val scope = rememberCoroutineScope()
    var message by remember { mutableStateOf("") }
    var messages by remember { mutableStateOf(api.loadMessages()) }
    var conversationId by remember { mutableStateOf(api.loadConversationId()) }
    var connectionState by remember { mutableStateOf("در حال اتصال به هسته ابری...") }
    var busy by remember { mutableStateOf(false) }
    var selected by remember { mutableStateOf("خانه") }

    LaunchedEffect(Unit) {
        try {
            api.ensureConnected()
            connectionState = "اتصال امن به هسته آرش برقرار است"
        } catch (error: Exception) {
            connectionState = "اتصال برقرار نشد: " + (error.message ?: "خطای شبکه")
        }
    }

    MaterialTheme(colorScheme = darkColorScheme(
        background = Night, surface = Panel, primary = Gold,
        onBackground = White, onSurface = White
    )) {
        Column(Modifier.fillMaxSize().background(Night).padding(horizontal = 16.dp, vertical = 14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                Column {
                    Text("ARASH", color = Gold, fontSize = 12.sp, letterSpacing = 3.sp)
                    Text("همراه هوشمند پارسی", color = Muted, fontSize = 11.sp)
                }
                Surface(shape = CircleShape, color = Color(0xFF123B35)) {
                    Text("● آنلاین", color = Color(0xFF52E6A0),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp), fontSize = 12.sp)
                }
            }
            Spacer(Modifier.height(18.dp))
            Text("آرش", color = Gold, fontSize = 30.sp, fontWeight = FontWeight.Bold,
                modifier = Modifier.align(Alignment.CenterHorizontally))
            Text("پل میان گذشته و آینده", color = White, fontSize = 14.sp,
                modifier = Modifier.align(Alignment.CenterHorizontally))
            Spacer(Modifier.height(16.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Panel),
                shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    Text("وضعیت سامانه", color = Gold, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    StatusLine("رابط اپلیکیشن", "فعال")
                    StatusLine("اتصال به هسته ابری", if (connectionState.startsWith("اتصال امن")) "متصل" else "در حال بررسی")
                    StatusLine("حافظه و مأموریت‌ها", "از طریق هسته آرش")
                    Text(connectionState, color = if ((connectionState.startsWith("اتصال امن") || connectionState.startsWith("پاسخ از هسته"))) Color(0xFF52E6A0) else Gold,
                        fontSize = 10.sp, lineHeight = 16.sp)
                }
            }
            Spacer(Modifier.height(14.dp))
            Text("گفت‌وگو با آرش", color = White, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF0B1A2B)),
                shape = RoundedCornerShape(18.dp), modifier = Modifier.weight(1f).fillMaxWidth()) {
                if (messages.isEmpty()) {
                    Column(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.Center,
                        horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("✦", color = Gold, fontSize = 42.sp)
                        Text("آماده‌ام. از اینجا گفت‌وگو را آغاز کن.", color = Muted, textAlign = TextAlign.Center)
                        Text("پیام‌ها از طریق هسته ابری آرش پردازش و پاسخ‌ها ذخیره می‌شوند.",
                            color = Muted, fontSize = 11.sp, textAlign = TextAlign.Center)
                    }
                } else {
                    LazyColumn(Modifier.fillMaxSize().padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(messages) { item ->
                            val isUser = item.role == "user"
                            Row(Modifier.fillMaxWidth(),
                                horizontalArrangement = if (isUser) Arrangement.Start else Arrangement.End) {
                                Surface(color = if (isUser) Color(0xFF173451) else Color(0xFF10243A),
                                    shape = RoundedCornerShape(14.dp)) {
                                    Text(item.text, color = if (item.role == "error") Color(0xFFFFB4AB) else White,
                                        modifier = Modifier.padding(12.dp))
                                }
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth().border(1.dp, Cyan.copy(alpha = .45f), RoundedCornerShape(18.dp))
                    .background(Panel, RoundedCornerShape(18.dp)).padding(8.dp)) {
                BasicTextField(value = message, onValueChange = { message = it },
                    modifier = Modifier.weight(1f).padding(10.dp), enabled = !busy,
                    textStyle = androidx.compose.ui.text.TextStyle(color = White, fontSize = 14.sp),
                    decorationBox = { inner ->
                        Box {
                            if (message.isEmpty()) Text("سؤال خود را بپرسید...", color = Muted)
                            inner()
                        }
                    })
                IconButton(enabled = !busy, onClick = {
                    val outgoing = message.trim()
                    if (outgoing.isNotEmpty()) {
                        message = ""
                        val nextMessages = messages + ArashMessage("user", outgoing)
                        messages = nextMessages
                        api.saveMessages(nextMessages)
                        busy = true
                        scope.launch {
                            try {
                                val result = api.sendMessage(outgoing, conversationId)
                                val newId = result.optString("conversation_id").ifBlank { conversationId ?: "" }
                                conversationId = newId.ifBlank { null }
                                api.saveConversationId(conversationId)
                                val answer = result.optString("answer").trim()
                                if (answer.isBlank()) throw IllegalStateException("پاسخ خالی از سرور دریافت شد.")
                                messages = messages + ArashMessage("assistant", answer)
                                api.saveMessages(messages)
                                connectionState = "پاسخ از هسته آرش دریافت شد"
                            } catch (error: Exception) {
                                val detail = error.message ?: "خطای نامشخص"
                                messages = messages + ArashMessage("error", "ارسال ناموفق بود: " + detail)
                                api.saveMessages(messages)
                                connectionState = "خطا در ارتباط: " + detail
                            } finally { busy = false }
                        }
                    }
                }) {
                    if (busy) CircularProgressIndicator(Modifier.size(22.dp), color = Cyan, strokeWidth = 2.dp)
                    else Icon(Icons.Default.Send, contentDescription = "ارسال", tint = Cyan)
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                listOf("خانه", "چت", "پژوهش", "تنظیمات").forEach { item ->
                    TextButton(onClick = { selected = item }) {
                        Text(item, color = if (selected == item) Gold else Muted, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun StatusLine(label: String, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 5.dp), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = Muted, fontSize = 12.sp)
        Text(value, color = if (value == "فعال" || value == "متصل") Color(0xFF52E6A0) else Gold, fontSize = 12.sp)
    }
}
