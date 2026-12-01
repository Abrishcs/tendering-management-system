package com.example.tendermanagementapp;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.DocumentAccessResponse;
import com.example.tendermanagementapp.model.DocumentListResponse;
import com.example.tendermanagementapp.model.TenderDocument;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class DocumentListActivity extends AppCompatActivity {

    RecyclerView recyclerView;
    DocumentAdapter adapter;
    List<TenderDocument> documentList = new ArrayList<>();
    String tenderId;
    TenderApiService apiService;
    CardView layoutPaymentRequired;
    TextView tvPaymentMessage;
    Button btnPayNow;
    boolean hasAccess = false;
    double paymentAmount = 50.0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_document_list);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        tenderId = getIntent().getStringExtra("TENDER_ID");
        if (tenderId == null) {
            Toast.makeText(this, "Error: No Tender ID", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        recyclerView = findViewById(R.id.recyclerDocuments);
        layoutPaymentRequired = findViewById(R.id.layoutPaymentRequired);
        tvPaymentMessage = findViewById(R.id.tvPaymentMessage);
        btnPayNow = findViewById(R.id.btnPayNow);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new DocumentAdapter(this, documentList);
        recyclerView.setAdapter(adapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        btnPayNow.setOnClickListener(v -> {
            Intent intent = new Intent(DocumentListActivity.this, PaymentActivity.class);
            intent.putExtra("TENDER_ID", tenderId);
            intent.putExtra("AMOUNT", paymentAmount);
            intent.putExtra("PURPOSE", "document_download_fee");
            startActivity(intent);
        });

        checkAccessAndFetch();
    }

    @Override
    protected void onResume() {
        super.onResume();
        checkAccessAndFetch();
    }

    private void checkAccessAndFetch() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        apiService.verifyDocumentAccess(token, tenderId).enqueue(new Callback<DocumentAccessResponse>() {
            @Override
            public void onResponse(Call<DocumentAccessResponse> call, Response<DocumentAccessResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    DocumentAccessResponse access = response.body();
                    hasAccess = access.isHasAccess();

                    if (!hasAccess && access.isRequiresPayment()) {
                        layoutPaymentRequired.setVisibility(View.VISIBLE);
                        if (access.getPendingPayment() != null) {
                            tvPaymentMessage.setText(
                                    "⏳ Payment Pending Approval. Please wait for the finance officer to verify your transaction.");
                            btnPayNow.setVisibility(View.GONE);
                        } else {
                            tvPaymentMessage.setText("💰 A payment of ETB " + String.format("%.0f", access.getAmount())
                                    + " is required to unlock and download these documents.");
                            paymentAmount = access.getAmount();
                            btnPayNow.setVisibility(View.VISIBLE);
                        }
                    } else {
                        layoutPaymentRequired.setVisibility(View.GONE);
                    }

                    fetchDocuments(token);
                } else {
                    fetchDocuments(token);
                }
            }

            @Override
            public void onFailure(Call<DocumentAccessResponse> call, Throwable t) {
                fetchDocuments(token);
            }
        });
    }

    private void fetchDocuments(String token) {
        apiService.getTenderDocuments(token, tenderId).enqueue(new Callback<DocumentListResponse>() {
            @Override
            public void onResponse(Call<DocumentListResponse> call, Response<DocumentListResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    documentList.clear();
                    documentList.addAll(response.body().getData());
                    adapter.notifyDataSetChanged();
                } else {
                    Toast.makeText(DocumentListActivity.this, "Failed to load documents", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<DocumentListResponse> call, Throwable t) {
                Toast.makeText(DocumentListActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    public void downloadDocument(TenderDocument doc) {
        if (!hasAccess && doc.isLocked()) {
            Toast.makeText(this, "🔒 Payment Required to download this document", Toast.LENGTH_SHORT).show();
            return;
        }

        String url = RetrofitClient.getFixedUrl(doc.getUrl());
        if (url != null && !url.isEmpty()) {

            Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            startActivity(browserIntent);
        } else {
            Toast.makeText(this, "Invalid document URL", Toast.LENGTH_SHORT).show();
        }
    }
}
