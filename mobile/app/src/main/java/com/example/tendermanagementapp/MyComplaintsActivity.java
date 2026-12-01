package com.example.tendermanagementapp;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.widget.Toolbar;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.Complaint;
import com.example.tendermanagementapp.model.ComplaintListResponse;
import com.example.tendermanagementapp.network.RetrofitClient;
import java.util.ArrayList;
import java.util.List;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class MyComplaintsActivity extends AppCompatActivity {

    private RecyclerView recyclerView;
    private ComplaintsAdapter adapter;
    private List<Complaint> complaintList = new ArrayList<>();
    private TenderApiService apiService;
    private String token;
    private LinearLayout emptyState;
    private ProgressBar progressBar;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_my_complaints);

        Toolbar toolbar = findViewById(R.id.toolbar);
        setSupportActionBar(toolbar);
        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
            toolbar.setNavigationOnClickListener(v -> finish());
        }

        recyclerView = findViewById(R.id.recyclerComplaints);
        emptyState = findViewById(R.id.emptyState);
        progressBar = findViewById(R.id.progressBar);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new ComplaintsAdapter(complaintList);
        recyclerView.setAdapter(adapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        token = "Bearer " + prefs.getString("token", "");

        findViewById(R.id.fabAddComplaint).setOnClickListener(v -> {
            startActivity(new Intent(this, SubmitComplaintActivity.class));
        });

        loadComplaints();
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadComplaints();
    }

    private void loadComplaints() {
        progressBar.setVisibility(View.VISIBLE);
        apiService.getComplaints(token).enqueue(new Callback<ComplaintListResponse>() {
            @Override
            public void onResponse(Call<ComplaintListResponse> call, Response<ComplaintListResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    complaintList.clear();
                    complaintList.addAll(response.body().getData());
                    adapter.notifyDataSetChanged();

                    if (complaintList.isEmpty()) {
                        emptyState.setVisibility(View.VISIBLE);
                        recyclerView.setVisibility(View.GONE);
                    } else {
                        emptyState.setVisibility(View.GONE);
                        recyclerView.setVisibility(View.VISIBLE);
                    }
                } else {
                    Toast.makeText(MyComplaintsActivity.this, "Failed to load complaints", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<ComplaintListResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(MyComplaintsActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
