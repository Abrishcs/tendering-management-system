package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class Payment {
    @SerializedName(value = "id", alternate = { "_id" })
    private String id;
    private String bidderId;
    private String bidderName;
    private String purpose;
    private double amount;
    private String tenderId;
    private String paymentMethod;
    private String status;
    private String submittedAt;
    private String description;
    private String transactionId;
    private String financeOfficerResponse;

    // Getters
    public String getId() {
        return id;
    }

    public String getBidderId() {
        return bidderId;
    }

    public String getBidderName() {
        return bidderName;
    }

    public String getPurpose() {
        return purpose;
    }

    public double getAmount() {
        return amount;
    }

    public String getTenderId() {
        return tenderId;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public String getStatus() {
        return status;
    }

    public String getSubmittedAt() {
        return submittedAt;
    }

    public String getDescription() {
        return description;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public String getFinanceOfficerResponse() {
        return financeOfficerResponse;
    }
}
