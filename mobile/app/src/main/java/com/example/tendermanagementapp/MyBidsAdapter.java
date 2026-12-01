package com.example.tendermanagementapp;

import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.model.Bid;
import com.example.tendermanagementapp.model.Tender;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class MyBidsAdapter extends RecyclerView.Adapter<MyBidsAdapter.BidViewHolder> {

    private List<Bid> bidList = new ArrayList<>();
    private OnBidActionListener listener;

    public interface OnBidActionListener {
        void onAccept(Bid bid);

        void onDecline(Bid bid);
    }

    public MyBidsAdapter(List<Bid> list, OnBidActionListener listener) {
        this.bidList = list;
        this.listener = listener;
    }

    public void updateData(List<Bid> list) {
        this.bidList = list;
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public BidViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_bid_card, parent, false);
        return new BidViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull BidViewHolder holder, int position) {
        holder.bind(bidList.get(position));
    }

    @Override
    public int getItemCount() {
        return bidList.size();
    }

    public class BidViewHolder extends RecyclerView.ViewHolder {
        TextView tvTitle, tvBidAmount, tvStatus, tvDate;
        TextView tvTechScore, tvFinScore, tvComments;
        LinearLayout layoutEvaluation, layoutAwardActions;
        Button btnAccept, btnDecline, btnDetails;

        public BidViewHolder(@NonNull View itemView) {
            super(itemView);
            tvTitle = itemView.findViewById(R.id.tvTitle);
            tvBidAmount = itemView.findViewById(R.id.tvBidAmount);
            tvStatus = itemView.findViewById(R.id.tvStatus);
            tvDate = itemView.findViewById(R.id.tvDate);

            tvTechScore = itemView.findViewById(R.id.tvTechScore);
            tvFinScore = itemView.findViewById(R.id.tvFinScore);
            tvComments = itemView.findViewById(R.id.tvComments);

            layoutEvaluation = itemView.findViewById(R.id.layoutEvaluation);
            layoutAwardActions = itemView.findViewById(R.id.layoutAwardActions);

            btnAccept = itemView.findViewById(R.id.btnAccept);
            btnDecline = itemView.findViewById(R.id.btnDecline);
            btnDetails = itemView.findViewById(R.id.btnDetails);
        }

        public void bind(Bid bid) {
            Tender t = bid.getTender();
            if (t != null) {
                tvTitle.setText(t.getTitle());
            } else {
                tvTitle.setText("Tender Details Unavailable");
            }

            tvBidAmount.setText("ETB " + String.format("%,.2f", bid.getBidAmount()));

            String status = bid.getStatus();
            tvStatus.setText(status != null ? status.toUpperCase().replace("_", " ") : "PENDING");

            // Status Styling
            if ("awarded".equalsIgnoreCase(status)) {
                tvStatus.setBackgroundResource(R.drawable.bg_green_gradient);
                tvStatus.setTextColor(itemView.getContext().getResources().getColor(R.color.white));
            } else if ("rejected".equalsIgnoreCase(status)) {
                tvStatus.setBackgroundResource(R.drawable.bg_btn_outline_red);
                tvStatus.setTextColor(itemView.getContext().getResources().getColor(R.color.red_600));
            } else {
                tvStatus.setBackgroundResource(R.drawable.bg_slate_gradient);
                tvStatus.setTextColor(itemView.getContext().getResources().getColor(R.color.white));
            }

            // Date Formatting
            String rawDate = bid.getCreatedAt();
            if (rawDate != null) {
                try {
                    SimpleDateFormat inputFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
                    SimpleDateFormat outputFormat = new SimpleDateFormat("MMM dd, yyyy", Locale.US);
                    Date date = inputFormat.parse(rawDate);
                    tvDate.setText(outputFormat.format(date));
                } catch (Exception e) {
                    tvDate.setText(rawDate);
                }
            }

            // Evaluation Section
            if (bid.getTechnicalScore() > 0 || bid.getFinancialScore() > 0) {
                layoutEvaluation.setVisibility(View.VISIBLE);
                tvTechScore.setText("Tech: " + bid.getTechnicalScore() + "/100");
                tvFinScore.setText("Fin: " + bid.getFinancialScore() + "/100");

                StringBuilder comments = new StringBuilder();
                if (bid.getTechnicalComments() != null && !bid.getTechnicalComments().isEmpty()) {
                    comments.append("Tech: ").append(bid.getTechnicalComments()).append("\n");
                }
                if (bid.getFinancialComments() != null && !bid.getFinancialComments().isEmpty()) {
                    comments.append("Fin: ").append(bid.getFinancialComments());
                }
                tvComments.setText(comments.length() > 0 ? comments.toString() : "No evaluator comments yet.");
            } else {
                layoutEvaluation.setVisibility(View.GONE);
            }

            // Award Actions Section
            if ("pending_acceptance".equalsIgnoreCase(bid.getAwardStatus())) {
                layoutAwardActions.setVisibility(View.VISIBLE);
                btnAccept.setOnClickListener(v -> {
                    if (listener != null)
                        listener.onAccept(bid);
                });
                btnDecline.setOnClickListener(v -> {
                    if (listener != null)
                        listener.onDecline(bid);
                });
            } else {
                layoutAwardActions.setVisibility(View.GONE);
            }

            btnDetails.setOnClickListener(v -> {
                Intent intent = new Intent(itemView.getContext(), BidDetailActivity.class);
                intent.putExtra("bid", bid);
                itemView.getContext().startActivity(intent);
            });
        }
    }
}