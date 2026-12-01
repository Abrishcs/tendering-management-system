package com.example.tendermanagementapp.model;

public class PaymentRequest {
    private String purpose;
    private double amount;
    private String tenderId;
    private String paymentMethod;
    private String description;
    private String bidderId;
    private String bidderEmail;
    private String bidderName;
    private String status;
    private String submittedAt;

    public PaymentRequest() {
    }

    public PaymentRequest(String purpose, double amount, String tenderId, String paymentMethod, String description) {
        this.purpose = purpose;
        this.amount = amount;
        this.tenderId = tenderId;
        this.paymentMethod = paymentMethod;
        this.description = description;
        this.status = "pending";
    }

    public void setBidderInfo(String id, String email, String name) {
        this.bidderId = id;
        this.bidderEmail = email;
        this.bidderName = name;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public double getAmount() {
        return amount;
    }

    public void setAmount(double amount) {
        this.amount = amount;
    }

    public String getTenderId() {
        return tenderId;
    }

    public void setTenderId(String tenderId) {
        this.tenderId = tenderId;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setNotes(String notes) {
        this.description = notes;
    } // Alias for description
}
