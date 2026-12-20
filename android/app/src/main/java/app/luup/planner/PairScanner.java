package app.luup.planner;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

@CapacitorPlugin(name = "PairScanner")
public class PairScanner extends Plugin {
    @PluginMethod
    public void scan(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            GmsBarcodeScannerOptions options = new GmsBarcodeScannerOptions.Builder()
                .setBarcodeFormats(Barcode.FORMAT_QR_CODE).enableAutoZoom().build();
            GmsBarcodeScanning.getClient(getActivity(), options).startScan()
                .addOnSuccessListener(barcode -> {
                    JSObject result = new JSObject();
                    result.put("value", barcode.getRawValue());
                    call.resolve(result);
                })
                .addOnCanceledListener(() -> call.resolve(new JSObject()))
                .addOnFailureListener(error -> call.reject("Scanner unavailable"));
        });
    }
}
