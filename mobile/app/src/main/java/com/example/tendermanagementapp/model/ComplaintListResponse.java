package com.example.tendermanagementapp.model;

import java.util.List;

public class ComplaintListResponse {
    private boolean success;
    private List<Complaint> data;
    private String message;

    public boolean isSuccess() {
        return success;
    }

    public List<Complaint> getData() {
        return data;
    }

    public String getMessage() {
        return message;
    }
}
