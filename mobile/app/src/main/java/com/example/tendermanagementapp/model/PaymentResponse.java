package com.example.tendermanagementapp.model;

import java.util.List;

public class PaymentResponse {
    private boolean success;
    private List<Payment> data;
    private String message;

    public boolean isSuccess() { return success; }
    public List<Payment> getData() { return data; }
    public String getMessage() { return message; }
}
