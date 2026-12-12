package com.amir.arash.updater;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ArashUpdater")
public class ArashUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void downloadApk(PluginCall call) {
        final String sourceUrl = call.getString("url");
        final String expectedSha256 = call.getString("sha256");

        if (sourceUrl == null || !sourceUrl.startsWith("https://")) {
            call.reject("آدرس امن دانلود معتبر نیست.");
            return;
        }
        if (expectedSha256 == null || !expectedSha256.matches("(?i)[0-9a-f]{64}")) {
            call.reject("شناسهٔ صحت فایل به‌روزرسانی معتبر نیست.");
            return;
        }

        executor.execute(() -> {
            File output = new File(getContext().getCacheDir(), "arash-update.apk");
            HttpURLConnection connection = null;
            try {
                URL url = new URL(sourceUrl);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(60000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("Accept", "application/vnd.android.package-archive");
                int status = connection.getResponseCode();
                if (status != HttpURLConnection.HTTP_OK) {
                    throw new IllegalStateException("سرور فایل به‌روزرسانی را تحویل نداد. کد: " + status);
                }
                if (!"https".equalsIgnoreCase(connection.getURL().getProtocol())) {
                    throw new IllegalStateException("مسیر دانلود امن نیست.");
                }

                long total = connection.getContentLengthLong();
                if (total > 200L * 1024L * 1024L) {
                    throw new IllegalStateException("حجم فایل از حد مجاز بیشتر است.");
                }

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long downloaded = 0;
                byte[] buffer = new byte[64 * 1024];
                try (InputStream input = connection.getInputStream();
                     FileOutputStream fileOutput = new FileOutputStream(output, false)) {
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        fileOutput.write(buffer, 0, count);
                        digest.update(buffer, 0, count);
                        downloaded += count;
                        JSObject progress = new JSObject();
                        progress.put("bytes", downloaded);
                        progress.put("total", total);
                        getActivity().runOnUiThread(() -> notifyListeners("downloadProgress", progress));
                    }
                    fileOutput.flush();
                    fileOutput.getFD().sync();
                }

                String actualHash = toHex(digest.digest());
                if (!actualHash.equalsIgnoreCase(expectedSha256)) {
                    output.delete();
                    throw new IllegalStateException("صحت فایل دانلودشده تأیید نشد؛ فایل حذف شد.");
                }

                PackageManager manager = getContext().getPackageManager();
                PackageInfo archive = manager.getPackageArchiveInfo(output.getAbsolutePath(), 0);
                if (archive == null || !getContext().getPackageName().equals(archive.packageName)) {
                    output.delete();
                    throw new IllegalStateException("این فایل متعلق به برنامهٔ آرش نیست.");
                }
                PackageInfo installed = manager.getPackageInfo(getContext().getPackageName(), 0);
                long newVersion = Build.VERSION.SDK_INT >= 28 ? archive.getLongVersionCode() : archive.versionCode;
                long currentVersion = Build.VERSION.SDK_INT >= 28 ? installed.getLongVersionCode() : installed.versionCode;
                if (newVersion <= currentVersion) {
                    output.delete();
                    throw new IllegalStateException("نسخهٔ دریافت‌شده جدیدتر از نسخهٔ نصب‌شده نیست.");
                }

                JSObject result = new JSObject();
                result.put("filePath", output.getAbsolutePath());
                result.put("versionName", archive.versionName == null ? "" : archive.versionName);
                result.put("versionCode", newVersion);
                result.put("sha256", actualHash);
                result.put("bytes", downloaded);
                call.resolve(result);
            } catch (Exception error) {
                if (output.exists()) output.delete();
                call.reject(error.getMessage() == null ? "دریافت نسخهٔ جدید ناموفق بود." : error.getMessage(), error);
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    @PluginMethod
    public void canInstallUnknownApps(PluginCall call) {
        boolean granted = Build.VERSION.SDK_INT < 26 ||
                getContext().getPackageManager().canRequestPackageInstalls();
        JSObject result = new JSObject();
        result.put("granted", granted);
        call.resolve(result);
    }

    @PluginMethod
    public void openInstallUnknownAppsSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName())
                );
                getActivity().startActivity(intent);
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("بازکردن تنظیمات اجازهٔ نصب ممکن نشد.", error);
        }
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        try {
            String path = call.getString("filePath");
            if (path == null || path.trim().isEmpty()) {
                call.reject("مسیر فایل نصب مشخص نیست.");
                return;
            }
            File apk = new File(path).getCanonicalFile();
            File cache = getContext().getCacheDir().getCanonicalFile();
            if (!apk.getPath().startsWith(cache.getPath() + File.separator) || !apk.isFile()) {
                call.reject("فایل نصب معتبر یا در دسترس نیست.");
                return;
            }
            if (Build.VERSION.SDK_INT >= 26 &&
                    !getContext().getPackageManager().canRequestPackageInstalls()) {
                call.reject("ابتدا اجازهٔ نصب برنامه از این منبع را فعال کن.");
                return;
            }

            Uri contentUri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    apk
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(installIntent);

            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("بازکردن نصب‌کنندهٔ اندروید ناموفق بود.", error);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder value = new StringBuilder(bytes.length * 2);
        for (byte item : bytes) value.append(String.format(Locale.US, "%02x", item));
        return value.toString();
    }
}
