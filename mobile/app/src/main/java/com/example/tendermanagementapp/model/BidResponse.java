package com.example.tendermanagementapp.model;

public class BidResponse {
    private boolean success;
    private String message;
    private Bid data;

    public boolean isSuccess() { return success; }
    public String getMessage() { return message; }
    public Bid getData() { return data; }
}