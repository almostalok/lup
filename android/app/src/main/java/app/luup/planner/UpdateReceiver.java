package app.luup.planner;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.*;

public final class UpdateReceiver extends BroadcastReceiver {
    private static final String REPO = "almostalok/lup";
    private static final AtomicBoolean busy = new AtomicBoolean();
    private static final long HOUR = 3600000L;

    private static void delay(Context context, long millis) {
        context.getSharedPreferences("updates", 0).edit()
            .putLong("next", System.currentTimeMillis() + millis).apply();
    }

    static void check(Activity activity) {
        if ((activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) return;
        long remaining = activity.getSharedPreferences("updates", 0).getLong("next", 0) - System.currentTimeMillis();
        if ((remaining > 0 && remaining <= 24 * HOUR) || !busy.compareAndSet(false,true)) return;
        delay(activity, 15 * 60000L);
        new Thread(() -> {
            try {
                update(activity);
            } catch (Exception e) {
                Log.w("Luup", "Update deferred", e);
            } finally {
                busy.set(false);
            }
        }, "Luup updates").start();
    }

    private static void fetch(String url, OutputStream out, int limit) throws IOException {
        HttpURLConnection connection = (HttpURLConnection)new URL(url).openConnection();
        connection.setRequestProperty("User-Agent","Luup-Updater");
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        try {
            if (connection.getResponseCode() != 200 || !"https".equals(connection.getURL().getProtocol()))
                throw new IOException("Release unavailable");
            try (InputStream in = connection.getInputStream()) {
                byte[] buffer = new byte[32768];
                int n;
                while ((n = in.read(buffer)) != -1) {
                    if ((limit -= n) < 0) throw new IOException("Update too large");
                    out.write(buffer,0,n);
                }
            }
        } finally { connection.disconnect(); }
    }

    private static String digest(File apk) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try (FileInputStream in = new FileInputStream(apk)) {
            byte[] buffer = new byte[32768];
            int n;
            while ((n = in.read(buffer)) != -1) hash.update(buffer,0,n);
        }
        StringBuilder result = new StringBuilder("sha256:");
        for (byte b : hash.digest()) result.append(String.format("%02x", b & 255));
        return result.toString();
    }

    @SuppressWarnings("deprecation")
    private static void update(Activity activity) throws Exception {
        PackageManager pm = activity.getPackageManager();
        PackageInfo current = pm.getPackageInfo(activity.getPackageName(), PackageManager.GET_SIGNATURES);
        File apk = new File(activity.getCacheDir(),"luup-update.apk");
        ByteArrayOutputStream json = new ByteArrayOutputStream();
        fetch("https://api.github.com/repos/" + REPO + "/releases/latest", json, 512000);
        JSONObject release = new JSONObject(json.toString("UTF-8"));
        String tag = release.getString("tag_name");
        if (release.getBoolean("draft") || release.getBoolean("prerelease") ||
            !tag.matches("v[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}")) return;
        String version = tag.substring(1);
        String[] next = version.split("\\.");
        String[] old = current.versionName.split("\\.");
        for (int i = 0; i < 3; i++) {
            int diff = Integer.parseInt(next[i]) - Integer.parseInt(old[i]);
            if (diff > 0) break;
            if (diff < 0 || i == 2) {
                apk.delete();
                delay(activity,6 * HOUR);
                return;
            }
        }
        String name = "Luup-Android-" + version + ".apk";
        JSONArray assets = release.getJSONArray("assets");
        String expected = "";
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.getJSONObject(i);
            if (name.equals(asset.getString("name"))) expected = asset.getString("digest");
        }
        if (!expected.matches("sha256:[0-9a-f]{64}")) return;
        if (!apk.exists() || !expected.equals(digest(apk))) {
            try (OutputStream out = new FileOutputStream(apk)) {
                fetch("https://github.com/" + REPO + "/releases/download/" + tag + "/" + name, out, 64*1024*1024);
            }
            if (!expected.equals(digest(apk))) throw new IOException("Invalid APK digest");
        }
        PackageInfo candidate = pm.getPackageArchiveInfo(apk.getPath(), PackageManager.GET_SIGNATURES);
        if (candidate == null || !current.packageName.equals(candidate.packageName) ||
            !version.equals(candidate.versionName) || current.versionCode >= candidate.versionCode ||
            current.signatures == null || current.signatures.length == 0 ||
            !Arrays.equals(current.signatures,candidate.signatures)) throw new IOException("Invalid APK identity");

        if (activity.isDestroyed() || activity.isFinishing() || !activity.hasWindowFocus()) {
            delay(activity,0);
            return;
        }
        delay(activity,24 * HOUR);
        if (Build.VERSION.SDK_INT >= 26 && !pm.canRequestPackageInstalls()) {
            activity.runOnUiThread(() -> {
                if (activity.isDestroyed() || activity.isFinishing()) return;
                new AlertDialog.Builder(activity).setTitle("Luup " + version + " is ready")
                    .setMessage("Allow Luup to install its updates on this device. Android may ask you to confirm. Your planner stays in place.")
                    .setNegativeButton("Later",null)
                    .setPositiveButton("Open settings",(dialog,which) -> {
                        try {
                            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + activity.getPackageName())));
                            delay(activity,0);
                        } catch (ActivityNotFoundException e) {
                            Toast.makeText(activity,"Open Install unknown apps in Settings for Luup.",Toast.LENGTH_LONG).show();
                        }
                    }).show();
            });
            return;
        }
        PackageInstaller installer = pm.getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(current.packageName);
        if (Build.VERSION.SDK_INT >= 31)
            params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(apk);
                 OutputStream out = session.openWrite("base.apk",0,apk.length())) {
                byte[] buffer = new byte[32768];
                int n;
                while ((n = in.read(buffer)) != -1) out.write(buffer,0,n);
                session.fsync(out);
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            Intent callback = new Intent(activity, UpdateReceiver.class);
            delay(activity,6 * HOUR);
            session.commit(PendingIntent.getBroadcast(activity,id,callback,flags).getIntentSender());
        } catch (Exception e) {
            installer.abandonSession(id);
            throw e;
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                try { context.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
                catch (ActivityNotFoundException e) { Log.w("Luup","Installer unavailable",e); }
            }
        } else if (status == PackageInstaller.STATUS_SUCCESS) {
            new File(context.getCacheDir(),"luup-update.apk").delete();
        } else {
            delay(context,24 * HOUR);
            Log.w("Luup","Update deferred by Android: " + status);
        }
    }
}
