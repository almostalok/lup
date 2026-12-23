package app.luup.planner;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onResume() {
        super.onResume();
        UpdateReceiver.check(this);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PairScanner.class);
        registerPlugin(WidgetBridge.class);
        super.onCreate(savedInstanceState);
        // Android can draw its own scroll indicators outside the web content.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setVerticalScrollBarEnabled(false);
            getBridge().getWebView().setHorizontalScrollBarEnabled(false);
        }
    }
}
