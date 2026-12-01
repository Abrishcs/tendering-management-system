package com.example.tendermanagementapp;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.model.Notification;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

public class NotificationAdapter extends RecyclerView.Adapter<NotificationAdapter.ViewHolder> {

    private List<Notification> notifications;
    private OnNotificationClickListener listener;

    public interface OnNotificationClickListener {
        void onNotificationClick(Notification notification);
    }

    public NotificationAdapter(List<Notification> notifications, OnNotificationClickListener listener) {
        this.notifications = notifications;
        this.listener = listener;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_notification, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        Notification notif = notifications.get(position);

        holder.tvTitle.setText(notif.getTitle());
        holder.tvMessage.setText(notif.getMessage());
        holder.tvTime.setText(getTimeAgo(notif.getCreatedAt()));

        // Set icon and background based on type
        holder.tvIcon.setText(getIconForType(notif.getType()));
        holder.iconContainer.setBackgroundResource(getBgForType(notif.getType()));

        // Show unread indicator
        holder.unreadIndicator.setVisibility(notif.isRead() ? View.GONE : View.VISIBLE);

        // Styling for read/unread
        if (notif.isRead()) {
            holder.readOverlay.setVisibility(View.VISIBLE);
            holder.tvTitle.setTextColor(holder.itemView.getContext().getResources().getColor(R.color.slate_500));
            holder.tvMessage.setTextColor(holder.itemView.getContext().getResources().getColor(R.color.slate_400));
        } else {
            holder.readOverlay.setVisibility(View.GONE);
            holder.tvTitle.setTextColor(holder.itemView.getContext().getResources().getColor(R.color.slate_900));
            holder.tvMessage.setTextColor(holder.itemView.getContext().getResources().getColor(R.color.slate_600));
        }

        holder.itemView.setOnClickListener(v -> {
            if (listener != null) {
                listener.onNotificationClick(notif);
            }
        });
    }

    @Override
    public int getItemCount() {
        return notifications.size();
    }

    private String getIconForType(String type) {
        if (type == null)
            return "🔔";
        switch (type) {
            case "tender_published":
                return "📢";
            case "bid_submitted":
                return "📤";
            case "tender_awarded":
                return "🏆";
            case "bid_rejected":
                return "❌";
            case "payment_approved":
                return "💰";
            case "payment_rejected":
                return "⚠️";
            case "complaint_update":
                return "⚖️";
            default:
                return "🔔";
        }
    }

    private int getBgForType(String type) {
        if (type == null)
            return R.drawable.bg_icon_circle_blue;
        switch (type) {
            case "tender_awarded":
            case "payment_approved":
                return R.drawable.bg_icon_circle_green;
            case "bid_rejected":
            case "payment_rejected":
                return R.drawable.bg_icon_circle_red;
            case "tender_published":
                return R.drawable.bg_icon_circle_gold;
            default:
                return R.drawable.bg_icon_circle_blue;
        }
    }

    private String getTimeAgo(String createdAt) {
        if (createdAt == null)
            return "";
        try {
            SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date date = sdf.parse(createdAt);
            long timeInMillis = date.getTime();
            long now = System.currentTimeMillis();
            long diff = now - timeInMillis;

            long seconds = diff / 1000;
            long minutes = seconds / 60;
            long hours = minutes / 60;
            long days = hours / 24;

            if (days > 0)
                return days + "d ago";
            if (hours > 0)
                return hours + "h ago";
            if (minutes > 0)
                return minutes + "m ago";
            return "Just now";
        } catch (Exception e) {
            return "";
        }
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        TextView tvIcon, tvTitle, tvMessage, tvTime;
        View unreadIndicator, readOverlay, iconContainer;

        ViewHolder(View itemView) {
            super(itemView);
            tvIcon = itemView.findViewById(R.id.tvIcon);
            tvTitle = itemView.findViewById(R.id.tvTitle);
            tvMessage = itemView.findViewById(R.id.tvMessage);
            tvTime = itemView.findViewById(R.id.tvTime);
            unreadIndicator = itemView.findViewById(R.id.unreadIndicator);
            readOverlay = itemView.findViewById(R.id.readOverlay);
            iconContainer = itemView.findViewById(R.id.iconContainer);
        }
    }
}
