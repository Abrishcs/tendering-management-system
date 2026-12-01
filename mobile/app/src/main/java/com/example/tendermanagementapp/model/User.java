package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class User {
    @SerializedName(value = "id", alternate = { "_id" })
    private String id;

    @SerializedName("username")
    private String username;

    @SerializedName("email")
    private String email;

    @SerializedName("role")
    private String role;

    @SerializedName("status")
    private String status;

    @SerializedName("profile")
    private UserProfile profile;

    @SerializedName("registeredAt")
    private String registeredAt;

    @SerializedName("createdAt")
    private String createdAt;

    // Getters
    public String getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }

    public String getStatus() {
        return status;
    }

    public UserProfile getProfile() {
        return profile;
    }

    public String getRegisteredAt() {
        return registeredAt;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    // Setters
    public void setStatus(String status) {
        this.status = status;
    }
}
