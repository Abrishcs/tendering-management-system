package com.example.tendermanagementapp.model;

public class DocumentAccessResponse {
    private boolean success;
    private boolean hasAccess;
    private boolean requiresPayment;
    private double amount;
    private String message;

    private String pendingPayment;

    public boolean isSuccess() {
        return success;
    }

    public boolean isHasAccess() {
        return hasAccess;
    }

    public boolean isRequiresPayment() {
        return requiresPayment;
    }

    public double getAmount() {
        return amount;
    }

    public String getMessage() {
        return message;
    }

    public String getPendingPayment() {
        return pendingPayment;
    }
}
