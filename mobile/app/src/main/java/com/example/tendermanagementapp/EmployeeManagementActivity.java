package com.example.tendermanagementapp;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.ArrayAdapter;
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
import com.example.tendermanagementapp.model.EmployeeRegistrationRequest;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.model.User;
import com.example.tendermanagementapp.model.UserListResponse;
import com.example.tendermanagementapp.model.UserProfile;
import com.example.tendermanagementapp.model.UserStatusUpdate;
import com.example.tendermanagementapp.network.RetrofitClient;
import com.google.android.material.button.MaterialButton;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class EmployeeManagementActivity extends AppCompatActivity {

    private RecyclerView rvEmployees;
    private EmployeeAdapter adapter;
    private List<User> employeeList = new ArrayList<>();
    private TenderApiService api;
    private String token;
    private ProgressBar progressBar;
    private TextView tvTotal, tvActive, tvInactive;
    private EditText etSearch;
    private Spinner spinnerRoleFilter;
    private View emptyState;

    private final String[] ROLES = {
            "purchasing_officer", "finance_officer", "tender_committee", "technical_evaluator", "admin"
    };

    private final String[] ROLE_LABELS = {
            "Purchasing Officer", "Finance Officer", "Tender Committee", "Technical Evaluator", "Administrator"
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_employee_management);

        initializeViews();
        setupRetrofit();
        setupRecyclerView();
        setupFilters();
        loadEmployees();

        findViewById(R.id.btnRegisterNew).setOnClickListener(v -> showRegistrationDialog());
        findViewById(R.id.btnClearFilters).setOnClickListener(v -> clearFilters());
    }

    private void initializeViews() {
        rvEmployees = findViewById(R.id.rvEmployees);
        progressBar = findViewById(R.id.progressBar);
        tvTotal = findViewById(R.id.tvTotalCount);
        tvActive = findViewById(R.id.tvActiveCount);
        tvInactive = findViewById(R.id.tvInactiveCount);
        etSearch = findViewById(R.id.etSearch);
        spinnerRoleFilter = findViewById(R.id.spinnerRoleFilter);
        emptyState = findViewById(R.id.emptyState);
    }

    private void setupRetrofit() {
        api = RetrofitClient.getClient().create(TenderApiService.class);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        token = "Bearer " + prefs.getString("token", "");
    }

    private void setupRecyclerView() {
        rvEmployees.setLayoutManager(new LinearLayoutManager(this));
        adapter = new EmployeeAdapter(this, employeeList, this::toggleUserStatus);
        rvEmployees.setAdapter(adapter);
    }

    private void setupFilters() {
        List<String> filterOptions = new ArrayList<>();
        filterOptions.add("All Roles");
        for (String label : ROLE_LABELS)
            filterOptions.add(label);

        ArrayAdapter<String> filterAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item,
                filterOptions);
        filterAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerRoleFilter.setAdapter(filterAdapter);

        etSearch.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                applyFilters();
            }

            @Override
            public void afterTextChanged(Editable s) {
            }
        });

        spinnerRoleFilter.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(android.widget.AdapterView<?> parent, View view, int position, long id) {
                applyFilters();
            }

            @Override
            public void onNothingSelected(android.widget.AdapterView<?> parent) {
            }
        });
    }

    private void applyFilters() {
        String query = etSearch.getText().toString();
        String role = spinnerRoleFilter.getSelectedItem().toString();
        adapter.filter(query, role);
        updateEmptyState();
    }

    private void clearFilters() {
        etSearch.setText("");
        spinnerRoleFilter.setSelection(0);
    }

    private void loadEmployees() {
        progressBar.setVisibility(View.VISIBLE);
        api.getUsers(token).enqueue(new Callback<UserListResponse>() {
            @Override
            public void onResponse(Call<UserListResponse> call, Response<UserListResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null) {
                    employeeList = response.body().getData();
                    adapter.updateList(employeeList);
                    updateStats();
                    updateEmptyState();
                } else {
                    Toast.makeText(EmployeeManagementActivity.this, "Failed to load employees", Toast.LENGTH_SHORT)
                            .show();
                }
            }

            @Override
            public void onFailure(Call<UserListResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(EmployeeManagementActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void updateStats() {
        int total = employeeList.size();
        int active = 0;
        for (User u : employeeList) {
            if ("active".equalsIgnoreCase(u.getStatus()) || "approved".equalsIgnoreCase(u.getStatus()))
                active++;
        }
        tvTotal.setText(String.valueOf(total));
        tvActive.setText(String.valueOf(active));
        tvInactive.setText(String.valueOf(total - active));
    }

    private void updateEmptyState() {
        if (adapter.getItemCount() == 0) {
            emptyState.setVisibility(View.VISIBLE);
            rvEmployees.setVisibility(View.GONE);
        } else {
            emptyState.setVisibility(View.GONE);
            rvEmployees.setVisibility(View.VISIBLE);
        }
    }

    private void toggleUserStatus(User user) {
        String currentStatus = user.getStatus();
        String newStatus = ("active".equalsIgnoreCase(currentStatus) || "approved".equalsIgnoreCase(currentStatus))
                ? "inactive"
                : "active";

        progressBar.setVisibility(View.VISIBLE);
        api.updateUserStatus(token, user.getId(), new UserStatusUpdate(newStatus))
                .enqueue(new Callback<SimpleResponse>() {
                    @Override
                    public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                        progressBar.setVisibility(View.GONE);
                        if (response.isSuccessful()) {
                            Toast.makeText(EmployeeManagementActivity.this, "Status updated!", Toast.LENGTH_SHORT)
                                    .show();
                            loadEmployees();
                        } else {
                            Toast.makeText(EmployeeManagementActivity.this, "Update failed", Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(Call<SimpleResponse> call, Throwable t) {
                        progressBar.setVisibility(View.GONE);
                        Toast.makeText(EmployeeManagementActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT)
                                .show();
                    }
                });
    }

    private void showRegistrationDialog() {
        View view = LayoutInflater.from(this).inflate(R.layout.dialog_register_employee, null);
        AlertDialog dialog = new AlertDialog.Builder(this, R.style.CustomAlertDialog).setView(view).create();

        EditText etFullName = view.findViewById(R.id.etFullName);
        EditText etEmail = view.findViewById(R.id.etEmail);
        EditText etPassword = view.findViewById(R.id.etPassword);
        EditText etDept = view.findViewById(R.id.etDepartment);
        EditText etCompany = view.findViewById(R.id.etCompany);
        EditText etPhone = view.findViewById(R.id.etPhone);
        EditText etAddress = view.findViewById(R.id.etAddress);
        Spinner spinnerRole = view.findViewById(R.id.spinnerRole);

        ArrayAdapter<String> roleAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, ROLE_LABELS);
        roleAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerRole.setAdapter(roleAdapter);

        view.findViewById(R.id.btnCancel).setOnClickListener(v -> dialog.dismiss());
        view.findViewById(R.id.btnSubmit).setOnClickListener(v -> {
            String name = etFullName.getText().toString().trim();
            String email = etEmail.getText().toString().trim();
            String pass = etPassword.getText().toString();
            String dept = etDept.getText().toString().trim();
            String company = etCompany.getText().toString().trim();
            String role = ROLES[spinnerRole.getSelectedItemPosition()];

            if (validate(name, email, pass, dept, company)) {
                registerEmployee(dialog, email, pass, role, name, company, dept, etPhone.getText().toString(),
                        etAddress.getText().toString());
            }
        });

        dialog.show();
    }

    private boolean validate(String name, String email, String pass, String dept, String company) {
        if (TextUtils.isEmpty(name)) {
            Toast.makeText(this, "Name required", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (TextUtils.isEmpty(email)) {
            Toast.makeText(this, "Email required", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (pass.length() < 8) {
            Toast.makeText(this, "Password min 8 chars", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (TextUtils.isEmpty(dept)) {
            Toast.makeText(this, "Department required", Toast.LENGTH_SHORT).show();
            return false;
        }
        if (TextUtils.isEmpty(company)) {
            Toast.makeText(this, "Company required", Toast.LENGTH_SHORT).show();
            return false;
        }
        return true;
    }

    private void registerEmployee(AlertDialog dialog, String email, String pass, String role, String name,
            String company, String dept, String phone, String address) {
        progressBar.setVisibility(View.VISIBLE);
        UserProfile profile = new UserProfile(name, company, dept, phone, address);
        String now = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).format(new Date());
        EmployeeRegistrationRequest request = new EmployeeRegistrationRequest(email, pass, role, "active", profile,
                now);

        api.registerEmployee(token, request).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful()) {
                    Toast.makeText(EmployeeManagementActivity.this, "Employee registered!", Toast.LENGTH_SHORT).show();
                    dialog.dismiss();
                    loadEmployees();
                } else {
                    Toast.makeText(EmployeeManagementActivity.this, "Registration failed", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(EmployeeManagementActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
