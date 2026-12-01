package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class EmployeeRegistrationRequest {
    @SerializedName("email")
    private String email;

    @SerializedName("password")
    private String password;

    @SerializedName("role")
    private String role;

    @SerializedName("status")
    private String status;

    @SerializedName("profile")
    private UserProfile profile;

    @SerializedName("registeredAt")
    private String registeredAt;

    public EmployeeRegistrationRequest(String email, String password, String role, String status, UserProfile profile,
            String registeredAt) {
        this.email = email;
        this.password = password;
        this.role = role;
        this.status = status;
        this.profile = profile;
        this.registeredAt = registeredAt;
    }
}
