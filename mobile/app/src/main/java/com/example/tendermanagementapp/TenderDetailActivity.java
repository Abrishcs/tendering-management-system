package com.example.tendermanagementapp;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.DocumentListResponse;
import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.SingleTenderResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class TenderDetailActivity extends AppCompatActivity {

    TextView tvTitle, tvDescription, tvClosingDate, tvBack, tvBudget, tvStatusBadge;
    Button btnDownloadDocs, btnApply;
    String tenderId;
    TenderApiService apiService;
    String token;
    boolean hasAccess = false;
    boolean requiresPayment = true;
    boolean isClosed = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_tender_detail);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        // 1. Initialize Views
        tvTitle = findViewById(R.id.tvTitle);
        tvDescription = findViewById(R.id.tvDescription);
        tvClosingDate = findViewById(R.id.tvClosingDate);
        tvBudget = findViewById(R.id.tvBudget);
        tvStatusBadge = findViewById(R.id.tvStatusBadge);
        tvBack = findViewById(R.id.tvBack);
        btnDownloadDocs = findViewById(R.id.btnDownloadDocs);
        btnApply = findViewById(R.id.btnApply);

        // 2. Get ID from Intent
        tenderId = getIntent().getStringExtra("TENDER_ID");

        // 3. Setup API
        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        token = "Bearer " + prefs.getString("token", "");

        // 4. Listeners
        tvBack.setOnClickListener(v -> finish());

        btnDownloadDocs.setOnClickListener(v -> {
            SharedPreferences currentPrefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            if (!currentPrefs.contains("token")) {
                Toast.makeText(this, "Please login first to view documents", Toast.LENGTH_LONG).show();
                startActivity(new Intent(this, com.example.tendermanagementapp.auth.LoginActivity.class));
                return;
            }
            Intent intent = new Intent(this, DocumentListActivity.class);
            intent.putExtra("TENDER_ID", tenderId);
            startActivity(intent);
        });

        btnApply.setOnClickListener(v -> {
            SharedPreferences currentPrefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            if (!currentPrefs.contains("token")) {
                Toast.makeText(this, "Please login first to apply", Toast.LENGTH_LONG).show();
                startActivity(new Intent(this, com.example.tendermanagementapp.auth.LoginActivity.class));
                return;
            }
            if (hasAccess || !requiresPayment) {
                Intent intent = new Intent(this, SubmitBidActivity.class);
                intent.putExtra("TENDER_ID", tenderId);
                intent.putExtra("TENDER_TITLE", tvTitle.getText().toString());
                startActivity(intent);
            } else {
                Toast.makeText(this, "Please pay the tender fee first", Toast.LENGTH_LONG).show();
                Intent intent = new Intent(this, PaymentActivity.class);
                intent.putExtra("TENDER_ID", tenderId);
                intent.putExtra("AMOUNT", 50.0);
                intent.putExtra("PURPOSE", "document_download_fee");
                startActivity(intent);
            }
        });

        // 5. Load Data
        if (tenderId != null) {
            fetchTenderDetails(tenderId);
        } else {
            tvTitle.setText("Error: No ID Provided");
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (tenderId != null) {
            fetchTenderDetails(tenderId);
        }
    }

    private void fetchTenderDetails(String id) {
        apiService.getTenderById(id).enqueue(new Callback<SingleTenderResponse>() {
            @Override
            public void onResponse(Call<SingleTenderResponse> call, Response<SingleTenderResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().getData() != null) {
                    Tender t = response.body().getData();
                    tvTitle.setText(t.getTitle());

                    if (t.getDescription() != null)
                        tvDescription.setText(t.getDescription());
                    else
                        tvDescription.setText("No description available.");

                    if (t.getClosingDate() != null) {
                        try {
                            SimpleDateFormat inputFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
                                    Locale.US);
                            SimpleDateFormat outputFormat = new SimpleDateFormat("MMMM dd, yyyy", Locale.US);
                            Date date = inputFormat.parse(t.getClosingDate());
                            tvClosingDate.setText(outputFormat.format(date));
                        } catch (Exception e) {
                            tvClosingDate.setText(t.getClosingDate());
                        }
                    }

                    tvBudget.setText("ETB " + String.format("%,.0f", t.getBudget()));

                    String status = t.getStatus();
                    tvStatusBadge.setText(status != null ? status.toUpperCase() : "UNKNOWN");

                    if (status != null && "open".equalsIgnoreCase(status.trim())) {
                        isClosed = false;
                        tvStatusBadge.setBackgroundResource(R.drawable.bg_green_gradient);
                        btnApply.setEnabled(true);
                        btnApply.setAlpha(1.0f);
                        btnApply.setText("Apply for Tender");

                        btnDownloadDocs.setEnabled(true);
                        btnDownloadDocs.setAlpha(1.0f);

                        // ONLY check document access if tender is OPEN
                        checkDocumentAccess(tenderId);
                    } else {
                        isClosed = true;
                        tvStatusBadge.setBackgroundResource(R.drawable.bg_slate_gradient);
                        btnApply.setEnabled(false);
                        btnApply.setAlpha(0.5f);
                        btnApply.setText("Tender Closed");

                        btnDownloadDocs.setEnabled(false);
                        btnDownloadDocs.setAlpha(0.5f);
                        btnDownloadDocs.setText("Documents Locked");

                    }
                } else {
                    Toast.makeText(TenderDetailActivity.this, "Error: Could not parse tender details",
                            Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SingleTenderResponse> call, Throwable t) {
                Toast.makeText(TenderDetailActivity.this, "Failed to load details: " + t.getMessage(),
                        Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void checkDocumentAccess(String id) {
        if (isClosed)
            return;
        apiService.getTenderDocuments(token, id).enqueue(new Callback<DocumentListResponse>() {
            @Override
            public void onResponse(Call<DocumentListResponse> call, Response<DocumentListResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    DocumentListResponse.Meta meta = response.body().getMeta();
                    if (meta != null) {
                        requiresPayment = meta.isRequiresPayment();
                        hasAccess = meta.isHasPaid();

                        if (hasAccess || !requiresPayment) {
                            btnDownloadDocs.setText("📄 View Documents");
                        } else {
                            btnDownloadDocs.setText("💰 Pay to View Docs (50 ETB)");
                        }
                    }
                }
            }

            @Override
            public void onFailure(Call<DocumentListResponse> call, Throwable t) {
                // Ignore
            }
        });
    }
}