set -e
sed -i '/^dependencies {/a\    implementation "com.google.android.gms:play-services-ads:24.9.0"' android/app/build.gradle
sed -i 's|</application>|    <meta-data android:name="com.google.android.gms.ads.INTEGRATION_MANAGER" android:value="webview"/>\n    </application>|' android/app/src/main/AndroidManifest.xml
M=$(find android/app/src/main/java -name MainActivity.java)
PKG=$(grep '^package' "$M")
cat > "$M" << JAVA
$PKG

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import android.webkit.CookieManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.ads.MobileAds;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView web = getBridge().getWebView();
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        MobileAds.registerWebView(web);
        web.reload();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                web.evaluateJavascript("(window.crBack&&window.crBack())?1:0", value -> {
                    if (!"1".equals(value)) moveTaskToBack(true);
                });
            }
        });
    }
}
JAVA
grep -q play-services-ads android/app/build.gradle
grep -q INTEGRATION_MANAGER android/app/src/main/AndroidManifest.xml
