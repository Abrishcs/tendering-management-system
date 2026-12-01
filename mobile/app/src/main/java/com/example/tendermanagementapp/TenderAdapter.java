package com.example.tendermanagementapp;

import android.content.Context;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.model.Tender;
import java.util.List;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class TenderAdapter extends RecyclerView.Adapter<TenderAdapter.TenderViewHolder> {

    private Context context;
    private List<Tender> tenderList;

    public TenderAdapter(Context context, List<Tender> tenderList) {
        this.context = context;
        this.tenderList = tenderList;
    }

    public void updateList(List<Tender> newList) {
        this.tenderList = newList;
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public TenderViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.item_tender_card, parent, false);
        return new TenderViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull TenderViewHolder holder, int position) {
        Tender tender = tenderList.get(position);

        // 1. Set Data
        holder.tvTitle.setText(tender.getTitle());
        holder.tvDescription.setText(tender.getDescription());

        // Format Date
        String rawDate = tender.getClosingDate();
        if (rawDate != null) {
            try {
                // Assuming ISO format from backend
                SimpleDateFormat inputFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
                SimpleDateFormat outputFormat = new SimpleDateFormat("MMMM dd, yyyy", Locale.US);
                Date date = inputFormat.parse(rawDate);
                holder.tvDate.setText(outputFormat.format(date));

                // Urgent Logic (within 7 days)
                long diff = date.getTime() - System.currentTimeMillis();
                long days = diff / (24 * 60 * 60 * 1000);
                if (days >= 0 && days <= 7 && "open".equalsIgnoreCase(tender.getStatus())) {
                    holder.tvUrgent.setVisibility(View.VISIBLE);
                } else {
                    holder.tvUrgent.setVisibility(View.GONE);
                }
            } catch (Exception e) {
                holder.tvDate.setText(rawDate);
                holder.tvUrgent.setVisibility(View.GONE);
            }
        }

        // 2. Status Logic
        String status = tender.getStatus();
        holder.tvStatus.setText(status != null ? status.toUpperCase() : "UNKNOWN");

        if ("open".equalsIgnoreCase(status)) {
            holder.tvStatus.setBackgroundResource(R.drawable.bg_green_gradient);
            holder.btnPlaceBid.setVisibility(View.VISIBLE);
        } else {
            holder.tvStatus.setBackgroundResource(R.drawable.bg_slate_gradient);
            holder.btnPlaceBid.setVisibility(View.GONE);
        }

        // 3. CLICK LISTENER: "Details" -> Go to Detail Page
        holder.btnItemDetails.setOnClickListener(v -> {
            Intent intent = new Intent(context, TenderDetailActivity.class);
            intent.putExtra("TENDER_ID", tender.getId());
            context.startActivity(intent);
        });

        // 4. CLICK LISTENER: "Place Bid" -> Go to Details (which handles payment check)
        holder.btnPlaceBid.setOnClickListener(v -> {
            Intent intent = new Intent(context, TenderDetailActivity.class);
            intent.putExtra("TENDER_ID", tender.getId());
            context.startActivity(intent);
        });
    }

    @Override
    public int getItemCount() {
        return tenderList.size();
    }

    public static class TenderViewHolder extends RecyclerView.ViewHolder {
        TextView tvTitle, tvDescription, tvDate, tvStatus, tvUrgent;
        Button btnItemDetails, btnPlaceBid;

        public TenderViewHolder(@NonNull View itemView) {
            super(itemView);
            tvTitle = itemView.findViewById(R.id.tvTitle);
            tvDescription = itemView.findViewById(R.id.tvDescription);
            tvDate = itemView.findViewById(R.id.tvDate);
            tvStatus = itemView.findViewById(R.id.tvStatus);
            tvUrgent = itemView.findViewById(R.id.tvUrgent);
            btnItemDetails = itemView.findViewById(R.id.btnItemDetails);
            btnPlaceBid = itemView.findViewById(R.id.btnPlaceBid);
        }
    }
}