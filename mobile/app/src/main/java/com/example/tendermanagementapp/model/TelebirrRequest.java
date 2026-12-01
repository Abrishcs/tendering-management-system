package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class TelebirrRequest {
    private String tenderId;

    @SerializedName("senderPhone")
    private String phoneNumber;

    private String pin;
    private double amount;
    private String purpose;

    public TelebirrRequest(String tenderId, String phoneNumber, String pin, double amount, String purpose) {
        this.tenderId = tenderId;
        this.phoneNumber = phoneNumber;
        this.pin = pin;
        this.amount = amount;
        this.purpose = purpose;
    }
}
