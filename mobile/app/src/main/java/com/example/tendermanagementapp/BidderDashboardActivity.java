package com.example.tendermanagementapp;

import android.Manifest;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.os.Build;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.auth.LoginActivity;
import com.example.tendermanagementapp.model.Bid;
import com.example.tendermanagementapp.model.BidsResponse;
import com.example.tendermanagementapp.model.NotificationCountResponse;
import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.TenderResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.List;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class BidderDashboardActivity extends AppCompatActivity {

    CardView cardMyBids, cardBrowseTenders, cardPayments, cardEmployeeManagement, cardMyComplaints, cardGenerateReport;
    View btnLogout;
    TextView tvActiveCount, tvTotalBids, tvCompletedCount, tvMyBids, tvWelcome, tvUserRole;
    TenderApiService apiService;
    View layoutAdminActions;
    TextView btnSwitchLanguage;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Load saved language before setting content view
        loadLocale();
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_bidder_dashboard);

        // 1. Initialize Views
        cardMyBids = findViewById(R.id.cardViewMyBids);
        cardBrowseTenders = findViewById(R.id.cardBrowseTenders);
        cardPayments = findViewById(R.id.cardPayments);
        cardEmployeeManagement = findViewById(R.id.cardEmployeeManagement);
        cardMyComplaints = findViewById(R.id.cardMyComplaints);
        cardGenerateReport = findViewById(R.id.cardGenerateReport);
        btnLogout = findViewById(R.id.btnLogout);

        tvActiveCount = findViewById(R.id.tvActiveCount);
        tvTotalBids = findViewById(R.id.tvTotalBids); // Labeled AWARDED BIDS in XML
        tvCompletedCount = findViewById(R.id.tvCompletedCount);
        tvMyBids = findViewById(R.id.tvMyBids); // Labeled MY BIDS in XML
        tvWelcome = findViewById(R.id.tvWelcome);
        tvUserRole = findViewById(R.id.tvUserRole);
        layoutAdminActions = findViewById(R.id.layoutAdminActions);
        btnSwitchLanguage = findViewById(R.id.btnSwitchLanguage);

        // 2. Setup API Connection
        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        // 3. Setup Role UI & Load Data
        setupRoleUI();
        loadDashboardData();

        // 4. Start Notification Service
        requestNotificationPermission();
        startService(new Intent(this, NotificationService.class));

        // 5. Button Listeners
        btnLogout.setOnClickListener(v -> {
            getSharedPreferences("UserPrefs", MODE_PRIVATE).edit().clear().apply();
            Intent intent = new Intent(BidderDashboardActivity.this, LoginActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
            finish();
        });

        // Quick Action: View My Bids
        cardMyBids.setOnClickListener(v -> startActivity(new Intent(this, MyBidsActivity.class)));

        // Quick Action: Browse Tenders
        cardBrowseTenders.setOnClickListener(v -> {
            Intent intent = new Intent(BidderDashboardActivity.this, BrowseTendersActivity.class);
            startActivity(intent);
        });

        // Quick Action: Payments
        if (cardPayments != null) {
            cardPayments.setOnClickListener(
                    v -> startActivity(new Intent(BidderDashboardActivity.this, PaymentActivity.class)));
        }

        // Quick Action: Complaints (List + History)
        if (cardMyComplaints != null) {
            cardMyComplaints.setOnClickListener(
                    v -> startActivity(new Intent(BidderDashboardActivity.this, MyComplaintsActivity.class)));
        }

        // Quick Action: Feedback
        CardView cardFeedback = findViewById(R.id.cardFeedback);
        if (cardFeedback != null) {
            cardFeedback.setOnClickListener(
                    v -> startActivity(new Intent(BidderDashboardActivity.this, FeedbackActivity.class)));
        }

        // Admin Action: Employee Management
        if (cardEmployeeManagement != null) {
            cardEmployeeManagement.setOnClickListener(v -> {
                startActivity(new Intent(BidderDashboardActivity.this, EmployeeManagementActivity.class));
            });
        }

        // Generate Report
        if (cardGenerateReport != null) {
            cardGenerateReport.setOnClickListener(v -> generatePDFReport());
        }

        // Notification Bell
        FrameLayout btnNotifications = findViewById(R.id.btnNotifications);
        if (btnNotifications != null) {
            btnNotifications.setOnClickListener(v -> {
                Intent intent = new Intent(BidderDashboardActivity.this, NotificationsActivity.class);
                startActivity(intent);
            });
        }

        // Profile Button
        FrameLayout btnProfile = findViewById(R.id.btnProfile);
        if (btnProfile != null) {
            btnProfile.setOnClickListener(v -> {
                Intent intent = new Intent(BidderDashboardActivity.this, ProfileActivity.class);
                startActivity(intent);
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

        // Load notification count
        loadNotificationCount();

        // Load Header Profile Image
        ImageView ivHeaderProfile = findViewById(R.id.ivHeaderProfile);
        if (ivHeaderProfile != null) {
            SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            String profileImage = prefs.getString("profileImage", "");
            if (!profileImage.isEmpty()) {
                String fixedUrl = RetrofitClient.getFixedUrl(profileImage);
                Log.d("Dashboard", "Loading header profile image from: " + fixedUrl);
                com.bumptech.glide.Glide.with(this)
                        .load(fixedUrl)
                        .placeholder(R.drawable.ic_profile_placeholder)
                        .circleCrop()
                        .into(ivHeaderProfile);
            } else {
                Log.d("Dashboard", "No profile image URL found in SharedPreferences for header");
            }
        }
    }

    private void setupRoleUI() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String role = prefs.getString("role", "bidder");
        String name = prefs.getString("username", "User");

        tvWelcome.setText(getString(R.string.welcome_back, name));
        tvUserRole.setText(role.replace("_", " ").toUpperCase());

        if ("admin".equalsIgnoreCase(role)) {
            layoutAdminActions.setVisibility(View.VISIBLE);
        } else {
            layoutAdminActions.setVisibility(View.GONE);
        }
    }

    private void loadNotificationCount() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        if (!token.equals("Bearer ")) {
            apiService.getUnreadNotificationCount(token).enqueue(new Callback<NotificationCountResponse>() {
                @Override
                public void onResponse(Call<NotificationCountResponse> call,
                        Response<NotificationCountResponse> response) {
                    if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                        int count = response.body().getCount();
                        TextView badge = findViewById(R.id.tvNotificationBadge);
                        if (badge != null) {
                            if (count > 0) {
                                badge.setText(count > 99 ? "99+" : String.valueOf(count));
                                badge.setVisibility(View.VISIBLE);
                            } else {
                                badge.setVisibility(View.GONE);
                            }
                        }
                    }
                }

                @Override
                public void onFailure(Call<NotificationCountResponse> call, Throwable t) {
                    Log.e("Dashboard", "Failed to load notification count: " + t.getMessage());
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadNotificationCount();
        loadDashboardData();

        // Refresh Header Profile Image on resume
        ImageView ivHeaderProfile = findViewById(R.id.ivHeaderProfile);
        if (ivHeaderProfile != null) {
            SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            String profileImage = prefs.getString("profileImage", "");
            if (!profileImage.isEmpty()) {
                String fixedUrl = RetrofitClient.getFixedUrl(profileImage);
                Log.d("Dashboard", "Refreshing header profile image from: " + fixedUrl);
                com.bumptech.glide.Glide.with(this)
                        .load(fixedUrl)
                        .placeholder(R.drawable.ic_profile_placeholder)
                        .circleCrop()
                        .into(ivHeaderProfile);
            }
        }
    }

    private void loadDashboardData() {
        // A. GET ALL TENDERS (Active & Completed)
        apiService.getAllTenders().enqueue(new Callback<TenderResponse>() {
            @Override
            public void onResponse(Call<TenderResponse> call, Response<TenderResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    List<Tender> allTenders = response.body().getData();

                    int activeCount = 0;
                    int completedCount = 0;

                    for (Tender t : allTenders) {
                        String status = t.getStatus();
                        if ("open".equalsIgnoreCase(status) || "published".equalsIgnoreCase(status)) {
                            activeCount++;
                        } else if ("closed".equalsIgnoreCase(status)) {
                            completedCount++;
                        }
                    }
                    tvActiveCount.setText(String.valueOf(activeCount));
                    tvCompletedCount.setText(String.valueOf(completedCount));
                }
            }

            @Override
            public void onFailure(Call<TenderResponse> call, Throwable t) {
                Log.e("Dashboard", "Tenders Error: " + t.getMessage());
            }
        });

        // B. GET MY BIDS (Total Bids & Awarded Bids)
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        if (!token.equals("Bearer ")) {
            apiService.getUserBids(token).enqueue(new Callback<BidsResponse>() {
                @Override
                public void onResponse(Call<BidsResponse> call, Response<BidsResponse> response) {
                    if (response.isSuccessful() && response.body() != null) {
                        List<Bid> bids = response.body().getData();
                        int totalBids = bids.size();
                        int awardedCount = 0;

                        for (Bid b : bids) {
                            if ("awarded".equalsIgnoreCase(b.getAwardStatus())) {
                                awardedCount++;
                            }
                        }

                        tvMyBids.setText(String.valueOf(totalBids)); // MY BIDS label
                        tvTotalBids.setText(String.valueOf(awardedCount)); // AWARDED BIDS label
                    }
                }

                @Override
                public void onFailure(Call<BidsResponse> call, Throwable t) {
                    Log.e("Dashboard", "Bids Error: " + t.getMessage());
                }
            });
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this,
                    Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[] { Manifest.permission.POST_NOTIFICATIONS }, 101);
            }
        }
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
        Intent refresh = new Intent(this, BidderDashboardActivity.class);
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

    private void generatePDFReport() {
        android.graphics.pdf.PdfDocument document = new android.graphics.pdf.PdfDocument();
        android.graphics.pdf.PdfDocument.PageInfo pageInfo = new android.graphics.pdf.PdfDocument.PageInfo.Builder(595,
                842, 1).create();
        android.graphics.pdf.PdfDocument.Page page = document.startPage(pageInfo);

        android.graphics.Canvas canvas = page.getCanvas();
        android.graphics.Paint paint = new android.graphics.Paint();
        android.graphics.Paint titlePaint = new android.graphics.Paint();

        // Header
        titlePaint.setTextSize(24);
        titlePaint.setFakeBoldText(true);
        canvas.drawText("Wolaita Sodo University", 50, 50, titlePaint);

        paint.setTextSize(18);
        canvas.drawText("Tendering System - Activity Report", 50, 80, paint);

        // User Info
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String name = prefs.getString("username", "User");
        String role = prefs.getString("role", "bidder");

        paint.setTextSize(14);
        canvas.drawText("User: " + name, 50, 120, paint);
        canvas.drawText("Role: " + role.toUpperCase(), 50, 140, paint);
        canvas.drawText("Date: " + new java.util.Date().toString(), 50, 160, paint);

        // Stats
        canvas.drawText("--------------------------------------------------", 50, 190, paint);
        canvas.drawText("Dashboard Summary:", 50, 210, titlePaint);
        canvas.drawText("Active Tenders: " + tvActiveCount.getText().toString(), 50, 240, paint);
        canvas.drawText("Awarded Bids: " + tvTotalBids.getText().toString(), 50, 260, paint);
        canvas.drawText("Completed Tenders: " + tvCompletedCount.getText().toString(), 50, 280, paint);
        canvas.drawText("My Total Bids: " + tvMyBids.getText().toString(), 50, 300, paint);
        canvas.drawText("--------------------------------------------------", 50, 330, paint);

        // Footer
        paint.setTextSize(10);
        canvas.drawText("Generated by WSU Tendering App", 50, 800, paint);

        document.finishPage(page);

        // Save the document
        String fileName = "WSU_Report_" + System.currentTimeMillis() + ".pdf";
        java.io.File file = new java.io.File(getExternalFilesDir(null), fileName);

        try {
            document.writeTo(new java.io.FileOutputStream(file));
            Toast.makeText(this, getString(R.string.msg_report_generated, file.getAbsolutePath()), Toast.LENGTH_LONG)
                    .show();

            // Open the PDF
            android.net.Uri uri = androidx.core.content.FileProvider.getUriForFile(this, getPackageName() + ".provider",
                    file);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/pdf");
            intent.setFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(intent);

        } catch (java.io.IOException e) {
            Log.e("Dashboard", "Error writing PDF: " + e.getMessage());
            Toast.makeText(this, getString(R.string.msg_report_failed), Toast.LENGTH_SHORT).show();
        } finally {
            document.close();
        }
    }
}