package com.example.tendermanagementapp.model;
import java.util.List;

public class MyBidsResponse {
    private boolean success;
    private List<Bid> data;

    public boolean isSuccess() { return success; }
    public List<Bid> getData() { return data; }
}