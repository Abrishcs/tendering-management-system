package com.example.tendermanagementapp;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.auth.LoginActivity;
import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.TenderResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class TenderListActivity extends AppCompatActivity {

    RecyclerView recyclerView;
    TenderAdapter adapter;
    List<Tender> tenderList = new ArrayList<>();
    List<Tender> filteredList = new ArrayList<>();
    TextView tvStatTotal, tvStatOpen, tvStatClosed;
    Button btnLogin, btnRegister;
    android.widget.EditText etSearch;

    @Override
    protected void onStart() {
        super.onStart();
        android.content.SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        if (prefs.contains("token")) {
            startActivity(new Intent(this, BidderDashboardActivity.class));
            finish();
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Make status bar transparent for immersive look
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                        View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);

        setContentView(R.layout.activity_tender_list);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        // Initialize views
        recyclerView = findViewById(R.id.recyclerTenders);
        tvStatTotal = findViewById(R.id.tvStatTotal);
        tvStatOpen = findViewById(R.id.tvStatOpen);
        tvStatClosed = findViewById(R.id.tvStatClosed);
        btnLogin = findViewById(R.id.btnLoginHeader);
        btnRegister = findViewById(R.id.btnRegisterHeader);
        etSearch = findViewById(R.id.etSearch);

        // Setup RecyclerView
        recyclerView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new TenderAdapter(this, filteredList);
        recyclerView.setAdapter(adapter);

        // Setup Buttons
        btnLogin.setOnClickListener(v -> {
            startActivity(new Intent(TenderListActivity.this, LoginActivity.class));
        });

        btnRegister.setOnClickListener(v -> {
            startActivity(new Intent(TenderListActivity.this, RegisterActivity.class));
        });

        // Search Logic
        etSearch.addTextChangedListener(new android.text.TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                filter(s.toString());
            }

            @Override
            public void afterTextChanged(android.text.Editable s) {
            }
        });

        // Fetch data
        fetchTenders();

        // Server Settings Button
        View btnServerSettings = findViewById(R.id.btnServerSettings);
        if (btnServerSettings != null) {
            btnServerSettings.setOnClickListener(v -> showServerSettingsDialog());
        }

        // AI Assistant Trigger
        View fabAI = findViewById(R.id.fabAI);
        View btnAIHeader = findViewById(R.id.btnAIHeader);
        View.OnClickListener aiListener = v -> {
            startActivity(new Intent(this, AIAssistantActivity.class));
        };
        if (fabAI != null)
            fabAI.setOnClickListener(aiListener);
        if (btnAIHeader != null)
            btnAIHeader.setOnClickListener(aiListener);

        // Map Initialization
        WebView mapWebView = findViewById(R.id.mapWebView);
        if (mapWebView != null) {
            mapWebView.getSettings().setJavaScriptEnabled(true);
            mapWebView.getSettings().setDomStorageEnabled(true);
            mapWebView.getSettings().setDatabaseEnabled(true);
            mapWebView.setWebViewClient(new WebViewClient());
            mapWebView.setWebChromeClient(new android.webkit.WebChromeClient());

            String mapHtml = "<iframe width=\"100%\" height=\"100%\" frameborder=\"0\" style=\"border:0\" src=\"https://maps.google.com/maps?q=Wolaita+Sodo+University&t=&z=15&ie=UTF8&iwloc=&output=embed\" allowfullscreen></iframe>";
            mapWebView.loadData(mapHtml, "text/html", "utf-8");
        }

        View btnViewMap = findViewById(R.id.btnViewMap);
        if (btnViewMap != null) {
            btnViewMap.setOnClickListener(v -> {
                String uri = "https://www.google.com/maps/search/?api=1&query=Wolaita+Sodo+University";
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uri));
                try {
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(this, "Could not open map", Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    private void showServerSettingsDialog() {
        android.app.AlertDialog.Builder builder = new android.app.AlertDialog.Builder(this);
        builder.setTitle("Server Settings");
        builder.setMessage("Enter Server URL or IP (e.g. https://api.example.com or 192.168.1.100)");

        final android.widget.EditText input = new android.widget.EditText(this);
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT);

        android.content.SharedPreferences prefs = getSharedPreferences("ServerPrefs", MODE_PRIVATE);
        String currentIp = prefs.getString("server_ip", RetrofitClient.getBaseUrl());
        input.setText(currentIp);

        android.widget.LinearLayout.LayoutParams lp = new android.widget.LinearLayout.LayoutParams(
                android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
                android.widget.LinearLayout.LayoutParams.MATCH_PARENT);
        input.setLayoutParams(lp);
        builder.setView(input);

        builder.setPositiveButton("Save", (dialog, which) -> {
            String newIp = input.getText().toString().trim();
            if (!android.text.TextUtils.isEmpty(newIp)) {
                getSharedPreferences("ServerPrefs", MODE_PRIVATE).edit()
                        .putString("server_ip", newIp)
                        .apply();

                // Refresh tenders with new IP
                fetchTenders();
                Toast.makeText(this, "Server IP updated to: " + newIp, Toast.LENGTH_SHORT).show();
            }
        });
        builder.setNegativeButton("Cancel", (dialog, which) -> dialog.cancel());

        builder.show();
    }

    private void filter(String text) {
        filteredList.clear();
        if (text.isEmpty()) {
            filteredList.addAll(tenderList);
        } else {
            for (Tender item : tenderList) {
                if (item.getTitle().toLowerCase().contains(text.toLowerCase())) {
                    filteredList.add(item);
                }
            }
        }
        adapter.notifyDataSetChanged();
    }

    private void fetchTenders() {
        TenderApiService api = RetrofitClient.getClient().create(TenderApiService.class);
        api.getAllTenders().enqueue(new Callback<TenderResponse>() {
            @Override
            public void onResponse(Call<TenderResponse> call, Response<TenderResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    tenderList.clear();
                    tenderList.addAll(response.body().getData());
                    filteredList.clear();
                    filteredList.addAll(tenderList);
                    adapter.notifyDataSetChanged();
                    calculateStats(tenderList);
                }
            }

            @Override
            public void onFailure(Call<TenderResponse> call, Throwable t) {
                Toast.makeText(TenderListActivity.this, "Connection Error", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void calculateStats(List<Tender> list) {
        int total = list.size();
        int open = 0, closed = 0;
        for (Tender t : list) {
            String s = (t.getStatus() != null) ? t.getStatus().toLowerCase() : "";
            if (s.equals("open"))
                open++;
            else if (s.equals("closed"))
                closed++;
        }
        tvStatTotal.setText(String.valueOf(total));
        tvStatOpen.setText(String.valueOf(open));
        tvStatClosed.setText(String.valueOf(closed));
    }
}