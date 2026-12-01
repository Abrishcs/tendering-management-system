package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class UserListResponse {
    @SerializedName("success")
    private boolean success;

    @SerializedName("data")
    private List<User> data;

    @SerializedName("message")
    private String message;

    public boolean isSuccess() {
        return success;
    }

    public List<User> getData() {
        return data;
    }

    public String getMessage() {
        return message;
    }
}
