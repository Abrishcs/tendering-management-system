package com.example.tendermanagementapp;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.Payment;
import com.example.tendermanagementapp.model.PaymentRequest;
import com.example.tendermanagementapp.model.PaymentResponse;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.model.TelebirrRequest;
import com.example.tendermanagementapp.model.TelebirrResponse;
import com.example.tendermanagementapp.model.TelebirrVerifyResponse;
import com.example.tendermanagementapp.network.RetrofitClient;
import com.google.android.material.textfield.TextInputLayout;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class PaymentActivity extends AppCompatActivity {

    RecyclerView recyclerView;
    PaymentAdapter adapter;
    List<Payment> paymentList = new ArrayList<>();
    Button btnMakePayment;
    ProgressBar progressBar;
    TenderApiService apiService;
    String token;

    private List<com.example.tendermanagementapp.model.Tender> tenderList = new ArrayList<>();
    private List<String> tenderTitles = new ArrayList<>();
    private List<String> tenderIds = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_payment);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        recyclerView = findViewById(R.id.recyclerPayments);
        btnMakePayment = findViewById(R.id.btnMakePayment);
        progressBar = findViewById(R.id.progressBar);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new PaymentAdapter(this, paymentList);
        recyclerView.setAdapter(adapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        token = "Bearer " + prefs.getString("token", "");

        btnMakePayment.setOnClickListener(v -> showPaymentDialog(null, 0, null));

        loadPayments();
        fetchTenders();

        // Check for Intent extras
        if (getIntent().hasExtra("TENDER_ID")) {
            String tId = getIntent().getStringExtra("TENDER_ID");
            double amt = getIntent().getDoubleExtra("AMOUNT", 0);
            String purpose = getIntent().getStringExtra("PURPOSE");
            showPaymentDialog(tId, amt, purpose);
        }
    }

    private void fetchTenders() {
        apiService.getAllTenders().enqueue(new Callback<com.example.tendermanagementapp.model.TenderResponse>() {
            @Override
            public void onResponse(Call<com.example.tendermanagementapp.model.TenderResponse> call,
                    Response<com.example.tendermanagementapp.model.TenderResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    tenderList.clear();
                    tenderTitles.clear();
                    tenderIds.clear();

                    tenderTitles.add("Select tender");
                    tenderIds.add("");

                    for (com.example.tendermanagementapp.model.Tender t : response.body().getData()) {
                        tenderList.add(t);
                        tenderTitles.add(t.getTitle());
                        tenderIds.add(t.getId());
                    }
                }
            }

            @Override
            public void onFailure(Call<com.example.tendermanagementapp.model.TenderResponse> call, Throwable t) {
            }
        });
    }

    private void loadPayments() {
        progressBar.setVisibility(View.VISIBLE);
        apiService.getPayments(token).enqueue(new Callback<PaymentResponse>() {
            @Override
            public void onResponse(Call<PaymentResponse> call, Response<PaymentResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null) {
                    paymentList.clear();
                    paymentList.addAll(response.body().getData());
                    adapter.notifyDataSetChanged();
                }
            }

            @Override
            public void onFailure(Call<PaymentResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(PaymentActivity.this, "Failed to load payments", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void showPaymentDialog(String preTenderId, double preAmount, String prePurpose) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        LayoutInflater inflater = getLayoutInflater();
        View dialogView = inflater.inflate(R.layout.dialog_make_payment, null);
        builder.setView(dialogView);

        Spinner spPurpose = dialogView.findViewById(R.id.spinnerPurpose);
        EditText etAmount = dialogView.findViewById(R.id.etAmount);
        TextView tvFixedAmountMsg = dialogView.findViewById(R.id.tvFixedAmountMsg);
        Spinner spTender = dialogView.findViewById(R.id.spinnerTender);
        Spinner spMethod = dialogView.findViewById(R.id.spinnerMethod);
        TextInputLayout layoutPhone = dialogView.findViewById(R.id.layoutPhone);
        EditText etPhone = dialogView.findViewById(R.id.etPhoneNumber);
        TextInputLayout layoutPin = dialogView.findViewById(R.id.layoutPin);
        EditText etPin = dialogView.findViewById(R.id.etPin);
        EditText etDesc = dialogView.findViewById(R.id.etDescription);
        Button btnSubmit = dialogView.findViewById(R.id.btnSubmitPayment);

        // Populate Tender Spinner
        android.widget.ArrayAdapter<String> tenderAdapter = new android.widget.ArrayAdapter<>(this,
                android.R.layout.simple_spinner_item, tenderTitles);
        tenderAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spTender.setAdapter(tenderAdapter);

        // Handle Purpose Selection Logic
        spPurpose.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(android.widget.AdapterView<?> parent, View view, int position, long id) {
                String purpose = parent.getItemAtPosition(position).toString();
                if ("document_download_fee".equals(purpose)) {
                    etAmount.setText("50");
                    etAmount.setEnabled(false);
                    tvFixedAmountMsg.setVisibility(View.VISIBLE);
                    spMethod.setSelection(2); // Telebirr
                    spMethod.setEnabled(false);
                } else {
                    etAmount.setEnabled(true);
                    if (preAmount == 0)
                        etAmount.setText("");
                    tvFixedAmountMsg.setVisibility(View.GONE);
                    spMethod.setEnabled(true);
                }
            }

            @Override
            public void onNothingSelected(android.widget.AdapterView<?> parent) {
            }
        });

        spMethod.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(android.widget.AdapterView<?> parent, View view, int position, long id) {
                String method = parent.getItemAtPosition(position).toString();
                if (method.equalsIgnoreCase("telebirr")) {
                    layoutPhone.setVisibility(View.VISIBLE);
                    layoutPin.setVisibility(View.VISIBLE);
                } else {
                    layoutPhone.setVisibility(View.GONE);
                    layoutPin.setVisibility(View.GONE);
                }
            }

            @Override
            public void onNothingSelected(android.widget.AdapterView<?> parent) {
            }
        });

        if (preTenderId != null) {
            int index = tenderIds.indexOf(preTenderId);
            if (index >= 0) {
                spTender.setSelection(index);
                spTender.setEnabled(false);
            }
        }
        if (preAmount > 0) {
            etAmount.setText(String.valueOf(preAmount));
            etAmount.setEnabled(false);
        }
        if (prePurpose != null) {
            String[] purposes = getResources().getStringArray(R.array.payment_purposes);
            for (int i = 0; i < purposes.length; i++) {
                if (purposes[i].equals(prePurpose)) {
                    spPurpose.setSelection(i);
                    spPurpose.setEnabled(false);
                    break;
                }
            }
        }

        AlertDialog dialog = builder.create();
        dialog.getWindow().setBackgroundDrawableResource(android.R.color.transparent);

        btnSubmit.setOnClickListener(v -> {
            String purpose = spPurpose.getSelectedItem().toString();
            String amountStr = etAmount.getText().toString();
            String tenderId = "";
            if (spTender.getSelectedItemPosition() > 0) {
                tenderId = tenderIds.get(spTender.getSelectedItemPosition());
            } else if (preTenderId != null) {
                tenderId = preTenderId;
            }

            String method = spMethod.getSelectedItem().toString();
            String phone = etPhone.getText().toString();
            String pin = etPin.getText().toString();
            String desc = etDesc.getText().toString();

            if (amountStr.isEmpty() || tenderId.isEmpty()) {
                Toast.makeText(this, "Amount and Tender required", Toast.LENGTH_SHORT).show();
                return;
            }

            double amount = Double.parseDouble(amountStr);

            if (method.equalsIgnoreCase("telebirr")) {
                if (phone.isEmpty() || pin.isEmpty()) {
                    Toast.makeText(this, "Phone and PIN required for Telebirr", Toast.LENGTH_SHORT).show();
                    return;
                }
                initiateTelebirrPayment(purpose, amount, tenderId, phone, pin, desc, dialog);
            } else {
                submitManualPayment(purpose, amount, tenderId, method, desc, dialog);
            }
        });

        dialog.show();
    }

    private void initiateTelebirrPayment(String purpose, double amount, String tenderId, String phone, String pin,
            String desc,
            AlertDialog dialog) {

        // 1. First, call the Mock Telebirr API directly to create the "Bank Record"
        // This ensures it shows up in the Finance Portal immediately
        TelebirrRequest req = new TelebirrRequest(tenderId, phone, pin, amount, purpose);

        // Use a custom Retrofit call to the Mock API endpoint
        apiService.payWithMockTelebirr(token, req).enqueue(new Callback<TelebirrResponse>() {
            @Override
            public void onResponse(Call<TelebirrResponse> call, Response<TelebirrResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    // Success! The transaction is recorded in the "Bank"
                    dialog.dismiss();
                    Toast.makeText(PaymentActivity.this, "Payment Successful via Telebirr!", Toast.LENGTH_LONG).show();
                    loadPayments(); // Refresh the list
                } else {
                    // Fallback to the old initiation method if the direct pay fails
                    // (This handles the web-redirect flow if needed, but for Android demo, direct
                    // is better)
                    Toast.makeText(PaymentActivity.this, "Payment Failed: " + response.message(), Toast.LENGTH_SHORT)
                            .show();
                }
            }

            @Override
            public void onFailure(Call<TelebirrResponse> call, Throwable t) {
                Toast.makeText(PaymentActivity.this, "Network Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void pollForPaymentStatus(String txId) {
        new Handler().postDelayed(() -> checkStatus(txId), 5000);
    }

    private void checkStatus(String txId) {
        apiService.verifyTelebirr(token, txId).enqueue(new Callback<TelebirrVerifyResponse>() {
            @Override
            public void onResponse(Call<TelebirrVerifyResponse> call, Response<TelebirrVerifyResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    String status = response.body().getStatus();
                    if ("completed".equalsIgnoreCase(status) || "approved".equalsIgnoreCase(status)) {
                        Toast.makeText(PaymentActivity.this, "Payment Successful!", Toast.LENGTH_LONG).show();
                        loadPayments();
                    } else {
                        pollForPaymentStatus(txId);
                    }
                } else {
                    pollForPaymentStatus(txId);
                }
            }

            @Override
            public void onFailure(Call<TelebirrVerifyResponse> call, Throwable t) {
                pollForPaymentStatus(txId);
            }
        });
    }

    private void submitManualPayment(String purpose, double amount, String tenderId, String method, String desc,
            AlertDialog dialog) {
        PaymentRequest request = new PaymentRequest();
        request.setPurpose(purpose);
        request.setPaymentMethod(method);
        request.setAmount(amount);
        request.setTenderId(tenderId);
        request.setNotes(desc);

        apiService.submitPayment(token, request).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                if (response.isSuccessful()) {
                    Toast.makeText(PaymentActivity.this, "Payment Recorded", Toast.LENGTH_SHORT).show();
                    dialog.dismiss();
                    loadPayments();
                } else {
                    Toast.makeText(PaymentActivity.this, "Failed: " + response.code(), Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                Toast.makeText(PaymentActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
