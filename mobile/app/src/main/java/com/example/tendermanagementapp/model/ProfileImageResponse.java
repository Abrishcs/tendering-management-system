package com.example.tendermanagementapp.model;

public class ProfileImageResponse {
    private boolean success;
    private String message;
    private Data data;

    public boolean isSuccess() {
        return success;
    }

    public String getMessage() {
        return message;
    }

    public Data getData() {
        return data;
    }

    public static class Data {
        private String profileImage;

        public String getProfileImage() {
            return profileImage;
        }
    }
}
