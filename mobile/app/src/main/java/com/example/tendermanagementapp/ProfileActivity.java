package com.example.tendermanagementapp;

import android.Manifest;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Log;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.bumptech.glide.Glide;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.ProfileImageResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class ProfileActivity extends AppCompatActivity {

    private static final int PICK_IMAGE_REQUEST = 1;
    private static final int PERMISSION_REQUEST_CODE = 100;

    private ImageView ivProfileImage;
    private TextView tvFullName, tvEmail, tvRole, tvPhone, tvCompany;
    private TenderApiService apiService;
    private String userId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_profile);

        // Initialize views
        ivProfileImage = findViewById(R.id.ivProfileImage);
        tvFullName = findViewById(R.id.tvFullName);
        tvEmail = findViewById(R.id.tvEmail);
        tvRole = findViewById(R.id.tvRole);
        tvPhone = findViewById(R.id.tvPhone);
        tvCompany = findViewById(R.id.tvCompany);

        // Initialize API
        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        // Load user data from SharedPreferences
        loadUserData();

        // Set up image upload button
        findViewById(R.id.btnUploadImage).setOnClickListener(v -> checkPermissionAndPickImage());

        // Set up profile update button
        findViewById(R.id.btnUpdateProfile).setOnClickListener(v -> updateProfile());

        // Set up password update
        findViewById(R.id.btnUpdatePassword).setOnClickListener(v -> updatePassword());
    }

    private void updateProfile() {
        com.google.android.material.textfield.TextInputEditText etFullName = findViewById(R.id.etFullName);
        com.google.android.material.textfield.TextInputEditText etPhone = findViewById(R.id.etPhone);
        com.google.android.material.textfield.TextInputEditText etCompany = findViewById(R.id.etCompany);

        String fullName = etFullName.getText().toString().trim();
        String phone = etPhone.getText().toString().trim();
        String company = etCompany.getText().toString().trim();

        if (fullName.isEmpty()) {
            Toast.makeText(this, "Full Name is required", Toast.LENGTH_SHORT).show();
            return;
        }

        // Prepare request
        java.util.Map<String, Object> body = new java.util.HashMap<>();
        body.put("fullName", fullName);
        body.put("phone", phone);
        body.put("companyName", company);

        // Get token
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        apiService.updateProfile(token, body)
                .enqueue(new Callback<com.example.tendermanagementapp.model.SimpleResponse>() {
                    @Override
                    public void onResponse(Call<com.example.tendermanagementapp.model.SimpleResponse> call,
                            Response<com.example.tendermanagementapp.model.SimpleResponse> response) {
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            Toast.makeText(ProfileActivity.this, "Profile updated successfully!", Toast.LENGTH_SHORT)
                                    .show();

                            // Update SharedPreferences
                            SharedPreferences.Editor editor = prefs.edit();
                            editor.putString("fullName", fullName);
                            editor.putString("phone", phone);
                            editor.putString("company", company);
                            editor.apply();

                            // Update UI
                            tvFullName.setText(fullName);
                            tvPhone.setText(phone);
                            tvCompany.setText(company);
                        } else {
                            Toast.makeText(ProfileActivity.this, "Update failed", Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(Call<com.example.tendermanagementapp.model.SimpleResponse> call,
                            Throwable t) {
                        Toast.makeText(ProfileActivity.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT)
                                .show();
                    }
                });
    }

    private void updatePassword() {
        com.google.android.material.textfield.TextInputEditText etCurrent = findViewById(R.id.etCurrentPassword);
        com.google.android.material.textfield.TextInputEditText etNew = findViewById(R.id.etNewPassword);
        com.google.android.material.textfield.TextInputEditText etConfirm = findViewById(R.id.etConfirmPassword);

        String currentPassword = etCurrent.getText().toString().trim();
        String newPassword = etNew.getText().toString().trim();
        String confirmPassword = etConfirm.getText().toString().trim();

        if (currentPassword.isEmpty() || newPassword.isEmpty() || confirmPassword.isEmpty()) {
            Toast.makeText(this, "Please fill all password fields", Toast.LENGTH_SHORT).show();
            return;
        }

        if (!newPassword.equals(confirmPassword)) {
            Toast.makeText(this, "New passwords do not match", Toast.LENGTH_SHORT).show();
            return;
        }

        if (newPassword.length() < 8) {
            Toast.makeText(this, "Password must be at least 8 characters", Toast.LENGTH_SHORT).show();
            return;
        }

        // Prepare request
        java.util.Map<String, String> body = new java.util.HashMap<>();
        body.put("currentPassword", currentPassword);
        body.put("newPassword", newPassword);

        // Get token
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        apiService.changePassword(token, body)
                .enqueue(new Callback<com.example.tendermanagementapp.model.SimpleResponse>() {
                    @Override
                    public void onResponse(Call<com.example.tendermanagementapp.model.SimpleResponse> call,
                            Response<com.example.tendermanagementapp.model.SimpleResponse> response) {
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            Toast.makeText(ProfileActivity.this, "Password updated successfully!", Toast.LENGTH_SHORT)
                                    .show();
                            etCurrent.setText("");
                            etNew.setText("");
                            etConfirm.setText("");
                        } else {
                            String errorMsg = "Update failed";
                            try {
                                if (response.errorBody() != null) {
                                    String errorJson = response.errorBody().string();
                                    com.google.gson.JsonObject json = new com.google.gson.JsonParser().parse(errorJson)
                                            .getAsJsonObject();
                                    if (json.has("message")) {
                                        errorMsg = json.get("message").getAsString();
                                    }
                                }
                            } catch (Exception e) {
                                Log.e("ProfileActivity", "Error parsing error body", e);
                            }
                            Toast.makeText(ProfileActivity.this, errorMsg, Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(Call<com.example.tendermanagementapp.model.SimpleResponse> call,
                            Throwable t) {
                        Toast.makeText(ProfileActivity.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT)
                                .show();
                    }
                });
    }

    private void loadUserData() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        userId = prefs.getString("userId", "");
        String fullName = prefs.getString("fullName", "User Name");
        String email = prefs.getString("email", "user@example.com");
        String role = prefs.getString("role", "bidder");
        String phone = prefs.getString("phone", "-");
        String company = prefs.getString("company", "-");
        String profileImage = prefs.getString("profileImage", "");

        tvFullName.setText(fullName);
        tvEmail.setText(email);
        tvRole.setText(role.toUpperCase());
        tvPhone.setText(phone);
        tvCompany.setText(company);

        // Populate EditTexts for editing
        com.google.android.material.textfield.TextInputEditText etFullName = findViewById(R.id.etFullName);
        com.google.android.material.textfield.TextInputEditText etPhone = findViewById(R.id.etPhone);
        com.google.android.material.textfield.TextInputEditText etCompany = findViewById(R.id.etCompany);

        if (etFullName != null)
            etFullName.setText(fullName);
        if (etPhone != null)
            etPhone.setText(phone);
        if (etCompany != null)
            etCompany.setText(company);

        // Load profile image if available
        if (!profileImage.isEmpty()) {
            String fixedUrl = RetrofitClient.getFixedUrl(profileImage);
            Log.d("ProfileActivity", "Loading profile image from: " + fixedUrl);
            Glide.with(this)
                    .load(fixedUrl)
                    .placeholder(R.drawable.ic_profile_placeholder)
                    .into(ivProfileImage);
        } else {
            Log.d("ProfileActivity", "No profile image URL found in SharedPreferences");
        }
    }

    private void checkPermissionAndPickImage() {
        String permission;
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
            permission = Manifest.permission.READ_MEDIA_IMAGES;
        } else {
            permission = Manifest.permission.READ_EXTERNAL_STORAGE;
        }

        if (ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[] { permission }, PERMISSION_REQUEST_CODE);
        } else {
            openImagePicker();
        }
    }

    private void openImagePicker() {
        Intent intent = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
        startActivityForResult(intent, PICK_IMAGE_REQUEST);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions,
            @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_REQUEST_CODE) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                openImagePicker();
            } else {
                Toast.makeText(this, "Permission denied", Toast.LENGTH_SHORT).show();
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_IMAGE_REQUEST && resultCode == RESULT_OK && data != null) {
            Uri imageUri = data.getData();
            if (imageUri != null) {
                uploadImage(imageUri);
            }
        }
    }

    private void uploadImage(Uri imageUri) {
        if (userId == null || userId.isEmpty()) {
            SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            userId = prefs.getString("userId", "");
        }

        if (userId.isEmpty()) {
            Toast.makeText(this, "User ID not found. Please log in again.", Toast.LENGTH_SHORT).show();
            return;
        }

        try {
            // Convert URI to File
            Bitmap bitmap = MediaStore.Images.Media.getBitmap(getContentResolver(), imageUri);
            File imageFile = new File(getCacheDir(), "profile_image.jpg");
            FileOutputStream fos = new FileOutputStream(imageFile);
            bitmap.compress(Bitmap.CompressFormat.JPEG, 80, fos);
            fos.close();

            // Create multipart body
            RequestBody requestFile = RequestBody.create(MediaType.parse("image/jpeg"), imageFile);
            MultipartBody.Part body = MultipartBody.Part.createFormData("image", imageFile.getName(), requestFile);

            // Get token
            SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            String token = "Bearer " + prefs.getString("token", "");

            Log.d("ProfileActivity", "Uploading image for userId: " + userId);

            // Upload image
            apiService.uploadProfileImage(token, userId, body).enqueue(new Callback<ProfileImageResponse>() {
                @Override
                public void onResponse(Call<ProfileImageResponse> call, Response<ProfileImageResponse> response) {
                    if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                        String imageUrl = response.body().getData().getProfileImage();

                        // Save to SharedPreferences
                        prefs.edit().putString("profileImage", imageUrl).apply();

                        // Update UI
                        Glide.with(ProfileActivity.this)
                                .load(RetrofitClient.getFixedUrl(imageUrl))
                                .placeholder(R.drawable.ic_profile_placeholder)
                                .into(ivProfileImage);

                        Toast.makeText(ProfileActivity.this, "Profile image updated!", Toast.LENGTH_SHORT).show();
                    } else {
                        String errorMsg = "Upload failed";
                        try {
                            if (response.errorBody() != null) {
                                String errorJson = response.errorBody().string();
                                com.google.gson.JsonObject json = new com.google.gson.JsonParser().parse(errorJson)
                                        .getAsJsonObject();
                                if (json.has("message")) {
                                    errorMsg = json.get("message").getAsString();
                                }
                            }
                        } catch (Exception e) {
                            Log.e("ProfileActivity", "Error parsing error body", e);
                        }
                        Log.e("ProfileActivity", "Response code: " + response.code() + ", Message: " + errorMsg);
                        Toast.makeText(ProfileActivity.this, errorMsg, Toast.LENGTH_SHORT).show();
                    }
                }

                @Override
                public void onFailure(Call<ProfileImageResponse> call, Throwable t) {
                    Log.e("ProfileActivity", "Upload error: " + t.getMessage(), t);
                    Toast.makeText(ProfileActivity.this, "Upload error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });

        } catch (IOException e) {
            e.printStackTrace();
            Log.e("ProfileActivity", "Error processing image", e);
            Toast.makeText(this, "Error processing image", Toast.LENGTH_SHORT).show();
        }
    }
}
