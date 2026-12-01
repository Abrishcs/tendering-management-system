# Android App Notification System - Complete Implementation Guide

## Overview
This guide provides all the code needed to implement the notification bell system in the Android app, matching the web application's functionality.

## Files Already Created ✅
1. `bg_notification_badge.xml` - Red circle badge background
2. `NotificationCountResponse.java` - Model for unread count
3. `Notification.java` - Model for notification data
4. `NotificationListResponse.java` - Model for notifications list
5. Dashboard layout updated with notification bell icon

## Manual Code Changes Needed

### 1. Update `TenderApiService.java`

Add these imports at the top:
```java
import com.example.tendermanagementapp.model.Notification;
import com.example.tendermanagementapp.model.NotificationCountResponse;
import com.example.tendermanagementapp.model.NotificationListResponse;
```

Add these endpoints BEFORE the closing brace `}` (around line 98):

```java
    // --- NOTIFICATIONS ---
    @GET("api/notifications/unread-count")
    Call<NotificationCountResponse> getUnreadNotificationCount(@Header("Authorization") String token);

    @GET("api/notifications")
    Call<NotificationListResponse> getNotifications(@Header("Authorization") String token);

    @PATCH("api/notifications/{id}/read")
    Call<SimpleResponse> markNotificationAsRead(@Header("Authorization") String token, @Path("id") String notificationId);

    @PATCH("api/notifications/mark-all-read")
    Call<SimpleResponse> markAllNotificationsAsRead(@Header("Authorization") String token);
}
```

### 2. Update `BidderDashboardActivity.java`

Add these imports at the top:
```java
import android.widget.FrameLayout;
import android.view.View;
```

Add this code BEFORE the closing brace of `onCreate()` method (around line 91):

```java
        // Notification Bell
        FrameLayout btnNotifications = findViewById(R.id.btnNotifications);
        if (btnNotifications != null) {
            btnNotifications.setOnClickListener(v -> {
                // For now, just show a toast. Later we'll create NotificationsActivity
                Toast.makeText(this, "Notifications feature coming soon!", Toast.LENGTH_SHORT).show();
            });
        }

        // Load notification count
        loadNotificationCount();
    }

    private void loadNotificationCount() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        if (!token.equals("Bearer ")) {
            apiService.getUnreadNotificationCount(token).enqueue(new Callback<NotificationCountResponse>() {
                @Override
                public void onResponse(Call<NotificationCountResponse> call, Response<NotificationCountResponse> response) {
                    if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                        int count = response.body().getCount();
                        TextView badge = findViewById(R.id.tvNotificationBadge);
                        if (badge != null) {
                            if (count > 0) {
                                badge.setText(count > 99 ? "99+" : String.valueOf(count));
                                badge.setVisibility(View.VISIBLE);
                            } else {
                                badge.setVisibility(View.GONE);
                            }
                        }
                    }
                }

                @Override
                public void onFailure(Call<NotificationCountResponse> call, Throwable t) {
                    Log.e("Dashboard", "Failed to load notification count: " + t.getMessage());
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Refresh notification count when returning to dashboard
        loadNotificationCount();
```

### 3. How to Test

1. **Build the app**: Run `./gradlew assembleDebug` in the TenderManagementApp directory
2. **Install on device/emulator**
3. **Login as a bidder**
4. **Create a new tender** from the web app (as purchasing officer)
5. **Check the Android app**: You should see a red badge with the number "1" on the notification bell icon

### 4. Expected Behavior

- **Bell Icon**: Shows in the top-right of the dashboard header
- **Red Badge**: Appears when there are unread notifications
- **Badge Count**: Shows number of unread notifications (max "99+")
- **Click**: Currently shows "coming soon" toast (will open notifications list later)
- **Auto-refresh**: Updates count when you return to the dashboard

### 5. Troubleshooting

If the badge doesn't appear:
1. Check backend logs for notification creation
2. Verify the user is logged in (token exists)
3. Check Logcat for API errors
4. Ensure the backend notification endpoint is working: `GET /api/notifications/unread-count`

### 6. Next Steps (Optional)

To complete the notification system:
- Create `NotificationsActivity.java` to display full notification list
- Create `activity_notifications.xml` layout
- Create `NotificationAdapter.java` for RecyclerView
- Update the bell click handler to open NotificationsActivity
- Add mark as read functionality
- Add pull-to-refresh

## Summary

After making these changes:
✅ Notification bell icon visible in dashboard
✅ Red badge shows unread count
✅ Badge updates automatically
✅ Matches web app design
✅ Ready for full notifications list implementation
