package com.example.tendermanagementapp.api;

import android.content.Context;
import android.content.SharedPreferences;
import android.preference.PreferenceManager;

import com.example.tendermanagementapp.MyApplication;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

import okhttp3.Interceptor;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class ApiClient {
    private static String currentBaseUrl = null;
    private static Retrofit retrofit = null;
    private static OkHttpClient client = null;

    public static Retrofit getClient() {
        String targetUrl = RetrofitClient.getBaseUrl();
        if (retrofit == null || !targetUrl.equals(currentBaseUrl)) {
            currentBaseUrl = targetUrl;
            // Create OkHttp client with interceptors
            HttpLoggingInterceptor logging = new HttpLoggingInterceptor();
            logging.setLevel(HttpLoggingInterceptor.Level.BODY);

            // Add auth interceptor
            OkHttpClient.Builder httpClient = new OkHttpClient.Builder();
            httpClient.addInterceptor(logging);
            httpClient.addInterceptor(new AuthInterceptor());
            httpClient.connectTimeout(30, TimeUnit.SECONDS);
            httpClient.readTimeout(30, TimeUnit.SECONDS);

            client = httpClient.build();

            retrofit = new Retrofit.Builder()
                    .baseUrl(currentBaseUrl)
                    .client(client)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build();
        }
        return retrofit;
    }

    // Auth interceptor to add token to requests
    private static class AuthInterceptor implements Interceptor {
        @Override
        public Response intercept(Chain chain) throws IOException {
            Request original = chain.request();

            // Get token from shared preferences
            SharedPreferences preferences = PreferenceManager.getDefaultSharedPreferences(MyApplication.getInstance());
            String token = preferences.getString("auth_token", null);

            Request.Builder requestBuilder = original.newBuilder();

            // Add auth header if token exists
            if (token != null) {
                requestBuilder.header("Authorization", "Bearer " + token);
            }

            // Add content type
            requestBuilder.header("Content-Type", "application/json");

            Request request = requestBuilder.build();
            return chain.proceed(request);
        }
    }
}