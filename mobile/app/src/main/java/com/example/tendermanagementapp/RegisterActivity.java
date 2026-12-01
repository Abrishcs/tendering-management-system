package com.example.tendermanagementapp;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.text.TextUtils;
import android.util.Patterns;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.AutoCompleteTextView;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.auth.LoginActivity;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.SignupRequest;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.model.UploadResponse;
import com.example.tendermanagementapp.network.RetrofitClient;
import com.google.android.material.textfield.TextInputEditText;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class RegisterActivity extends AppCompatActivity {

    private TextInputEditText etCompany, etContact, etEmail, etPhone, etAddress;
    private TextInputEditText etCity, etDescription, etWebsite, etPassword, etConfirmPassword;
    private AutoCompleteTextView actvRegion;
    private Button btnSubmit, btnSelectFile;
    private TextView tvFileName;
    private ProgressBar progressBar;
    private TextView tvLogin;
    private TenderApiService api;
    private Uri selectedFileUri;

    private final String[] ETHIOPIAN_REGIONS = {
            "Select Region", "Addis Ababa", "Afar", "Amhara", "Benishangul-Gumuz",
            "Central Ethiopia Regional State", "Dire Dawa", "Gambela", "Harari", "Oromia",
            "Sidama", "Somali", "South Ethiopia Regional State",
            "Southwest Ethiopia Peoples' Region", "Tigray"
    };

    private final ActivityResultLauncher<Intent> filePickerLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    selectedFileUri = result.getData().getData();
                    if (selectedFileUri != null) {
                        String fileName = getFileName(selectedFileUri);
                        tvFileName.setText(fileName);
                        tvFileName.setTextColor(getResources().getColor(android.R.color.holo_green_dark));
                    }
                }
            });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_register);

        initializeViews();
        setupRegionDropdown();
        setupClickListeners();
        api = RetrofitClient.getClient().create(TenderApiService.class);
    }

    private void initializeViews() {
        etCompany = findViewById(R.id.etCompany);
        etContact = findViewById(R.id.etContact);
        etEmail = findViewById(R.id.etEmail);
        etPhone = findViewById(R.id.etPhone);
        etAddress = findViewById(R.id.etAddress);
        etCity = findViewById(R.id.etCity);
        etDescription = findViewById(R.id.etDescription);
        etWebsite = findViewById(R.id.etWebsite);
        etPassword = findViewById(R.id.etPassword);
        etConfirmPassword = findViewById(R.id.etConfirmPassword);
        actvRegion = findViewById(R.id.actvRegion);
        btnSubmit = findViewById(R.id.btnSubmit);
        btnSelectFile = findViewById(R.id.btnSelectFile);
        tvFileName = findViewById(R.id.tvFileName);
        progressBar = findViewById(R.id.progressBar);
        tvLogin = findViewById(R.id.tvLogin);
    }

    private void setupRegionDropdown() {
        ArrayAdapter<String> adapter = new ArrayAdapter<>(
                this,
                android.R.layout.simple_dropdown_item_1line,
                ETHIOPIAN_REGIONS);
        actvRegion.setAdapter(adapter);
    }

    private void setupClickListeners() {
        btnSelectFile.setOnClickListener(v -> pickFile());
        btnSubmit.setOnClickListener(v -> attemptRegistration());

        tvLogin.setOnClickListener(v -> {
            Intent intent = new Intent(RegisterActivity.this, LoginActivity.class);
            startActivity(intent);
            finish();
        });
    }

    private void pickFile() {
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.setType("*/*");
        String[] mimeTypes = { "application/pdf", "image/*" };
        intent.putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        filePickerLauncher.launch(Intent.createChooser(intent, "Select Registration Certificate"));
    }

    private void attemptRegistration() {
        String companyName = etCompany.getText().toString().trim();
        String contactPerson = etContact.getText().toString().trim();
        String email = etEmail.getText().toString().trim();
        String phone = etPhone.getText().toString().trim();
        String address = etAddress.getText().toString().trim();
        String city = etCity.getText().toString().trim();
        String region = actvRegion.getText().toString().trim();
        String companyDescription = etDescription.getText().toString().trim();
        String website = etWebsite.getText().toString().trim();
        String password = etPassword.getText().toString().trim();
        String confirmPassword = etConfirmPassword.getText().toString().trim();

        if (validateInputs(companyName, contactPerson, email, phone, address,
                city, region, password, confirmPassword)) {
            startRegistrationProcess(companyName, contactPerson, email, phone, address,
                    city, region, companyDescription, website, password);
        }
    }

    private boolean validateInputs(String companyName, String contactPerson, String email,
            String phone, String address, String city, String region,
            String password, String confirmPassword) {

        if (TextUtils.isEmpty(companyName)) {
            etCompany.setError(getString(R.string.err_company_req));
            return false;
        }

        if (TextUtils.isEmpty(contactPerson)) {
            etContact.setError(getString(R.string.err_contact_req));
            return false;
        }

        if (TextUtils.isEmpty(email)) {
            etEmail.setError(getString(R.string.err_email_req));
            return false;
        }

        if (!Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
            etEmail.setError(getString(R.string.err_email_invalid));
            return false;
        }

        if (TextUtils.isEmpty(phone)) {
            etPhone.setError(getString(R.string.err_phone_req));
            return false;
        }

        if (TextUtils.isEmpty(address)) {
            etAddress.setError(getString(R.string.err_address_req));
            return false;
        }

        if (TextUtils.isEmpty(city)) {
            etCity.setError(getString(R.string.err_city_req));
            return false;
        }

        if (TextUtils.isEmpty(region) || region.equals("Select Region")) {
            actvRegion.setError(getString(R.string.err_region_req));
            return false;
        }

        if (selectedFileUri == null) {
            Toast.makeText(this, R.string.err_cert_req, Toast.LENGTH_SHORT).show();
            return false;
        }

        if (TextUtils.isEmpty(password)) {
            etPassword.setError(getString(R.string.err_pass_req));
            return false;
        }

        if (password.length() < 8) {
            etPassword.setError(getString(R.string.err_pass_len));
            return false;
        }

        if (TextUtils.isEmpty(confirmPassword)) {
            etConfirmPassword.setError(getString(R.string.err_pass_confirm));
            return false;
        }

        if (!password.equals(confirmPassword)) {
            etConfirmPassword.setError(getString(R.string.err_pass_match));
            return false;
        }

        return true;
    }

    private void startRegistrationProcess(String companyName, String contactPerson, String email,
            String phone, String address, String city, String region,
            String companyDescription, String website, String password) {
        showProgress(true);

        // 1. Upload Certificate
        uploadFile(selectedFileUri, url -> {
            // 2. Perform Registration with URL
            performRegistration(companyName, contactPerson, email, phone, address,
                    city, region, companyDescription, website, password, url);
        });
    }

    private void uploadFile(Uri uri, FileUploadCallback callback) {
        try {
            File file = uriToFile(uri);
            RequestBody requestFile = RequestBody.create(MediaType.parse(getContentResolver().getType(uri)), file);
            MultipartBody.Part body = MultipartBody.Part.createFormData("file", file.getName(), requestFile);

            RequestBody bidderIdPart = RequestBody.create(MultipartBody.FORM, "");
            RequestBody uploadedByPart = RequestBody.create(MultipartBody.FORM, "Mobile Registration");

            api.uploadDocument(null, body, bidderIdPart, uploadedByPart)
                    .enqueue(new Callback<UploadResponse>() {
                        @Override
                        public void onResponse(Call<UploadResponse> call, Response<UploadResponse> response) {
                            if (response.isSuccessful() && response.body() != null) {
                                callback.onUploadSuccess(response.body().getFileUrl());
                            } else {
                                showProgress(false);
                                Toast.makeText(RegisterActivity.this, R.string.msg_upload_failed, Toast.LENGTH_SHORT)
                                        .show();
                            }
                        }

                        @Override
                        public void onFailure(Call<UploadResponse> call, Throwable t) {
                            showProgress(false);
                            Toast.makeText(RegisterActivity.this, "Upload error: " + t.getMessage(), Toast.LENGTH_SHORT)
                                    .show();
                        }
                    });
        } catch (Exception e) {
            showProgress(false);
            Toast.makeText(this, "File error: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void performRegistration(String companyName, String contactPerson, String email,
            String phone, String address, String city, String region,
            String companyDescription, String website, String password, String certificateUrl) {

        SignupRequest request = new SignupRequest(companyName, contactPerson, email, phone, address,
                city, region, website, companyDescription, password, certificateUrl);

        api.register(request).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                showProgress(false);
                if (response.isSuccessful() && response.body() != null) {
                    Toast.makeText(RegisterActivity.this,
                            R.string.msg_reg_success, Toast.LENGTH_LONG).show();
                    Intent intent = new Intent(RegisterActivity.this, LoginActivity.class);
                    intent.putExtra("email", email);
                    startActivity(intent);
                    finish();
                } else {
                    String error = getString(R.string.msg_reg_failed);
                    try {
                        if (response.errorBody() != null) {
                            error += ": " + response.errorBody().string();
                        }
                    } catch (Exception e) {
                        e.printStackTrace();
                    }
                    Toast.makeText(RegisterActivity.this, error, Toast.LENGTH_LONG).show();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                showProgress(false);
                Toast.makeText(RegisterActivity.this, "Connection error: " + t.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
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

    private void showProgress(boolean show) {
        progressBar.setVisibility(show ? android.view.View.VISIBLE : android.view.View.GONE);
        btnSubmit.setEnabled(!show);
    }

    interface FileUploadCallback {
        void onUploadSuccess(String url);
    }
}