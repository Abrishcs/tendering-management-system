package com.example.tendermanagementapp.auth;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.R;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.HashMap;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class ForgotPasswordActivity extends AppCompatActivity {

    private LinearLayout layoutEmail, layoutOtp, layoutReset;
    private EditText etEmail, etOtp, etNewPassword, etConfirmPassword;
    private Button btnSendOtp, btnVerifyOtp, btnResetPassword;
    private ProgressBar progressBar;
    private TextView tvSubtitle, tvTitle;

    private TenderApiService api;
    private String email;
    private String otp;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_forgot_password);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        api = RetrofitClient.getClient().create(TenderApiService.class);

        initViews();
        setupListeners();
    }

    private void initViews() {
        layoutEmail = findViewById(R.id.layoutEmail);
        layoutOtp = findViewById(R.id.layoutOtp);
        layoutReset = findViewById(R.id.layoutReset);

        etEmail = findViewById(R.id.etEmail);
        etOtp = findViewById(R.id.etOtp);
        etNewPassword = findViewById(R.id.etNewPassword);
        etConfirmPassword = findViewById(R.id.etConfirmPassword);

        btnSendOtp = findViewById(R.id.btnSendOtp);
        btnVerifyOtp = findViewById(R.id.btnVerifyOtp);
        btnResetPassword = findViewById(R.id.btnResetPassword);

        progressBar = findViewById(R.id.progressBar);
        tvSubtitle = findViewById(R.id.tvSubtitle);
        tvTitle = findViewById(R.id.tvTitle);
    }

    private void setupListeners() {
        btnSendOtp.setOnClickListener(v -> sendOtp());
        btnVerifyOtp.setOnClickListener(v -> verifyOtp());
        btnResetPassword.setOnClickListener(v -> resetPassword());
    }

    private void sendOtp() {
        email = etEmail.getText().toString().trim();
        if (TextUtils.isEmpty(email)) {
            etEmail.setError("Email is required");
            return;
        }

        showLoading(true);
        Map<String, String> body = new HashMap<>();
        body.put("email", email);

        api.forgotPassword(body).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                showLoading(false);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    Toast.makeText(ForgotPasswordActivity.this, "OTP sent to your email", Toast.LENGTH_SHORT).show();
                    showOtpStep();
                } else {
                    showError(response);
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                showLoading(false);
                Toast.makeText(ForgotPasswordActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void verifyOtp() {
        otp = etOtp.getText().toString().trim();
        if (TextUtils.isEmpty(otp)) {
            etOtp.setError("OTP is required");
            return;
        }

        showLoading(true);
        Map<String, String> body = new HashMap<>();
        body.put("email", email);
        body.put("otp", otp);

        api.verifyOtp(body).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                showLoading(false);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    Toast.makeText(ForgotPasswordActivity.this, "OTP Verified", Toast.LENGTH_SHORT).show();
                    showResetStep();
                } else {
                    showError(response);
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                showLoading(false);
                Toast.makeText(ForgotPasswordActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void resetPassword() {
        String newPass = etNewPassword.getText().toString();
        String confirmPass = etConfirmPassword.getText().toString();

        if (TextUtils.isEmpty(newPass)) {
            etNewPassword.setError("Password is required");
            return;
        }
        if (!newPass.equals(confirmPass)) {
            etConfirmPassword.setError("Passwords do not match");
            return;
        }

        showLoading(true);
        Map<String, String> body = new HashMap<>();
        body.put("email", email);
        body.put("otp", otp);
        body.put("newPassword", newPass);

        api.resetPassword(body).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                showLoading(false);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    Toast.makeText(ForgotPasswordActivity.this, "Password reset successfully", Toast.LENGTH_LONG)
                            .show();
                    finish(); // Go back to login
                } else {
                    showError(response);
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                showLoading(false);
                Toast.makeText(ForgotPasswordActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void showOtpStep() {
        layoutEmail.setVisibility(View.GONE);
        layoutOtp.setVisibility(View.VISIBLE);
        tvTitle.setText("Enter OTP");
        tvSubtitle.setText("We sent a code to " + email);
    }

    private void showResetStep() {
        layoutOtp.setVisibility(View.GONE);
        layoutReset.setVisibility(View.VISIBLE);
        tvTitle.setText("Reset Password");
        tvSubtitle.setText("Create a new strong password");
    }

    private void showLoading(boolean isLoading) {
        progressBar.setVisibility(isLoading ? View.VISIBLE : View.GONE);
        btnSendOtp.setEnabled(!isLoading);
        btnVerifyOtp.setEnabled(!isLoading);
        btnResetPassword.setEnabled(!isLoading);
    }

    private void showError(Response<?> response) {
        try {
            String errorBody = response.errorBody().string();
            Toast.makeText(this, "Failed: " + response.message(), Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "An error occurred", Toast.LENGTH_SHORT).show();
        }
    }
}
