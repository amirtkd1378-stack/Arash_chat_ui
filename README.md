# Arash Chat UI

رابط گفت‌وگوی فارسی آرش.

## اجرای نسخه میزبانی‌شده

https://epfnpyynmyxgtndoncah.supabase.co/functions/v1/arash-chat-ui

## ساختار

- `index.html`: صفحه ورودی پروژه
- `supabase/functions/arash-chat/index.ts`: موتور گفتگو
- `supabase/functions/arash-chat-ui/index.ts`: رابط وب

## امنیت

کلیدهای محرمانه مانند Groq API key و Supabase service role key نباید در مخزن یا کد سمت مرورگر قرار بگیرند. رابط از publishable key استفاده می‌کند و موتور گفتگو به نشست معتبر کاربر نیاز دارد.
