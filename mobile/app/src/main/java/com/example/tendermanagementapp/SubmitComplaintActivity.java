package com.example.tendermanagementapp;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.ComplaintRequest;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.TenderResponse;

import java.util.ArrayList;
import java.util.List;

public class SubmitComplaintActivity extends AppCompatActivity {

    Spinner spinnerCategory, spinnerTender;
    EditText etSubject, etDescription;
    Button btnSubmit;
    TenderApiService apiService;
    List<Tender> tenderList = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_submit_complaint);

        if (getSupportActionBar() != null)
            getSupportActionBar().setTitle("Submit Complaint");

        spinnerCategory = findViewById(R.id.spinnerCategory);
        spinnerTender = findViewById(R.id.spinnerTender);
        etSubject = findViewById(R.id.etSubject);
        etDescription = findViewById(R.id.etDescription);
        btnSubmit = findViewById(R.id.btnSubmitComplaint);

        // Setup Category Spinner
        String[] categories = { "General Complaint", "Tender Process", "Evaluation Process", "Payment Issues",
                "Technical Issues" };
        String[] categoryValues = { "general", "tender_process", "evaluation", "payment", "technical" };

        ArrayAdapter<String> catAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item,
                categories);
        spinnerCategory.setAdapter(catAdapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        loadTenders();

        btnSubmit.setOnClickListener(v -> submitComplaint(categoryValues));
    }

    private void loadTenders() {
        apiService.getAllTenders().enqueue(new Callback<TenderResponse>() {
            @Override
            public void onResponse(Call<TenderResponse> call, Response<TenderResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    tenderList = response.body().getData();
                    setupTenderSpinner();
                }
            }

            @Override
            public void onFailure(Call<TenderResponse> call, Throwable t) {
                Toast.makeText(SubmitComplaintActivity.this, "Failed to load tenders", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void setupTenderSpinner() {
        List<String> tenderTitles = new ArrayList<>();
        tenderTitles.add("-- Select Tender --");
        tenderTitles.add("General / Non-Specific");
        for (Tender t : tenderList) {
            tenderTitles.add(t.getTitle() + " (" + t.getCategory() + ")");
        }

        ArrayAdapter<String> tenderAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item,
                tenderTitles);
        spinnerTender.setAdapter(tenderAdapter);
    }

    private void submitComplaint(String[] categoryValues) {
        String subject = etSubject.getText().toString().trim();
        String description = etDescription.getText().toString().trim();

        int tenderIndex = spinnerTender.getSelectedItemPosition();
        if (tenderIndex == 0) {
            Toast.makeText(this, "Please select a tender", Toast.LENGTH_SHORT).show();
            return;
        }

        String tenderId;
        if (tenderIndex == 1) {
            tenderId = "general";
        } else {
            tenderId = tenderList.get(tenderIndex - 2).getId();
        }

        int categoryIndex = spinnerCategory.getSelectedItemPosition();
        String category = categoryValues[categoryIndex];

        if (subject.isEmpty() || description.isEmpty()) {
            Toast.makeText(this, "Subject and Description are required", Toast.LENGTH_SHORT).show();
            return;
        }

        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");
        String bidderId = prefs.getString("userId", "");
        String bidderEmail = prefs.getString("email", "");
        String bidderName = prefs.getString("username", "");

        if (bidderId.isEmpty() || bidderEmail.isEmpty()) {
            Toast.makeText(this, "User session error. Please log out and log in again.", Toast.LENGTH_LONG).show();
            return;
        }

        ComplaintRequest request = new ComplaintRequest(subject, description, tenderId, category);
        request.setBidderId(bidderId);
        request.setBidderEmail(bidderEmail);
        request.setBidderName(bidderName);

        apiService.submitComplaint(token, request).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    Toast.makeText(SubmitComplaintActivity.this, "Complaint Submitted Successfully!", Toast.LENGTH_LONG)
                            .show();
                    finish();
                } else {
                    String msg = "Submission failed";
                    try {
                        String errorStr = "";
                        if (response.body() != null) {
                            msg = response.body().getMessage();
                        } else if (response.errorBody() != null) {
                            errorStr = response.errorBody().string();
                            // Try to parse as JSON to get the "message" or "error" field
                            try {
                                org.json.JSONObject errorObj = new org.json.JSONObject(errorStr);
                                if (errorObj.has("message")) {
                                    msg = errorObj.getString("message");
                                } else if (errorObj.has("error")) {
                                    msg = errorObj.getString("error");
                                } else {
                                    msg = errorStr;
                                }
                            } catch (Exception e) {
                                msg = errorStr;
                            }
                        }
                    } catch (Exception e) {
                        msg = "Error code: " + response.code();
                    }
                    Toast.makeText(SubmitComplaintActivity.this, msg, Toast.LENGTH_LONG).show();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                Toast.makeText(SubmitComplaintActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
