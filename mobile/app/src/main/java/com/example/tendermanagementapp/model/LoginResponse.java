package com.example.tendermanagementapp.model;

public class LoginResponse {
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

    public class Data {
        private String token;
        private String refreshToken;
        private User user;

        public String getToken() {
            return token;
        }

        public String getRefreshToken() {
            return refreshToken;
        }

        public User getUser() {
            return user;
        }
    }

    public class User {
        @com.google.gson.annotations.SerializedName(value = "id", alternate = { "_id" })
        private String id;
        private String email;
        private String username;
        private String role;
        private UserProfile profile;

        public String getId() {
            return id;
        }

        public String getEmail() {
            return email;
        }

        public String getUsername() {
            return username;
        }

        public String getRole() {
            return role;
        }

        public UserProfile getProfile() {
            return profile;
        }
    }
}