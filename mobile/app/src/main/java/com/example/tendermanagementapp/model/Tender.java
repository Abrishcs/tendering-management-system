package com.example.tendermanagementapp.model;

import java.io.Serializable;
import java.util.List;

public class Tender implements Serializable {
    @com.google.gson.annotations.SerializedName(value = "id", alternate = { "_id" })
    private String id;
    private String title;
    private String category;
    private double budget;
    private String status;
    private String closingDate;
    private String description;
    private List<TenderDocument> documents;

    public String getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getCategory() {
        return category;
    }

    public double getBudget() {
        return budget;
    }

    public String getStatus() {
        return status;
    }

    public String getClosingDate() {
        return closingDate;
    }

    public String getDescription() {
        return description;
    }

    public List<TenderDocument> getDocuments() {
        return documents;
    }
}