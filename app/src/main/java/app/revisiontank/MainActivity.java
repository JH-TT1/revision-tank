package app.revisiontank;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.PowerManager;
import android.os.Bundle;
import android.provider.Settings;
import android.util.AtomicFile;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * The phone side of the app: shows the screens, keeps progress in a private file,
 * and swaps in newer screens downloaded from the repository.
 * Progress lives in files/data, downloaded screens in files/web. Never move files/data.
 */
public class MainActivity extends Activity {
    private static final String HOST = "revision-tank.invalid";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final String REPO = "https://github.com/JH-TT1/revision-tank/";
    private static final int EXPORT = 1, PICK = 2, MAX_FILE = 8 * 1024 * 1024;

    private WebView web;
    private SharedPreferences prefs;
    private byte[] screens;
    private int screensVersion;
    private String exportText;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("shell", MODE_PRIVATE);
        if (state != null) exportText = readData("export-pending");
        chooseScreens();
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.dusk));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                boolean page = "/index.html".equals(r.getUrl().getPath());
                return new WebResourceResponse(page ? "text/html" : "text/plain", "utf-8", page ? 200 : 404, page ? "OK" : "Not Found", null, new ByteArrayInputStream(page ? screens : new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost()); // only our own page may load here
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        setContentView(web);
        paint();
        web.loadUrl(HOME);
        registerReceiver(screenOff, new IntentFilter(Intent.ACTION_SCREEN_OFF));
    }

    // ---------- study mode ----------
    // The timer itself is a finishing time kept by the screens, so a sleeping phone cannot stop it.
    // The phone's part: turn sideways, pin the app, quieten notifications, and notice time spent in other apps.

    /** Going to sleep also stops the activity, sometimes just before the screen counts as off. That is not leaving. */
    private final BroadcastReceiver screenOff = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            if (System.currentTimeMillis() - prefs.getLong("leftAt", 0) < 3000) prefs.edit().putLong("leftAt", 0).apply();
        }
    };

    @Override
    protected void onStop() {
        super.onStop();
        if (prefs.getBoolean("study", false) && getSystemService(PowerManager.class).isInteractive()) prefs.edit().putLong("leftAt", System.currentTimeMillis()).commit();
    }

    @Override
    protected void onStart() {
        super.onStart();
        noteAway();
    }

    private void noteAway() {
        long left = prefs.getLong("leftAt", 0);
        if (left == 0) return;
        long away = Math.max(0, System.currentTimeMillis() - left);
        prefs.edit().putLong("leftAt", 0).putLong("away", Math.max(away, prefs.getLong("away", 0))).commit();
    }

    /** Music keeps playing: the app never asks for the sound, and Do Not Disturb is set to priority, which leaves media alone. */
    private void study(boolean on, boolean quiet, boolean awake) {
        boolean was = prefs.getBoolean("study", false);
        SharedPreferences.Editor e = prefs.edit().putBoolean("study", on);
        if (on && !was) e.putLong("leftAt", 0).putLong("away", 0);
        NotificationManager n = getSystemService(NotificationManager.class);
        try {
            if (n.isNotificationPolicyAccessGranted()) {
                int before = prefs.getInt("quietBefore", 0);
                if (on && quiet && before == 0 && n.getCurrentInterruptionFilter() == NotificationManager.INTERRUPTION_FILTER_ALL) {
                    e.putInt("quietBefore", NotificationManager.INTERRUPTION_FILTER_ALL);
                    n.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
                } else if (!on && before != 0) {
                    e.putInt("quietBefore", 0);
                    n.setInterruptionFilter(before);
                }
            }
        } catch (SecurityException ignored) { }
        e.commit();
        setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (on && awake) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            if (on && !was) startLockTask(); // Android asks first, and always offers a way out
            else if (!on && was) stopLockTask();
        } catch (RuntimeException ignored) { }
        paint();
    }

    /** Colours the status bar (top) and navigation bar (bottom) to match the screens. light = a light bar, so its icons are dark. */
    private void paint() {
        int dusk = getColor(R.color.dusk), top = prefs.getInt("barTop", dusk), bottom = prefs.getInt("barBottom", dusk);
        getWindow().setBackgroundDrawable(new ColorDrawable(bottom));
        getWindow().setStatusBarColor(top);
        getWindow().setNavigationBarColor(bottom);
        web.setBackgroundColor(bottom);
        View v = getWindow().getDecorView();
        int f = v.getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (prefs.getBoolean("lightTop", false)) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (prefs.getBoolean("lightBottom", false)) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        int full = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        f = prefs.getBoolean("study", false) ? f | full : f & ~full;
        v.setSystemUiVisibility(f);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        js("window.onNight&&onNight()"); // the phone switched between light and dark
    }

    /** Uses downloaded screens when they are newer than the ones in the APK. Drops them if they failed to start three times. */
    private void chooseScreens() {
        int bundled = 0;
        try (InputStream in = getAssets().open("manifest.json")) {
            bundled = new JSONObject(new String(readAll(in), StandardCharsets.UTF_8)).getJSONObject("web").getInt("version");
        } catch (Exception ignored) { }
        File f = webFile();
        int version = prefs.getInt("webVersion", 0), tries = prefs.getInt("webTries", 0);
        if (f.exists() && version > bundled && tries < 3) {
            try {
                screens = new AtomicFile(f).readFully();
                screensVersion = version;
                prefs.edit().putInt("webTries", tries + 1).commit();
                return;
            } catch (IOException ignored) { }
        }
        if (f.exists()) new AtomicFile(f).delete();
        // A version that would not start is remembered, so it is not downloaded again.
        prefs.edit().putInt("webTries", 0).putInt("webVersion", 0).putInt("webBad", tries >= 3 ? version : prefs.getInt("webBad", 0)).commit();
        screensVersion = bundled;
        try (InputStream in = getAssets().open("web/index.html")) {
            screens = readAll(in);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private File webFile() {
        File d = new File(getFilesDir(), "web");
        d.mkdirs();
        return new File(d, "index.html");
    }

    private File dataFile(String name) {
        if (name == null || !name.matches("[a-z0-9-]{1,48}")) throw new IllegalArgumentException("name");
        File d = new File(getFilesDir(), "data");
        d.mkdirs();
        return new File(d, name + ".json");
    }

    private String readData(String name) {
        AtomicFile f = new AtomicFile(dataFile(name));
        try {
            return new String(f.readFully(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "";
        }
    }

    private static boolean writeFile(File file, String text) {
        AtomicFile f = new AtomicFile(file);
        FileOutputStream out = null;
        try {
            out = f.startWrite();
            out.write(text.getBytes(StandardCharsets.UTF_8));
            f.finishWrite(out);
            return true;
        } catch (IOException e) {
            if (out != null) f.failWrite(out);
            return false;
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) {
            out.write(b, 0, n);
            if (out.size() > MAX_FILE) throw new IOException("too large");
        }
        return out.toByteArray();
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == EXPORT) {
            boolean ok = false;
            if (uri != null && exportText != null && !exportText.isEmpty()) {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(exportText.getBytes(StandardCharsets.UTF_8));
                    ok = true;
                } catch (Exception ignored) { }
            }
            exportText = null;
            new AtomicFile(dataFile("export-pending")).delete();
            js("window.onExported&&onExported(" + ok + ")");
        } else if (request == PICK && uri != null) {
            String text = "";
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                text = new String(readAll(in), StandardCharsets.UTF_8);
            } catch (Exception ignored) { }
            js("window.onFile&&onFile(" + JSONObject.quote(text) + ")");
        }
    }

    @SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.onBack&&onBack())", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        unregisterReceiver(screenOff);
        web.destroy();
        super.onDestroy();
    }

    /** What the screens may ask the phone to do. */
    private class Bridge {
        @JavascriptInterface
        public int shell() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (Exception e) {
                return 0;
            }
        }

        @JavascriptInterface
        public int webVersion() {
            return Math.max(screensVersion, Math.max(prefs.getInt("webVersion", 0), prefs.getInt("webBad", 0)));
        }

        @JavascriptInterface
        public void ready() {
            prefs.edit().putInt("webTries", 0).apply();
        }

        @JavascriptInterface
        public String load(String name) {
            return readData(name);
        }

        @JavascriptInterface
        public boolean save(String name, String text) {
            return writeFile(dataFile(name), text);
        }

        @JavascriptInterface
        public boolean installWeb(int version, String html, String sha256) {
            try {
                StringBuilder hex = new StringBuilder();
                for (byte b : MessageDigest.getInstance("SHA-256").digest(html.getBytes(StandardCharsets.UTF_8))) hex.append(String.format("%02x", b));
                if (!hex.toString().equals(sha256) || !writeFile(webFile(), html)) return false;
                return prefs.edit().putInt("webVersion", version).putInt("webTries", 0).commit();
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean night() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void bars(String top, String bottom, boolean lightTop, boolean lightBottom) {
            try {
                prefs.edit().putInt("barTop", Color.parseColor(top)).putInt("barBottom", Color.parseColor(bottom))
                    .putBoolean("lightTop", lightTop).putBoolean("lightBottom", lightBottom).apply();
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(MainActivity.this::paint);
        }

        @JavascriptInterface
        public void study(boolean on, boolean quiet, boolean awake) {
            runOnUiThread(() -> MainActivity.this.study(on, quiet, awake));
        }

        /** Seconds of the longest visit to other apps since study mode began. */
        @JavascriptInterface
        public int away() {
            return (int) (prefs.getLong("away", 0) / 1000);
        }

        @JavascriptInterface
        public boolean canQuiet() {
            return getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted();
        }

        @JavascriptInterface
        public void askQuiet() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
                } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public void restart() {
            runOnUiThread(MainActivity.this::recreate);
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null || !url.startsWith(REPO)) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public void exportFile(String name, String text) {
            // Kept on disk too, in case Android closes the app while the file picker is open.
            writeFile(dataFile("export-pending"), text);
            runOnUiThread(() -> {
                exportText = text;
                open(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), EXPORT);
            });
        }

        @JavascriptInterface
        public void pickFile() {
            runOnUiThread(() -> open(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), PICK));
        }
    }

    private void open(Intent i, int request) {
        try {
            startActivityForResult(i.addCategory(Intent.CATEGORY_OPENABLE), request);
        } catch (Exception e) {
            js("toast('No file picker was found on this phone.')");
        }
    }
}
