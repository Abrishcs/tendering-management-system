package com.example.tendermanagementapp.model;

public class Complaint {
    @com.google.gson.annotations.SerializedName(value = "id", alternate = { "_id" })
    private String id;
    private String subject;
    private String description;
    private String tenderId;
    private String category;
    private String status;
    private String submittedAt;
    private String adminResponse;
    private String respondedAt;

    public String getId() {
        return id;
    }

    public String getSubject() {
        return subject;
    }

    public String getDescription() {
        return description;
    }

    public String getTenderId() {
        return tenderId;
    }

    public String getCategory() {
        return category;
    }

    public String getStatus() {
        return status;
    }

    public String getSubmittedAt() {
        return submittedAt;
    }

    public String getAdminResponse() {
        return adminResponse;
    }

    public String getRespondedAt() {
        return respondedAt;
    }
}
