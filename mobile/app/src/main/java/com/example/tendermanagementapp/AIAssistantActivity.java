package com.example.tendermanagementapp;

import android.os.Bundle;
import android.os.Handler;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.model.ChatMessage;
import java.util.ArrayList;
import java.util.List;

public class AIAssistantActivity extends AppCompatActivity {

    private RecyclerView recyclerChat;
    private ChatAdapter adapter;
    private List<ChatMessage> messages;
    private EditText etMessage;
    private View btnSend, btnBack;
    private LinearLayout layoutSuggestions;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_ai_assistant);

        if (getSupportActionBar() != null)
            getSupportActionBar().hide();

        Toast.makeText(this, "Assistant Loading...", Toast.LENGTH_SHORT).show();

        recyclerChat = findViewById(R.id.recyclerChat);
        etMessage = findViewById(R.id.etMessage);
        btnSend = findViewById(R.id.btnSend);
        btnBack = findViewById(R.id.btnBack);
        layoutSuggestions = findViewById(R.id.layoutSuggestions);

        messages = new ArrayList<>();
        messages.add(new ChatMessage(
                "Selam! 👋 I am your WSU Cultural Assistant. I'm here to guide you through the tendering process with transparency and excellence. How can I help you today?",
                true));

        adapter = new ChatAdapter(messages);
        recyclerChat.setLayoutManager(new LinearLayoutManager(this));
        recyclerChat.setAdapter(adapter);

        btnSend.setOnClickListener(v -> sendMessage(etMessage.getText().toString()));
        btnBack.setOnClickListener(v -> finish());

        setupSuggestions();
    }

    private void setupSuggestions() {
        String[] suggestions = { "How to participate?", "How do I register?", "What documents do I need?",
                "Contact support" };
        for (String s : suggestions) {
            Button btn = new Button(this);
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT);
            params.setMargins(0, 0, 16, 0);
            btn.setLayoutParams(params);
            btn.setText(s);
            btn.setAllCaps(false);
            btn.setTextSize(13);
            btn.setPadding(32, 0, 32, 0);
            btn.setTextColor(android.graphics.Color.parseColor("#5D4037"));
            btn.setBackgroundResource(R.drawable.bg_suggestion_chip);
            btn.setOnClickListener(v -> sendMessage(s));
            layoutSuggestions.addView(btn);
        }
    }

    private void sendMessage(String text) {
        if (text.trim().isEmpty())
            return;

        messages.add(new ChatMessage(text, false));
        adapter.notifyItemInserted(messages.size() - 1);
        recyclerChat.scrollToPosition(messages.size() - 1);
        etMessage.setText("");

        // Simulate Bot Response
        new Handler().postDelayed(() -> {
            String response = generateResponse(text);
            messages.add(new ChatMessage(response, true));
            adapter.notifyItemInserted(messages.size() - 1);
            recyclerChat.scrollToPosition(messages.size() - 1);
        }, 1000);
    }

    private String generateResponse(String query) {
        String lowerQuery = query.toLowerCase();

        if (lowerQuery.contains("participate") || (lowerQuery.contains("how") && lowerQuery.contains("work"))) {
            return "Participating is easy! Here is the process:\n\n1. **Register & Verify**: Create a supplier account and upload your business documents.\n2. **Browse Tenders**: Find opportunities in the 'Available Tenders' section.\n3. **Submit Proposal**: Download documents and submit your technical & financial offers.\n4. **Win & Deliver**: Track your status and sign the contract if awarded.";
        }
        if (lowerQuery.contains("register") || lowerQuery.contains("sign up")) {
            return "To register, click the 'Sign Up' button in the login screen. You'll need to provide your business details, TIN number, and valid trade license.";
        }
        if (lowerQuery.contains("document") || lowerQuery.contains("requirement")) {
            return "Typically, you need: \n1. Valid Trade License\n2. TIN Certificate\n3. VAT Registration\n4. Tax Clearance Certificate";
        }
        if (lowerQuery.contains("submit") || lowerQuery.contains("bid")) {
            return "Once registered and logged in:\n1. Find a tender in 'Available Tenders'\n2. Click 'View Details'\n3. Download documents\n4. Upload your technical and financial proposals.";
        }
        if (lowerQuery.contains("contact") || lowerQuery.contains("support") || lowerQuery.contains("help")) {
            return "You can reach our support team at procurement@wsu.edu.et or call +251 46 551 4333.";
        }
        if (lowerQuery.contains("hello") || lowerQuery.contains("hi")) {
            return "Hello there! How can I assist you with the WSU Tendering System today?";
        }

        return "I'm not sure about that specific detail yet. You can try asking about 'registration', 'documents', or 'bidding process', or contact our support team.";
    }
}
