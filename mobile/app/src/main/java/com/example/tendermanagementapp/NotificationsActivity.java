package com.example.tendermanagementapp;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.Notification;
import com.example.tendermanagementapp.model.NotificationListResponse;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.network.RetrofitClient;
import java.util.ArrayList;
import java.util.List;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class NotificationsActivity extends AppCompatActivity
        implements NotificationAdapter.OnNotificationClickListener {

    private RecyclerView recyclerView;
    private NotificationAdapter adapter;
    private List<Notification> notificationList = new ArrayList<>();
    private TenderApiService apiService;
    private String token;
    private LinearLayout emptyState;
    private Button btnMarkAllRead;
    private ProgressBar progressBar;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_notifications);

        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }

        recyclerView = findViewById(R.id.recyclerNotifications);
        emptyState = findViewById(R.id.emptyState);
        btnMarkAllRead = findViewById(R.id.btnMarkAllRead);
        progressBar = findViewById(R.id.progressBar);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new NotificationAdapter(notificationList, this);
        recyclerView.setAdapter(adapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        token = "Bearer " + prefs.getString("token", "");

        btnMarkAllRead.setOnClickListener(v -> markAllAsRead());

        loadNotifications();
    }

    private void loadNotifications() {
        progressBar.setVisibility(View.VISIBLE);
        apiService.getNotifications(token).enqueue(new Callback<NotificationListResponse>() {
            @Override
            public void onResponse(Call<NotificationListResponse> call, Response<NotificationListResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    notificationList.clear();
                    notificationList.addAll(response.body().getData());
                    adapter.notifyDataSetChanged();

                    if (notificationList.isEmpty()) {
                        emptyState.setVisibility(View.VISIBLE);
                        recyclerView.setVisibility(View.GONE);
                        btnMarkAllRead.setVisibility(View.GONE);
                    } else {
                        emptyState.setVisibility(View.GONE);
                        recyclerView.setVisibility(View.VISIBLE);
                        btnMarkAllRead.setVisibility(View.VISIBLE);
                    }
                } else {
                    Toast.makeText(NotificationsActivity.this, "Failed to load notifications", Toast.LENGTH_SHORT)
                            .show();
                }
            }

            @Override
            public void onFailure(Call<NotificationListResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(NotificationsActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void markAllAsRead() {
        apiService.markAllNotificationsAsRead(token).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                if (response.isSuccessful()) {
                    Toast.makeText(NotificationsActivity.this, "All marked as read", Toast.LENGTH_SHORT).show();
                    loadNotifications();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                Toast.makeText(NotificationsActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    public void onNotificationClick(Notification notification) {
        if (!notification.isRead()) {
            apiService.markNotificationAsRead(token, notification.getId()).enqueue(new Callback<SimpleResponse>() {
                @Override
                public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                    if (response.isSuccessful()) {
                        // Update locally instead of reloading everything for better UX
                        notification.setRead(true);
                        adapter.notifyDataSetChanged();
                    }
                }

                @Override
                public void onFailure(Call<SimpleResponse> call, Throwable t) {
                    // Silently fail
                }
            });
        }

        // Handle navigation based on notification type
        String type = notification.getType();
        if ("tender_awarded".equals(type) || "bid_status_update".equals(type)) {
            // Navigate to My Bids
            // startActivity(new Intent(this, MyBidsActivity.class));
        } else if ("payment_approved".equals(type)) {
            // Navigate to Payments
            // startActivity(new Intent(this, PaymentActivity.class));
        }
    }
}
