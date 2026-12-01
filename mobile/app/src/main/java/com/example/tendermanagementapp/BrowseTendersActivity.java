package com.example.tendermanagementapp;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.api.TenderApiService;
import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.TenderResponse;
import com.example.tendermanagementapp.network.RetrofitClient;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class BrowseTendersActivity extends AppCompatActivity {

    RecyclerView recyclerView;
    TenderAdapter adapter;
    List<Tender> tenderList = new ArrayList<>();
    List<Tender> filteredList = new ArrayList<>();

    TextView tvStatTotal, tvStatOpen, tvStatEval, tvStatClosed, tvResultCount;
    EditText etSearch;
    Spinner spinnerStatus, spinnerCategory;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_browse_tenders);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        initViews();
        setupFilters();
        fetchTenders();

        if (getIntent().getBooleanExtra("scrollToBottom", false)) {
            findViewById(R.id.scrollView).post(() -> {
                ((android.widget.ScrollView) findViewById(R.id.scrollView)).fullScroll(View.FOCUS_DOWN);
            });
        }
    }

    private void initViews() {
        recyclerView = findViewById(R.id.recyclerTenders);
        tvStatTotal = findViewById(R.id.tvStatTotal);
        tvStatOpen = findViewById(R.id.tvStatOpen);
        tvStatEval = findViewById(R.id.tvStatEval);
        tvStatClosed = findViewById(R.id.tvStatClosed);
        etSearch = findViewById(R.id.etSearch);
        spinnerStatus = findViewById(R.id.spinnerStatus);
        spinnerCategory = findViewById(R.id.spinnerCategory);
        tvResultCount = findViewById(R.id.tvResultCount);

        recyclerView.setLayoutManager(new GridLayoutManager(this, 2));
        adapter = new TenderAdapter(this, filteredList);
        recyclerView.setAdapter(adapter);

        // Back button
        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        // View Map button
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

        // Initialize Map WebView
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

        // Hide About and Contact sections if logged in
        android.content.SharedPreferences prefs = getSharedPreferences("UserPrefs", MODE_PRIVATE);
        if (prefs.contains("token")) {
            View layoutAbout = findViewById(R.id.layoutAbout);
            View layoutContact = findViewById(R.id.layoutContact);
            if (layoutAbout != null)
                layoutAbout.setVisibility(View.GONE);
            if (layoutContact != null)
                layoutContact.setVisibility(View.GONE);
        }
    }

    private void setupFilters() {
        // Status Spinner
        String[] statuses = { "All Status", "Open", "Closed", "Under Evaluation" };
        ArrayAdapter<String> statusAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, statuses);
        statusAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerStatus.setAdapter(statusAdapter);

        // Category Spinner
        List<String> categories = new ArrayList<>();
        categories.add("All Categories");
        ArrayAdapter<String> categoryAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item,
                categories);
        categoryAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerCategory.setAdapter(categoryAdapter);

        // Search listener
        etSearch.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                filterTenders();
            }

            @Override
            public void afterTextChanged(Editable s) {
            }
        });

        // Filter listeners
        spinnerStatus.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                filterTenders();
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {
            }
        });

        spinnerCategory.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                filterTenders();
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {
            }
        });
    }

    private void fetchTenders() {
        TenderApiService api = RetrofitClient.getClient().create(TenderApiService.class);
        api.getAllTenders().enqueue(new Callback<TenderResponse>() {
            @Override
            public void onResponse(Call<TenderResponse> call, Response<TenderResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    tenderList.clear();
                    tenderList.addAll(response.body().getData());
                    updateCategorySpinner();
                    filterTenders();
                    calculateStats(tenderList);
                }
            }

            @Override
            public void onFailure(Call<TenderResponse> call, Throwable t) {
                Toast.makeText(BrowseTendersActivity.this, "Connection Error", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void updateCategorySpinner() {
        Set<String> uniqueCategories = new HashSet<>();
        for (Tender t : tenderList) {
            if (t.getCategory() != null && !t.getCategory().isEmpty()) {
                uniqueCategories.add(t.getCategory());
            }
        }
        List<String> categories = new ArrayList<>();
        categories.add("All Categories");
        categories.addAll(uniqueCategories);
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, categories);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerCategory.setAdapter(adapter);
    }

    private void filterTenders() {
        String query = etSearch.getText().toString().toLowerCase();
        String statusFilter = spinnerStatus.getSelectedItem() != null ? spinnerStatus.getSelectedItem().toString()
                : "All Status";
        String categoryFilter = spinnerCategory.getSelectedItem() != null ? spinnerCategory.getSelectedItem().toString()
                : "All Categories";

        filteredList.clear();
        for (Tender t : tenderList) {
            boolean matchesSearch = (t.getTitle() != null && t.getTitle().toLowerCase().contains(query)) ||
                    (t.getDescription() != null && t.getDescription().toLowerCase().contains(query));
            boolean matchesStatus = statusFilter.equals("All Status") ||
                    (t.getStatus() != null && t.getStatus().equalsIgnoreCase(statusFilter.replace(" ", "_")));
            boolean matchesCategory = categoryFilter.equals("All Categories") ||
                    (t.getCategory() != null && t.getCategory().equalsIgnoreCase(categoryFilter));

            if (matchesSearch && matchesStatus && matchesCategory) {
                filteredList.add(t);
            }
        }
        adapter.updateList(filteredList);
        tvResultCount.setText("Showing " + filteredList.size() + " of " + tenderList.size());
    }

    private void calculateStats(List<Tender> list) {
        int total = list.size();
        int open = 0, closed = 0, eval = 0;
        for (Tender t : list) {
            String s = (t.getStatus() != null) ? t.getStatus().toLowerCase() : "";
            if (s.equals("open"))
                open++;
            else if (s.equals("closed"))
                closed++;
            else if (s.contains("evaluation"))
                eval++;
        }
        tvStatTotal.setText(String.valueOf(total));
        tvStatOpen.setText(String.valueOf(open));
        tvStatClosed.setText(String.valueOf(closed));
        tvStatEval.setText(String.valueOf(eval));
    }
}
