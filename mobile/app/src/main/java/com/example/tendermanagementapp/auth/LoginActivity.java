package com.example.tendermanagementapp.auth;

import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.BidderDashboardActivity;
import com.example.tendermanagementapp.BrowseTendersActivity;
import com.example.tendermanagementapp.R;
import com.example.tendermanagementapp.RegisterActivity;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.LoginRequest;
import com.example.tendermanagementapp.model.LoginResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class LoginActivity extends AppCompatActivity {

    private EditText etEmail, etPassword;
    private Button btnLogin;
    private ImageButton btnServerSettings;
    private ProgressBar progressBar;
    private TenderApiService apiService;
    private TextView btnSwitchLanguage;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Load saved language before setting content view
        loadLocale();
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);

        etEmail = findViewById(R.id.etEmail);
        etPassword = findViewById(R.id.etPassword);
        btnLogin = findViewById(R.id.btnLogin);
        btnServerSettings = findViewById(R.id.btnServerSettings);
        progressBar = findViewById(R.id.progressBar);
        btnSwitchLanguage = findViewById(R.id.btnSwitchLanguage);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        btnLogin.setOnClickListener(v -> loginUser());

        btnServerSettings.setOnClickListener(v -> showServerSettingsDialog());

        TextView tvRegister = findViewById(R.id.tvRegister);
        if (tvRegister != null) {
            tvRegister.setOnClickListener(v -> {
                startActivity(new Intent(LoginActivity.this, RegisterActivity.class));
            });
        }

        TextView tvBrowseTenders = findViewById(R.id.tvBrowseTenders);
        if (tvBrowseTenders != null) {
            tvBrowseTenders.setOnClickListener(v -> {
                startActivity(new Intent(LoginActivity.this, BrowseTendersActivity.class));
            });
        }

        TextView tvForgotPassword = findViewById(R.id.tvForgotPassword);
        if (tvForgotPassword != null) {
            tvForgotPassword.setOnClickListener(v -> {
                startActivity(new Intent(LoginActivity.this, ForgotPasswordActivity.class));
            });
        }

        // AI Assistant Trigger
        View btnAIHeader = findViewById(R.id.btnAIHeader);
        if (btnAIHeader != null) {
            btnAIHeader.setOnClickListener(v -> {
                startActivity(
                        new Intent(LoginActivity.this, com.example.tendermanagementapp.AIAssistantActivity.class));
            });
        }

        // Language Switcher
        if (btnSwitchLanguage != null) {
            btnSwitchLanguage.setOnClickListener(v -> {
                SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
                String currentLang = prefs.getString("App_Lang", "en");
                String nextLang = currentLang.equals("en") ? "am" : "en";
                setLocale(nextLang);
            });
        }
    }

    private void showServerSettingsDialog() {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle("Server Settings");
        builder.setMessage("Enter Server URL or IP (e.g., https://api.example.com or 192.168.1.5)");

        final EditText input = new EditText(this);
        SharedPreferences prefs = getSharedPreferences("ServerPrefs", MODE_PRIVATE);
        input.setText(prefs.getString("server_ip", RetrofitClient.getBaseUrl()));
        builder.setView(input);

        builder.setPositiveButton("Save", (dialog, which) -> {
            String ip = input.getText().toString().trim();
            if (!ip.isEmpty()) {
                getSharedPreferences("ServerPrefs", MODE_PRIVATE).edit()
                        .putString("server_ip", ip)
                        .apply();
                Toast.makeText(this, "Server IP updated. Restarting API service...", Toast.LENGTH_SHORT).show();
                // Re-initialize API service with new IP
                apiService = RetrofitClient.getClient().create(TenderApiService.class);
            }
        });
        builder.setNegativeButton("Cancel", (dialog, which) -> dialog.cancel());

        builder.show();
    }

    private void loginUser() {
        String email = etEmail.getText().toString().trim();
        String password = etPassword.getText().toString().trim();

        if (email.isEmpty() || password.isEmpty()) {
            Toast.makeText(this, R.string.msg_enter_email_pass, Toast.LENGTH_SHORT).show();
            return;
        }

        progressBar.setVisibility(View.VISIBLE);
        btnLogin.setEnabled(false);

        LoginRequest loginRequest = new LoginRequest(email, password);
        apiService.login(loginRequest).enqueue(new Callback<LoginResponse>() {
            @Override
            public void onResponse(Call<LoginResponse> call, Response<LoginResponse> response) {
                progressBar.setVisibility(View.GONE);
                btnLogin.setEnabled(true);

                if (response.isSuccessful() && response.body() != null) {
                    LoginResponse loginResponse = response.body();
                    if (loginResponse.isSuccess() && loginResponse.getData() != null) {
                        String token = loginResponse.getData().getToken();
                        String role = loginResponse.getData().getUser() != null
                                ? loginResponse.getData().getUser().getRole()
                                : "bidder";

                        String fullName = "User";
                        String phone = "";
                        String company = "";
                        String profileImage = "";

                        if (loginResponse.getData().getUser() != null) {
                            if (loginResponse.getData().getUser().getProfile() != null) {
                                fullName = loginResponse.getData().getUser().getProfile().getFullName();
                                if (fullName == null || fullName.isEmpty()) {
                                    fullName = loginResponse.getData().getUser().getUsername();
                                }
                                phone = loginResponse.getData().getUser().getProfile().getPhone();
                                company = loginResponse.getData().getUser().getProfile().getCompany();
                                profileImage = loginResponse.getData().getUser().getProfile().getProfileImage();
                            } else {
                                fullName = loginResponse.getData().getUser().getUsername();
                            }
                        }

                        String userId = loginResponse.getData().getUser() != null
                                ? loginResponse.getData().getUser().getId()
                                : "";
                        String emailAddr = loginResponse.getData().getUser() != null
                                ? loginResponse.getData().getUser().getEmail()
                                : "";

                        getSharedPreferences("UserPrefs", MODE_PRIVATE).edit()
                                .putString("token", token)
                                .putString("refreshToken", loginResponse.getData().getRefreshToken())
                                .putString("role", role)
                                .putString("username", fullName) // For dashboard welcome
                                .putString("fullName", fullName) // For profile
                                .putString("userId", userId)
                                .putString("email", emailAddr)
                                .putString("phone", phone)
                                .putString("company", company)
                                .putString("profileImage", profileImage != null ? profileImage : "")
                                .apply();

                        Toast.makeText(LoginActivity.this, R.string.msg_login_success, Toast.LENGTH_SHORT).show();

                        // Start notification polling service
                        startService(new Intent(LoginActivity.this,
                                com.example.tendermanagementapp.NotificationService.class));

                        startActivity(new Intent(LoginActivity.this, BidderDashboardActivity.class));
                        finish();
                    }
                } else {
                    try {
                        int errorCode = response.code();

                        if (errorCode == 403) {
                            Toast.makeText(LoginActivity.this, R.string.msg_login_pending,
                                    Toast.LENGTH_LONG).show();
                        } else if (errorCode == 401) {
                            Toast.makeText(LoginActivity.this, R.string.msg_login_wrong_pass, Toast.LENGTH_LONG)
                                    .show();
                        } else {
                            Toast.makeText(LoginActivity.this, getString(R.string.msg_login_server_err, errorCode),
                                    Toast.LENGTH_LONG).show();
                        }
                    } catch (Exception e) {
                        Toast.makeText(LoginActivity.this, R.string.msg_login_parse_err, Toast.LENGTH_SHORT).show();
                    }
                }
            }

            @Override
            public void onFailure(Call<LoginResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                btnLogin.setEnabled(true);
                Toast.makeText(LoginActivity.this, getString(R.string.msg_conn_failed, t.getMessage()),
                        Toast.LENGTH_LONG).show();
            }
        });
    }

    private void setLocale(String lang) {
        Locale myLocale = new Locale(lang);
        Resources res = getResources();
        DisplayMetrics dm = res.getDisplayMetrics();
        Configuration conf = res.getConfiguration();
        conf.locale = myLocale;
        res.updateConfiguration(conf, dm);

        // Save language preference
        SharedPreferences.Editor editor = getSharedPreferences("UserPrefs", MODE_PRIVATE).edit();
        editor.putString("App_Lang", lang);
        editor.apply();

        // Restart activity to apply changes
        Intent refresh = new Intent(this, LoginActivity.class);
        startActivity(refresh);
        finish();
    }

    private void loadLocale() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String language = prefs.getString("App_Lang", "en");
        if (!language.equals("en")) {
            Locale myLocale = new Locale(language);
            Resources res = getResources();
            DisplayMetrics dm = res.getDisplayMetrics();
            Configuration conf = res.getConfiguration();
            conf.locale = myLocale;
            res.updateConfiguration(conf, dm);
        }
    }
}
