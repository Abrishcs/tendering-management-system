package com.example.tendermanagementapp.model;
import java.util.List;

public class TenderResponse {
    private boolean success;
    private List<Tender> data;

    public boolean isSuccess() { return success; }
    public List<Tender> getData() { return data; }
}