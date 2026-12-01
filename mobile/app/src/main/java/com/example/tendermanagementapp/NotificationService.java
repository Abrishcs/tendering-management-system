package com.example.tendermanagementapp;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.IBinder;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.NotificationCountResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class NotificationService extends Service {

    private static final String TAG = "NotificationService";
    private static final long POLL_INTERVAL = 60000; // 1 minute
    private Handler handler = new Handler();
    private TenderApiService apiService;
    private int lastCount = -1;

    private Runnable pollRunnable = new Runnable() {
        @Override
        public void run() {
            checkNotifications();
            handler.postDelayed(this, POLL_INTERVAL);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        apiService = RetrofitClient.getClient().create(TenderApiService.class);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        handler.removeCallbacks(pollRunnable);
        handler.post(pollRunnable);
        return START_STICKY;
    }

    private void checkNotifications() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = prefs.getString("token", "");
        if (token.isEmpty())
            return;

        apiService.getUnreadNotificationCount("Bearer " + token).enqueue(new Callback<NotificationCountResponse>() {
            @Override
            public void onResponse(Call<NotificationCountResponse> call, Response<NotificationCountResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    int count = response.body().getCount();
                    if (count > 0 && count != lastCount) {
                        showNotification(count);
                        lastCount = count;
                    }
                }
            }

            @Override
            public void onFailure(Call<NotificationCountResponse> call, Throwable t) {
                Log.e(TAG, "Failed to fetch notification count", t);
            }
        });
    }

    private void showNotification(int count) {
        Intent intent = new Intent(this, NotificationsActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, MyApplication.CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_bell)
                .setContentTitle("New Notifications")
                .setContentText("You have " + count + " unread notifications")
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .setNumber(count); // This sets the number on the App Icon Badge

        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.notify(1, builder.build());
        }
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        handler.removeCallbacks(pollRunnable);
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
