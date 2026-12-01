package com.example.tendermanagementapp.model;

public class FeedbackRequest {
    private int rating;
    private String message;
    private String tenderId;

    public FeedbackRequest(int rating, String message, String tenderId) {
        this.rating = rating;
        this.message = message;
        this.tenderId = tenderId;
    }

    public int getRating() {
        return rating;
    }

    public void setRating(int rating) {
        this.rating = rating;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getTenderId() {
        return tenderId;
    }

    public void setTenderId(String tenderId) {
        this.tenderId = tenderId;
    }
}
