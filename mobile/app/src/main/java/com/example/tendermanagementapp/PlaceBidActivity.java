package com.example.tendermanagementapp;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

// Import LoginActivity
import com.example.tendermanagementapp.auth.LoginActivity;

public class PlaceBidActivity extends AppCompatActivity {

    // Declare all views
    private EditText etBidAmount, etDeliveryTime, etWarranty;
    private Spinner spPaymentTerms;
    private Button btnSubmitFinal, btnLogout;
    private TextView tvFileTech, tvFileFin, tvFileTax, tvFileAdd;
    private Button btnUploadTech, btnUploadFin, btnUploadTax, btnUploadAdd;

    // For file selection
    private static final int FILE_REQUEST_TECH = 1;
    private static final int FILE_REQUEST_FIN = 2;
    private static final int FILE_REQUEST_TAX = 4;
    private static final int FILE_REQUEST_ADD = 5;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_place_bid);

        // Initialize all views
        initViews();

        // Setup spinner with payment terms
        setupPaymentTermsSpinner();

        // Setup click listeners
        setupClickListeners();

        // Load tender details (you can get these from intent or API)
        loadTenderDetails();
    }

    private void initViews() {
        // Bid form fields
        etBidAmount = findViewById(R.id.etBidAmount);
        etDeliveryTime = findViewById(R.id.etDeliveryTime);
        etWarranty = findViewById(R.id.etWarranty);
        spPaymentTerms = findViewById(R.id.spPaymentTerms);
        btnSubmitFinal = findViewById(R.id.btnSubmitFinal);
        btnLogout = findViewById(R.id.btnLogout);

        // File upload text views
        tvFileTech = findViewById(R.id.tvFileTech);
        tvFileFin = findViewById(R.id.tvFileFin);
        tvFileTax = findViewById(R.id.tvFileTax);
        tvFileAdd = findViewById(R.id.tvFileAdd);

        // Upload buttons
        btnUploadTech = findViewById(R.id.btnUploadTech);
        btnUploadFin = findViewById(R.id.btnUploadFin);
        btnUploadTax = findViewById(R.id.btnUploadTax);
        btnUploadAdd = findViewById(R.id.btnUploadAdd);
    }

    private void setupPaymentTermsSpinner() {
        // Create array of payment terms
        String[] paymentTerms = {
                "Select Payment Terms",
                "30 Days after delivery",
                "50% Advance, 50% after delivery",
                "100% after delivery",
                "60 Days credit",
                "Custom terms"
        };

        // Create adapter for spinner
        ArrayAdapter<String> adapter = new ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_item,
                paymentTerms);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spPaymentTerms.setAdapter(adapter);
    }

    private void setupClickListeners() {
        // Submit bid button
        btnSubmitFinal.setOnClickListener(v -> submitBid());

        // Logout button
        btnLogout.setOnClickListener(v -> logout());

        // File upload buttons
        btnUploadTech.setOnClickListener(v -> selectFile(FILE_REQUEST_TECH));
        btnUploadFin.setOnClickListener(v -> selectFile(FILE_REQUEST_FIN));
        btnUploadTax.setOnClickListener(v -> selectFile(FILE_REQUEST_TAX));
        btnUploadAdd.setOnClickListener(v -> selectFile(FILE_REQUEST_ADD));
    }

    private void selectFile(int requestCode) {
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.setType("*/*"); // All file types
        intent.addCategory(Intent.CATEGORY_OPENABLE);

        try {
            startActivityForResult(
                    Intent.createChooser(intent, "Select a file"),
                    requestCode);
        } catch (Exception e) {
            Toast.makeText(this, "Please install a File Manager", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (resultCode == Activity.RESULT_OK && data != null) {
            Uri uri = data.getData();
            String fileName = getFileName(uri);

            // Update the corresponding TextView with file name
            switch (requestCode) {
                case FILE_REQUEST_TECH:
                    tvFileTech.setText(fileName != null ? fileName : "File selected");
                    break;
                case FILE_REQUEST_FIN:
                    tvFileFin.setText(fileName != null ? fileName : "File selected");
                    break;
                case FILE_REQUEST_TAX:
                    tvFileTax.setText(fileName != null ? fileName : "File selected");
                    break;
                case FILE_REQUEST_ADD:
                    tvFileAdd.setText(fileName != null ? fileName : "File selected");
                    break;
            }
        }
    }

    private String getFileName(Uri uri) {
        String result = null;
        if (uri != null && uri.getScheme().equals("content")) {
            try (android.database.Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int index = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
                    if (index != -1) {
                        result = cursor.getString(index);
                    }
                    cursor.close();
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        if (result == null && uri != null) {
            result = uri.getPath();
            if (result != null) {
                int cut = result.lastIndexOf('/');
                if (cut != -1) {
                    result = result.substring(cut + 1);
                }
            }
        }
        return result;
    }

    private void submitBid() {
        String bidAmount = etBidAmount.getText().toString().trim();
        String deliveryTime = etDeliveryTime.getText().toString().trim();
        String warranty = etWarranty.getText().toString().trim();
        String paymentTerm = spPaymentTerms.getSelectedItem().toString();

        if (bidAmount.isEmpty()) {
            etBidAmount.setError("Please enter bid amount");
            etBidAmount.requestFocus();
            return;
        }
        if (deliveryTime.isEmpty()) {
            etDeliveryTime.setError("Please enter delivery time");
            etDeliveryTime.requestFocus();
            return;
        }
        if (warranty.isEmpty()) {
            etWarranty.setError("Please enter warranty period");
            etWarranty.requestFocus();
            return;
        }
        if (paymentTerm.equals("Select Payment Terms")) {
            Toast.makeText(this, "Please select payment terms", Toast.LENGTH_SHORT).show();
            spPaymentTerms.requestFocus();
            return;
        }
        if (tvFileTech.getText().toString().equals("No file chosen")) {
            Toast.makeText(this, "Please upload Technical Proposal", Toast.LENGTH_SHORT).show();
            return;
        }
        if (tvFileFin.getText().toString().equals("No file chosen")) {
            Toast.makeText(this, "Please upload Financial Proposal", Toast.LENGTH_SHORT).show();
            return;
        }

        Toast.makeText(this, "Bid submitted successfully!", Toast.LENGTH_LONG).show();
    }

    private void logout() {
        Toast.makeText(this, "Logged out successfully", Toast.LENGTH_SHORT).show();
        Intent intent = new Intent(this, LoginActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(intent);
        finish();
    }

    private void loadTenderDetails() {
        Intent intent = getIntent();
        if (intent != null) {
            String tenderTitle = intent.getStringExtra("tenderTitle");
            String tenderCategory = intent.getStringExtra("tenderCategory");
            String tenderBudget = intent.getStringExtra("tenderBudget");
            String tenderDate = intent.getStringExtra("tenderDate");

            TextView tvDetailCategory = findViewById(R.id.tvDetailCategory);
            TextView tvDetailBudget = findViewById(R.id.tvDetailBudget);
            TextView tvDetailDate = findViewById(R.id.tvDetailDate);

            if (tenderCategory != null)
                tvDetailCategory.setText(tenderCategory);
            if (tenderBudget != null)
                tvDetailBudget.setText(tenderBudget);
            if (tenderDate != null)
                tvDetailDate.setText(tenderDate);
        }
    }
}