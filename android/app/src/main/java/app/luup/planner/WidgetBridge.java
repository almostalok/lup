package app.luup.planner;

import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.content.Intent;
import java.util.*;

@CapacitorPlugin(name="WidgetBridge")
public class WidgetBridge extends Plugin {
    @PluginMethod public void publish(PluginCall call) {
        getActivity().runOnUiThread(()->{
            var prefs=TodoWidget.data(getContext());
            var edit=prefs.edit();
            String items=call.getArray("items").toString();
            if(!items.equals(prefs.getString("items",null))) {
                edit.putString("items",items).apply();
                TodoWidget.redraw(getContext());
            }
            call.resolve();
        });
    }
    @PluginMethod public void pending(PluginCall call) {
        getActivity().runOnUiThread(()->{
            JSObject result=new JSObject();
            result.put("ids",new JSArray(TodoWidget.data(getContext()).getStringSet("pending",Collections.emptySet())));
            Intent intent=getActivity().getIntent();
            boolean open="app.luup.LIST".equals(intent.getAction());
            if(open) intent.setAction(null);
            result.put("open",open);
            call.resolve(result);
        });
    }
    @Override protected void handleOnNewIntent(Intent intent){
        if("app.luup.LIST".equals(intent.getAction())){
            getActivity().setIntent(intent);
            notifyListeners("open",new JSObject());
        }
    }
    @PluginMethod public void ack(PluginCall call) {
        getActivity().runOnUiThread(()->{
            var prefs=TodoWidget.data(getContext());
            Set<String> keys=new HashSet<>(prefs.getStringSet("pending",Collections.emptySet()));
            JSArray ids=call.getArray("ids");
            for(int i=0;i<ids.length();i++) keys.remove(ids.optString(i));
            prefs.edit().putStringSet("pending",keys).apply();
            TodoWidget.redraw(getContext());
            call.resolve();
        });
    }
}
