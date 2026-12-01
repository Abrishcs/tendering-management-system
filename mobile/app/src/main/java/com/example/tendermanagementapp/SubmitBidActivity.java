package com.example.tendermanagementapp;

import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.BidRequest;
import com.example.tendermanagementapp.model.BidResponse;
import com.example.tendermanagementapp.model.UploadResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class SubmitBidActivity extends AppCompatActivity {

    private String tenderId, tenderTitle;
    private EditText etBidAmount, etDeliveryTime, etWarranty;
    private Spinner spinnerPaymentTerms;
    private Button btnSubmit;
    private ProgressBar progressBar;
    private TenderApiService apiService;

    // Document Uris
    private Uri technicalUri, financialUri, taxUri;
    private String technicalUrl, financialUrl, taxUrl;

    private static final int PICK_TECHNICAL = 1;
    private static final int PICK_FINANCIAL = 2;
    private static final int PICK_TAX = 4;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_submit_bid);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        tenderId = getIntent().getStringExtra("TENDER_ID");
        tenderTitle = getIntent().getStringExtra("TENDER_TITLE");

        if (tenderId == null) {
            Toast.makeText(this, "Error: Tender ID missing", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        // Initialize Views
        TextView tvTitle = findViewById(R.id.tvTenderTitle);
        tvTitle.setText(tenderTitle != null ? tenderTitle : "Submit Bid");

        etBidAmount = findViewById(R.id.etBidAmount);
        etDeliveryTime = findViewById(R.id.etDeliveryTime);
        etWarranty = findViewById(R.id.etWarranty);
        spinnerPaymentTerms = findViewById(R.id.spinnerPaymentTerms);
        btnSubmit = findViewById(R.id.btnSubmitBid);
        progressBar = findViewById(R.id.progressBar);

        // Setup Spinner
        String[] terms = { "Select Payment Terms", "30% Advance, 70% on Delivery", "40% Advance, 60% on Delivery",
                "50% Advance, 50% on Delivery", "100% After Delivery", "Other" };
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, terms);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerPaymentTerms.setAdapter(adapter);

        // Setup Document Uploads
        setupDocumentUpload(findViewById(R.id.layoutTechnical), "Technical Proposal", PICK_TECHNICAL);
        setupDocumentUpload(findViewById(R.id.layoutFinancial), "Financial Proposal", PICK_FINANCIAL);
        setupDocumentUpload(findViewById(R.id.layoutTax), "Tax Clearance", PICK_TAX);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        btnSubmit.setOnClickListener(v -> startSubmissionProcess());

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
    }

    private void setupDocumentUpload(View layout, String title, int requestCode) {
        TextView tvTitle = layout.findViewById(R.id.tvDocTitle);
        Button btnUpload = layout.findViewById(R.id.btnUpload);
        tvTitle.setText(title);

        btnUpload.setOnClickListener(v -> {
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.setType("application/pdf");
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(Intent.createChooser(intent, "Select " + title), requestCode);
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            String fileName = getFileName(uri);

            if (requestCode == PICK_TECHNICAL) {
                technicalUri = uri;
                updateDocStatus(findViewById(R.id.layoutTechnical), fileName);
            } else if (requestCode == PICK_FINANCIAL) {
                financialUri = uri;
                updateDocStatus(findViewById(R.id.layoutFinancial), fileName);
            } else if (requestCode == PICK_TAX) {
                taxUri = uri;
                updateDocStatus(findViewById(R.id.layoutTax), fileName);
            }
        }
    }

    private void updateDocStatus(View layout, String fileName) {
        TextView tvFileName = layout.findViewById(R.id.tvFileName);
        tvFileName.setText(fileName);
        tvFileName.setTextColor(getResources().getColor(R.color.success_green_dark));
        TextView tvIcon = layout.findViewById(R.id.tvIcon);
        tvIcon.setText("✅");
    }

    private String getFileName(Uri uri) {
        String result = null;
        if (uri.getScheme().equals("content")) {
            Cursor cursor = getContentResolver().query(uri, null, null, null, null);
            try {
                if (cursor != null && cursor.moveToFirst()) {
                    int index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (index != -1)
                        result = cursor.getString(index);
                }
            } finally {
                if (cursor != null)
                    cursor.close();
            }
        }
        if (result == null) {
            result = uri.getPath();
            int cut = result.lastIndexOf('/');
            if (cut != -1)
                result = result.substring(cut + 1);
        }
        return result;
    }

    private void startSubmissionProcess() {
        if (!validateForm())
            return;

        progressBar.setVisibility(View.VISIBLE);
        btnSubmit.setEnabled(false);

        // Start sequential uploads
        uploadFile(technicalUri, "technical_proposal", url -> {
            technicalUrl = url;
            uploadFile(financialUri, "financial_proposal", url2 -> {
                financialUrl = url2;
                uploadFile(taxUri, "tax_clearance", url4 -> {
                    taxUrl = url4;
                    submitFinalBid();
                });
            });
        });
    }

    private boolean validateForm() {
        if (etBidAmount.getText().toString().isEmpty())
            return error("Amount required");
        if (etDeliveryTime.getText().toString().isEmpty())
            return error("Delivery time required");
        if (etWarranty.getText().toString().isEmpty())
            return error("Warranty required");
        if (spinnerPaymentTerms.getSelectedItemPosition() == 0)
            return error("Select payment terms");
        if (technicalUri == null)
            return error("Technical proposal required");
        if (financialUri == null)
            return error("Financial proposal required");
        if (taxUri == null)
            return error("Tax clearance required");
        return true;
    }

    private boolean error(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
        return false;
    }

    private void uploadFile(Uri uri, String type, FileUploadCallback callback) {
        try {
            File file = uriToFile(uri);
            RequestBody requestFile = RequestBody.create(MediaType.parse(getContentResolver().getType(uri)), file);
            MultipartBody.Part body = MultipartBody.Part.createFormData("file", file.getName(), requestFile);

            SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
            String token = "Bearer " + prefs.getString("token", "");
            String bidderId = prefs.getString("userId", "");

            if (bidderId.isEmpty()) {
                fail("User ID not found. Please log in again.");
                return;
            }

            RequestBody bidderIdPart = RequestBody.create(MultipartBody.FORM, bidderId);
            RequestBody uploadedByPart = RequestBody.create(MultipartBody.FORM, "Mobile App");

            apiService.uploadDocument(token, body, bidderIdPart, uploadedByPart)
                    .enqueue(new Callback<UploadResponse>() {
                        @Override
                        public void onResponse(Call<UploadResponse> call, Response<UploadResponse> response) {
                            if (response.isSuccessful() && response.body() != null) {
                                String url = response.body().getFileUrl();
                                callback.onUploadSuccess(url);
                            } else {
                                fail("Upload failed: " + response.code());
                            }
                        }

                        @Override
                        public void onFailure(Call<UploadResponse> call, Throwable t) {
                            fail("Upload error: " + t.getMessage());
                        }
                    });
        } catch (Exception e) {
            fail("File error: " + e.getMessage());
        }
    }

    private File uriToFile(Uri uri) throws Exception {
        InputStream inputStream = getContentResolver().openInputStream(uri);
        File tempFile = new File(getCacheDir(), getFileName(uri));
        FileOutputStream outputStream = new FileOutputStream(tempFile);
        byte[] buffer = new byte[1024];
        int read;
        while ((read = inputStream.read(buffer)) != -1) {
            outputStream.write(buffer, 0, read);
        }
        outputStream.flush();
        outputStream.close();
        inputStream.close();
        return tempFile;
    }

    private void submitFinalBid() {
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        BidRequest request = new BidRequest(tenderId, Double.parseDouble(etBidAmount.getText().toString()),
                technicalUrl);
        request.setDeliveryTime(etDeliveryTime.getText().toString() + " days");
        request.setWarranty(etWarranty.getText().toString() + " months");
        request.setPaymentTerms(spinnerPaymentTerms.getSelectedItem().toString());

        List<BidRequest.BidDocument> docs = new ArrayList<>();
        docs.add(new BidRequest.BidDocument("Technical Proposal", technicalUrl, "technical_proposal"));
        docs.add(new BidRequest.BidDocument("Financial Proposal", financialUrl, "financial_proposal"));
        docs.add(new BidRequest.BidDocument("Tax Clearance", taxUrl, "tax_clearance"));
        request.setDocuments(docs);

        apiService.submitBid(token, request).enqueue(new Callback<BidResponse>() {
            @Override
            public void onResponse(Call<BidResponse> call, Response<BidResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful()) {
                    Toast.makeText(SubmitBidActivity.this, "🎉 Bid Submitted Successfully!", Toast.LENGTH_LONG).show();
                    finish();
                } else {
                    String errorMsg = "Bid submission failed: " + response.code();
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
                        // Ignore parsing errors
                    }
                    fail(errorMsg);
                }
            }

            @Override
            public void onFailure(Call<BidResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                fail("Connection error: " + t.getMessage());
            }
        });
    }

    private void fail(String msg) {
        progressBar.setVisibility(View.GONE);
        btnSubmit.setEnabled(true);
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
    }

    interface FileUploadCallback {
        void onUploadSuccess(String url);
    }
}