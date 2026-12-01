package com.example.tendermanagementapp.network;

import android.content.Context;
import android.content.SharedPreferences;
import com.example.tendermanagementapp.BuildConfig;
import com.example.tendermanagementapp.MyApplication;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class RetrofitClient {
    private static String BASE_URL = BuildConfig.API_BASE_URL;
    private static Retrofit retrofit = null;

    public static String normalizeBaseUrl(String input) {
        if (input == null || input.trim().isEmpty()) {
            return BuildConfig.API_BASE_URL;
        }
        String trimmed = input.trim();
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return trimmed.endsWith("/") ? trimmed : trimmed + "/";
        }
        // Backward compatibility for bare IP/hostname entered in ServerPrefs
        return "http://" + trimmed + ":5000/";
    }

    public static String getBaseUrl() {
        Context context = MyApplication.getInstance();
        if (context == null) {
            return BuildConfig.API_BASE_URL;
        }
        SharedPreferences prefs = context.getSharedPreferences("ServerPrefs", Context.MODE_PRIVATE);
        String saved = prefs.getString("server_ip", null);
        return normalizeBaseUrl(saved);
    }

    public static Retrofit getClient() {
        String newUrl = getBaseUrl();

        if (retrofit == null || !BASE_URL.equals(newUrl)) {
            BASE_URL = newUrl;
            retrofit = new Retrofit.Builder()
                    .baseUrl(BASE_URL)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build();
        }
        return retrofit;
    }

    public static String getFixedUrl(String url) {
        if (url == null || url.isEmpty())
            return "";

        String baseUrl = getBaseUrl();

        // 1. Handle localhost/127.0.0.1 replacement
        if (url.startsWith("http://localhost:5000/")) {
            return baseUrl + url.substring("http://localhost:5000/".length());
        }
        if (url.startsWith("http://127.0.0.1:5000/")) {
            return baseUrl + url.substring("http://127.0.0.1:5000/".length());
        }

        // 2. Handle relative paths (e.g., "uploads/image.jpg")
        if (!url.startsWith("http")) {
            if (url.startsWith("/")) {
                return baseUrl + url.substring(1);
            } else {
                return baseUrl + url;
            }
        }

        return url;
    }
}
