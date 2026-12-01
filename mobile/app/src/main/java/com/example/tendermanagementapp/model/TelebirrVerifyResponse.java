package com.example.tendermanagementapp.model;

public class TelebirrVerifyResponse {
    private boolean success;
    private String status;
    private Payment payment;
    private String message;

    public boolean isSuccess() {
        return success;
    }

    public String getStatus() {
        return status;
    }

    public Payment getPayment() {
        return payment;
    }

    public String getMessage() {
        return message;
    }
}
