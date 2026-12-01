package com.example.tendermanagementapp;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.example.tendermanagementapp.auth.LoginActivity;
import com.example.tendermanagementapp.auth.SharedPrefManager;

public class MainActivity extends AppCompatActivity {

    private Button btnViewTenders, btnMyBids, btnProfile, btnLogout, btnAboutContact;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        // Initialize views
        btnViewTenders = findViewById(R.id.btnViewTenders);
        btnMyBids = findViewById(R.id.btnMyBids);
        btnProfile = findViewById(R.id.btnProfile);
        btnLogout = findViewById(R.id.btnLogout);
        btnAboutContact = findViewById(R.id.btnAboutContact);

        // Set up click listeners
        setupClickListeners();
    }

    private void setupClickListeners() {
        // View Tenders Button
        btnViewTenders.setOnClickListener(v -> {
            startActivity(new Intent(MainActivity.this, TenderListActivity.class));
        });

        // About & Contact Button
        btnAboutContact.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, BrowseTendersActivity.class);
            intent.putExtra("scrollToBottom", true);
            startActivity(intent);
        });

        // My Bids Button
        btnMyBids.setOnClickListener(v -> {
            startActivity(new Intent(MainActivity.this, MyBidsActivity.class));
        });

        // Profile Button
        btnProfile.setOnClickListener(v -> {
            Toast.makeText(MainActivity.this, "Profile screen coming soon!", Toast.LENGTH_SHORT).show();
        });

        // Logout Button
        btnLogout.setOnClickListener(v -> {
            SharedPrefManager.getInstance(MainActivity.this).clear();
            Toast.makeText(MainActivity.this, "Logged out successfully", Toast.LENGTH_SHORT).show();
            Intent intent = new Intent(MainActivity.this, LoginActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
            finish();
        });
    }
}