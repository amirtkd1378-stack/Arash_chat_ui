# Arash Chat UI

رابط گفت‌وگوی فارسی آرش.

## اجرای نسخه میزبانی‌شده

https://amirtkd1378-stack.github.io/Arash_chat_ui/

## ساختار

- `index.html`: صفحه ورودی پروژه
- `supabase/functions/arash-chat/index.ts`: موتور گفتگو
- `supabase/functions/arash-chat-ui/index.ts`: رابط وب

## امنیت

کلیدهای محرمانه مانند Cloudflare API Token و Supabase service role key نباید در مخزن یا کد سمت مرورگر قرار بگیرند. رابط از publishable key استفاده می‌کند و موتور گفتگو به نشست معتبر کاربر نیاز دارد. توکن Cloudflare فقط باید در Secrets سمت سرور Supabase نگهداری شود.
