package app.luup.planner;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.*;
import org.json.*;

public class TodoWidget extends AppWidgetProvider {
    static SharedPreferences data(Context context) {
        return context.getSharedPreferences("luupWidget", Context.MODE_PRIVATE);
    }
    static void redraw(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        for(int id : manager.getAppWidgetIds(new ComponentName(c, TodoWidget.class))) {
            render(c,manager,id);
        }
    }
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids) {
        for(int id:ids) render(c,m,id);
    }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        render(c,m,id);
    }
    @Override public void onReceive(Context c,Intent intent) {
        if ("app.luup.COMPLETE".equals(intent.getAction())) {
            String key = intent.getStringExtra("key");
            if (key == null) return;
            Set<String> pending = new HashSet<>(data(c).getStringSet("pending",Collections.emptySet()));
            pending.add(key);
            data(c).edit().putStringSet("pending",pending).apply();
            redraw(c);
        } else super.onReceive(c,intent);
    }
    static void render(Context c,AppWidgetManager m,int id) {
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.luup_todo);
        v.removeAllViews(R.id.todo_rows);
        int flags=PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        Intent open=new Intent(c,MainActivity.class).setAction("app.luup.LIST");
        PendingIntent launch=PendingIntent.getActivity(c,0,open,flags);
        v.setOnClickPendingIntent(R.id.todo_header,launch);
        v.setOnClickPendingIntent(R.id.todo_add,launch);
        int height=m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,190);
        int limit=Math.max(1,Math.min(8,(height-98)/40));
        int count=0;
        Set<String> pending=data(c).getStringSet("pending",Collections.emptySet());
        try {
            JSONArray items=new JSONArray(data(c).getString("items","[]"));
            for(int i=0;i<items.length();i++){
                JSONObject item=items.getJSONObject(i);
                String key=item.getString("id");
                if(pending.contains(key)) continue;
                if(++count>limit) continue;
                Intent check=new Intent(c,TodoWidget.class).setAction("app.luup.COMPLETE").putExtra("key",key);
                check.setData(new android.net.Uri.Builder().scheme("luupwidget").authority("complete").appendPath(key).build());
                RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.luup_row);
                row.setTextViewText(R.id.todo_text,"◯   "+item.getString("title"));
                row.setContentDescription(R.id.todo_text,"Complete "+item.getString("title"));
                row.setOnClickPendingIntent(R.id.todo_text,PendingIntent.getBroadcast(c,0,check,flags));
                v.addView(R.id.todo_rows,row);
            }
        } catch(JSONException ignored) {}
        v.setTextViewText(R.id.todo_header,"Luup   ·   To-do   "+count);
        if(count==0){
            RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.luup_row);
            row.setTextViewText(R.id.todo_text,"No open items");
            row.setOnClickPendingIntent(R.id.todo_text,launch);
            v.addView(R.id.todo_rows,row);
        }
        if(!pending.isEmpty()) v.setTextViewText(R.id.todo_add,"Open Luup to sync");
        m.updateAppWidget(id,v);
    }
}
