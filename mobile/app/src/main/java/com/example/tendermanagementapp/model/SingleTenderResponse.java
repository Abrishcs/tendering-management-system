package com.example.tendermanagementapp.model;

public class SingleTenderResponse {
    private boolean success;
    private Tender data;

    public boolean isSuccess() {
        return success;
    }

    public Tender getData() {
        return data;
    }
}
