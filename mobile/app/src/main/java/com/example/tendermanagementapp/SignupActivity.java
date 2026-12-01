package com.example.tendermanagementapp;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.text.TextUtils;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.auth.LoginActivity;
import com.example.tendermanagementapp.model.SignupRequest;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.model.UploadResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class SignupActivity extends AppCompatActivity {

    private EditText etCompanyName, etContactPerson, etEmail, etPhone, etAddress, etCity, etDescription, etWebsite,
            etPassword, etConfirmPassword;
    private Spinner spinnerRegion;
    private Button btnRegister, btnSelectFile;
    private TextView tvFileName;
    private ProgressBar progressBar;
    private TextView tvLogin;
    private TenderApiService api;
    private Uri selectedFileUri;

    private final String[] ETHIOPIAN_REGIONS = {
            "Select Region", "Addis Ababa", "Afar", "Amhara", "Benishangul-Gumuz", "Dire Dawa",
            "Gambela", "Harari", "Oromia", "Sidama", "Somali",
            "Southern Nations, Nationalities, and Peoples' Region", "Tigray"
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
        setContentView(R.layout.activity_signup);

        initializeViews();
        setupRegionDropdown();
        setupClickListeners();
        api = RetrofitClient.getClient().create(TenderApiService.class);
    }

    private void initializeViews() {
        etCompanyName = findViewById(R.id.etCompanyName);
        etContactPerson = findViewById(R.id.etContactPerson);
        etEmail = findViewById(R.id.etEmail);
        etPhone = findViewById(R.id.etPhone);
        etAddress = findViewById(R.id.etAddress);
        etCity = findViewById(R.id.etCity);
        spinnerRegion = findViewById(R.id.spinnerRegion);
        etDescription = findViewById(R.id.etDescription);
        etWebsite = findViewById(R.id.etWebsite);
        etPassword = findViewById(R.id.etPassword);
        etConfirmPassword = findViewById(R.id.etConfirmPassword);
        btnRegister = findViewById(R.id.btnRegister);
        btnSelectFile = findViewById(R.id.btnSelectFile);
        tvFileName = findViewById(R.id.tvFileName);
        tvLogin = findViewById(R.id.tvLogin);
        progressBar = findViewById(R.id.progressBar);
    }

    private void setupRegionDropdown() {
        ArrayAdapter<String> adapter = new ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_item,
                ETHIOPIAN_REGIONS);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerRegion.setAdapter(adapter);
    }

    private void setupClickListeners() {
        btnSelectFile.setOnClickListener(v -> pickFile());
        btnRegister.setOnClickListener(v -> handleRegistration());

        tvLogin.setOnClickListener(v -> {
            startActivity(new Intent(SignupActivity.this, LoginActivity.class));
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

    private void handleRegistration() {
        String companyName = etCompanyName.getText().toString().trim();
        String contactPerson = etContactPerson.getText().toString().trim();
        String email = etEmail.getText().toString().trim();
        String phone = etPhone.getText().toString().trim();
        String address = etAddress.getText().toString().trim();
        String city = etCity.getText().toString().trim();
        String region = spinnerRegion.getSelectedItem().toString();
        String description = etDescription.getText().toString().trim();
        String website = etWebsite.getText().toString().trim();
        String password = etPassword.getText().toString();
        String confirmPassword = etConfirmPassword.getText().toString();

        if (validateInputs(companyName, contactPerson, email, phone, address, city, region, password,
                confirmPassword)) {
            startRegistrationProcess(companyName, contactPerson, email, phone, address, city, region, description,
                    website, password);
        }
    }

    private boolean validateInputs(String companyName, String contactPerson, String email, String phone, String address,
            String city, String region, String password, String confirmPassword) {
        if (TextUtils.isEmpty(companyName)) {
            etCompanyName.setError("Required");
            return false;
        }
        if (TextUtils.isEmpty(contactPerson)) {
            etContactPerson.setError("Required");
            return false;
        }
        if (TextUtils.isEmpty(email)) {
            etEmail.setError("Required");
            return false;
        }
        if (TextUtils.isEmpty(phone)) {
            etPhone.setError("Required");
            return false;
        }
        if (TextUtils.isEmpty(address)) {
            etAddress.setError("Required");
            return false;
        }
        if (TextUtils.isEmpty(city)) {
            etCity.setError("Required");
            return false;
        }
        if (region.equals("Select Region")) {
            Toast.makeText(this, "Select Region", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (selectedFileUri == null) {
            Toast.makeText(this, "Select Certificate", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (TextUtils.isEmpty(password)) {
            etPassword.setError("Required");
            return false;
        }
        if (password.length() < 8) {
            etPassword.setError("Min 8 chars");
            return false;
        }
        if (!password.equals(confirmPassword)) {
            etConfirmPassword.setError("Mismatch");
            return false;
        }
        return true;
    }

    private void startRegistrationProcess(String companyName, String contactPerson, String email, String phone,
            String address, String city, String region, String description,
            String website, String password) {
        progressBar.setVisibility(View.VISIBLE);
        btnRegister.setEnabled(false);

        uploadFile(selectedFileUri, url -> {
            performRegistration(companyName, contactPerson, email, phone, address, city, region, description, website,
                    password, url);
        });
    }

    private void uploadFile(Uri uri, FileUploadCallback callback) {
        try {
            File file = uriToFile(uri);
            RequestBody requestFile = RequestBody.create(MediaType.parse(getContentResolver().getType(uri)), file);
            MultipartBody.Part body = MultipartBody.Part.createFormData("file", file.getName(), requestFile);

            RequestBody bidderIdPart = RequestBody.create(MultipartBody.FORM, "new_bidder");
            RequestBody uploadedByPart = RequestBody.create(MultipartBody.FORM, "Mobile Registration");

            api.uploadDocument(null, body, bidderIdPart, uploadedByPart).enqueue(new Callback<UploadResponse>() {
                @Override
                public void onResponse(Call<UploadResponse> call, Response<UploadResponse> response) {
                    if (response.isSuccessful() && response.body() != null) {
                        callback.onUploadSuccess(response.body().getFileUrl());
                    } else {
                        fail("Upload failed");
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

    private void performRegistration(String companyName, String contactPerson, String email, String phone,
            String address, String city, String region, String description,
            String website, String password, String certificateUrl) {
        SignupRequest request = new SignupRequest(companyName, contactPerson, email, phone, address, city, region,
                website, description, password, certificateUrl);

        api.register(request).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                progressBar.setVisibility(View.GONE);
                btnRegister.setEnabled(true);
                if (response.isSuccessful() && response.body() != null) {
                    Toast.makeText(SignupActivity.this, "Registration Successful! Pending Admin Approval.",
                            Toast.LENGTH_LONG).show();
                    startActivity(new Intent(SignupActivity.this, LoginActivity.class));
                    finish();
                } else {
                    fail("Registration failed");
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                fail("Connection error: " + t.getMessage());
            }
        });
    }

    private void fail(String msg) {
        progressBar.setVisibility(View.GONE);
        btnRegister.setEnabled(true);
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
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

    interface FileUploadCallback {
        void onUploadSuccess(String url);
    }
}
