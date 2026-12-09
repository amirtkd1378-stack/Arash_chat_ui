import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const page = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>گفت‌وگو با آرش</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5f8;color:#18212f;font-family:Tahoma,Arial,sans-serif}
main{max-width:760px;margin:24px auto;padding:16px}
.panel{background:white;border:1px solid #e1e6ee;border-radius:16px;padding:18px;margin-bottom:14px}
h1{font-size:23px;margin:0 0 8px}p{line-height:1.8;color:#536174}
input,textarea,button{font:inherit;border-radius:10px;padding:12px;border:1px solid #ccd5e1;width:100%;margin:6px 0}
button{background:#2457c5;color:white;border:0;cursor:pointer;font-weight:bold}
button:disabled{opacity:.55}#chat{height:48vh;min-height:280px;overflow:auto;background:#f8fafc;border-radius:12px;padding:12px}
.msg{white-space:pre-wrap;line-height:1.8;padding:10px 12px;border-radius:12px;margin:8px 0;max-width:92%}
.user{background:#e2edff;margin-right:auto}.bot{background:#e8f5ed;margin-left:auto}
.small{font-size:12px;color:#667085}#status{min-height:24px;color:#2457c5}
</style>
</head><body><main>
<section class="panel"><h1>آرش</h1><p>ورود با حسابی که در Supabase ساختی؛ سپس می‌توانی با آرش گفت‌وگو کنی.</p>
<div id="auth">
<input id="email" type="email" placeholder="ایمیل حساب Supabase" autocomplete="username">
<input id="password" type="password" placeholder="رمز عبور" autocomplete="current-password">
<button id="login">ورود</button>
</div>
<div id="signed" hidden><span id="who"></span><button id="logout" type="button">خروج از حساب</button></div>
<div id="status" role="status"></div>
</section>
<section class="panel" id="chatpanel" hidden>
<div id="chat" aria-live="polite"></div>
<textarea id="message" rows="3" placeholder="پیامت را برای آرش بنویس..."></textarea>
<button id="send">ارسال پیام</button>
<p class="small">نسخه آزمایشی؛ پاسخ‌ها از Cloudflare Workers AI دریافت می‌شوند.</p>
</section>
</main>
<script type="module">
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase = createClient('https://epfnpyynmyxgtndoncah.supabase.co','sb_publishable_1eOY-P7d2SAZvyzxcVcDOw_dRKOt3mh');
const $=id=>document.getElementById(id);
function status(t){$('status').textContent=t}
function add(text,kind){const d=document.createElement('div');d.className='msg '+kind;d.textContent=text;$('chat').append(d);$('chat').scrollTop=$('chat').scrollHeight}
function showSession(session){const yes=!!session;$('auth').hidden=yes;$('signed').hidden=!yes;$('chatpanel').hidden=!yes;if(session)$('who').textContent='وارد شدی: '+(session.user.email||'کاربر');}
$('login').onclick=async()=>{status('در حال ورود...');const {data,error}=await supabase.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error){status('ورود ناموفق: '+error.message);return;}showSession(data.session);status('ورود موفق بود. به آرش خوش آمدی.');};
$('logout').onclick=async()=>{await supabase.auth.signOut();showSession(null);$('chat').replaceChildren();status('از حساب خارج شدی.');};
$('send').onclick=async()=>{const message=$('message').value.trim();if(!message)return;$('send').disabled=true;add(message,'user');$('message').value='';status('آرش در حال فکر کردن است...');try{const {data,error}=await supabase.functions.invoke('arash-chat',{body:{message}});if(error)throw error;if(data?.error)throw new Error(data.error);add(data.answer,'bot');status('پاسخ دریافت شد.');}catch(e){status('خطا: '+(e.message||'ارتباط برقرار نشد.'));}finally{$('send').disabled=false;}};
$('message').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('send').click();}});
const {data:{session}}=await supabase.auth.getSession();showSession(session);
supabase.auth.onAuthStateChange((_event,s)=>showSession(s));
</script></body></html>`;

Deno.serve((req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
});