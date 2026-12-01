package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class UserStatusUpdate {
    @SerializedName("status")
    private String status;

    public UserStatusUpdate(String status) {
        this.status = status;
    }
}
