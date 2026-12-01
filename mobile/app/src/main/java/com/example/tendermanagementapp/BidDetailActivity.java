package com.example.tendermanagementapp;

import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;

import com.example.tendermanagementapp.model.Bid;
import com.example.tendermanagementapp.model.Tender;

import java.util.List;

public class BidDetailActivity extends AppCompatActivity {

    private Bid bid;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_bid_detail);

        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }

        bid = (Bid) getIntent().getSerializableExtra("bid");

        if (bid == null) {
            finish();
            return;
        }

        initViews();
        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
    }

    private void initViews() {
        TextView tvDetailTenderTitle = findViewById(R.id.tvDetailTenderTitle);
        TextView tvDetailStatus = findViewById(R.id.tvDetailStatus);
        TextView tvDetailAmount = findViewById(R.id.tvDetailAmount);

        TextView tvDetailTechScore = findViewById(R.id.tvDetailTechScore);
        TextView tvDetailTechComments = findViewById(R.id.tvDetailTechComments);

        TextView tvDetailFinScore = findViewById(R.id.tvDetailFinScore);
        TextView tvBudgetScore = findViewById(R.id.tvBudgetScore);
        TextView tvTaxScore = findViewById(R.id.tvTaxScore);
        TextView tvStrengthScore = findViewById(R.id.tvStrengthScore);
        TextView tvDetailFinComments = findViewById(R.id.tvDetailFinComments);

        CardView cardOverallScore = findViewById(R.id.cardOverallScore);
        TextView tvOverallScore = findViewById(R.id.tvOverallScore);

        Tender t = bid.getTender();
        if (t != null) {
            tvDetailTenderTitle.setText(t.getTitle());
        }

        tvDetailStatus.setText(bid.getStatus() != null ? bid.getStatus().toUpperCase().replace("_", " ") : "SUBMITTED");
        tvDetailAmount.setText("ETB " + String.format("%,.2f", bid.getBidAmount()));

        // Technical
        tvDetailTechScore.setText(bid.getTechnicalScore() + " / 100");
        if (bid.getTechnicalComments() != null && !bid.getTechnicalComments().isEmpty()) {
            tvDetailTechComments.setText(bid.getTechnicalComments());
        }

        // Financial
        tvDetailFinScore.setText(bid.getFinancialScore() + " / 100");
        tvBudgetScore.setText(bid.getBudgetScore() + " pts");
        tvTaxScore.setText(bid.getTaxScore() + " pts");
        tvStrengthScore.setText(bid.getStrengthScore() + " pts");
        if (bid.getFinancialComments() != null && !bid.getFinancialComments().isEmpty()) {
            tvDetailFinComments.setText(bid.getFinancialComments());
        }

        // Overall
        if (bid.getOverallScore() > 0) {
            cardOverallScore.setVisibility(View.VISIBLE);
            tvOverallScore.setText(String.valueOf(bid.getOverallScore()));
        }

        // Detailed Technical Requirements
        LinearLayout layoutTechDetails = findViewById(R.id.layoutTechDetails);
        List<Bid.TechnicalDetail> details = bid.getTechnicalEvaluationDetails();
        if (details != null && !details.isEmpty()) {
            for (Bid.TechnicalDetail detail : details) {
                View itemView = getLayoutInflater().inflate(android.R.layout.simple_list_item_2, null);
                TextView text1 = itemView.findViewById(android.R.id.text1);
                TextView text2 = itemView.findViewById(android.R.id.text2);

                text1.setText(detail.getRequirement() + " [" + detail.getStatus().toUpperCase() + "]");
                text1.setTextSize(13);
                text1.setTextColor(getResources().getColor(R.color.slate_900));

                text2.setText(detail.getComments() != null ? detail.getComments() : "No comments");
                text2.setTextSize(11);
                text2.setTextColor(getResources().getColor(R.color.slate_500));

                layoutTechDetails.addView(itemView);
            }
        }
    }
}
