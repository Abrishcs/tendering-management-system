package com.example.tendermanagementapp.model;

import java.util.List;

public class NotificationListResponse {
    private boolean success;
    private List<Notification> data;

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public List<Notification> getData() {
        return data;
    }

    public void setData(List<Notification> data) {
        this.data = data;
    }
}
