package com.example.tendermanagementapp;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.Bid;
import com.example.tendermanagementapp.model.BidsResponse;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class MyBidsActivity extends AppCompatActivity implements MyBidsAdapter.OnBidActionListener {

    RecyclerView recyclerView;
    MyBidsAdapter adapter;
    List<Bid> myBidsList = new ArrayList<>();
    TenderApiService apiService;
    ProgressBar progressBar;
    TextView tvStatTotal, tvStatAwarded, tvStatReview;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_my_bids);

        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }

        recyclerView = findViewById(R.id.recyclerViewBids);
        progressBar = findViewById(R.id.progressBar);
        tvStatTotal = findViewById(R.id.tvStatTotal);
        tvStatAwarded = findViewById(R.id.tvStatAwarded);
        tvStatReview = findViewById(R.id.tvStatReview);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));

        adapter = new MyBidsAdapter(myBidsList, this);
        recyclerView.setAdapter(adapter);

        apiService = RetrofitClient.getClient().create(TenderApiService.class);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        fetchMyBids();
    }

    private void fetchMyBids() {
        progressBar.setVisibility(View.VISIBLE);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        apiService.getUserBids(token).enqueue(new Callback<BidsResponse>() {
            @Override
            public void onResponse(Call<BidsResponse> call, Response<BidsResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null) {
                    myBidsList.clear();
                    myBidsList.addAll(response.body().getData());
                    adapter.notifyDataSetChanged();
                    updateStats();

                    View emptyState = findViewById(R.id.tvEmptyState);
                    if (emptyState != null) {
                        emptyState.setVisibility(myBidsList.isEmpty() ? View.VISIBLE : View.GONE);
                    }
                    recyclerView.setVisibility(myBidsList.isEmpty() ? View.GONE : View.VISIBLE);
                } else {
                    Toast.makeText(MyBidsActivity.this, "Failed to load bids", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<BidsResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(MyBidsActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void updateStats() {
        int total = myBidsList.size();
        int awarded = 0;
        int review = 0;

        for (Bid bid : myBidsList) {
            if ("awarded".equalsIgnoreCase(bid.getStatus()))
                awarded++;
            if ("under_evaluation".equalsIgnoreCase(bid.getStatus())
                    || "under_review".equalsIgnoreCase(bid.getStatus()))
                review++;
        }

        tvStatTotal.setText(String.valueOf(total));
        tvStatAwarded.setText(String.valueOf(awarded));
        tvStatReview.setText(String.valueOf(review));
    }

    @Override
    public void onAccept(Bid bid) {
        new AlertDialog.Builder(this)
                .setTitle("Accept Award")
                .setMessage("Are you sure you want to ACCEPT this award? This action cannot be undone.")
                .setPositiveButton("Accept", (dialog, which) -> respondToAward(bid.getId(), "accept"))
                .setNegativeButton("Cancel", null)
                .show();
    }

    @Override
    public void onDecline(Bid bid) {
        new AlertDialog.Builder(this)
                .setTitle("Decline Award")
                .setMessage("Are you sure you want to DECLINE this award? This action cannot be undone.")
                .setPositiveButton("Decline", (dialog, which) -> respondToAward(bid.getId(), "decline"))
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void respondToAward(String bidId, String responseType) {
        progressBar.setVisibility(View.VISIBLE);
        SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        String token = "Bearer " + prefs.getString("token", "");

        Map<String, String> body = new HashMap<>();
        body.put("response", responseType);

        apiService.respondToAward(token, bidId, body).enqueue(new Callback<SimpleResponse>() {
            @Override
            public void onResponse(Call<SimpleResponse> call, Response<SimpleResponse> response) {
                progressBar.setVisibility(View.GONE);
                if (response.isSuccessful()) {
                    Toast.makeText(MyBidsActivity.this, "Response submitted successfully", Toast.LENGTH_SHORT).show();
                    fetchMyBids(); // Refresh list
                } else {
                    Toast.makeText(MyBidsActivity.this, "Failed to submit response", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SimpleResponse> call, Throwable t) {
                progressBar.setVisibility(View.GONE);
                Toast.makeText(MyBidsActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
