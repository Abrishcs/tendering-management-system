package com.example.tendermanagementapp.model;

import java.util.List;

public class BidsResponse {
    private boolean success;
    private List<Bid> data;

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public List<Bid> getData() {
        return data;
    }

    public void setData(List<Bid> data) {
        this.data = data;
    }
}