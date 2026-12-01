package com.example.tendermanagementapp.model;

public class SimpleResponse {
    private boolean success;
    private String message;
    private boolean hasAccess;

    public boolean isSuccess() {
        return success;
    }

    public String getMessage() {
        return message;
    }

    public boolean hasAccess() {
        return hasAccess;
    }
}