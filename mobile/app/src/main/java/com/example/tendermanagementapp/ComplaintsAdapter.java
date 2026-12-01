package com.example.tendermanagementapp;

import android.graphics.Color;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.model.Complaint;
import java.util.List;

public class ComplaintsAdapter extends RecyclerView.Adapter<ComplaintsAdapter.ViewHolder> {

    private List<Complaint> complaints;

    public ComplaintsAdapter(List<Complaint> complaints) {
        this.complaints = complaints;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_complaint, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        Complaint complaint = complaints.get(position);
        holder.tvSubject.setText(complaint.getSubject());
        holder.tvDescription.setText(complaint.getDescription());

        String category = complaint.getCategory() != null ? complaint.getCategory().replace("_", " ").toUpperCase()
                : "GENERAL";
        String date = complaint.getSubmittedAt() != null ? complaint.getSubmittedAt().split("T")[0] : "";
        holder.tvCategoryDate.setText(category + " • " + date);

        String status = complaint.getStatus() != null ? complaint.getStatus().toUpperCase() : "PENDING";
        holder.tvStatus.setText(status);

        // Status colors
        int color;
        switch (status) {
            case "PENDING":
                color = Color.parseColor("#F59E0B");
                break;
            case "UNDER_REVIEW":
                color = Color.parseColor("#3B82F6");
                break;
            case "RESOLVED":
                color = Color.parseColor("#10B981");
                break;
            case "REJECTED":
                color = Color.parseColor("#EF4444");
                break;
            default:
                color = Color.parseColor("#64748B");
        }
        holder.tvStatus.getBackground().setTint(color);

        if (complaint.getAdminResponse() != null && !complaint.getAdminResponse().isEmpty()) {
            holder.layoutResponse.setVisibility(View.VISIBLE);
            holder.tvAdminResponse.setText(complaint.getAdminResponse());
            String respDate = complaint.getRespondedAt() != null ? complaint.getRespondedAt().split("T")[0] : "";
            holder.tvRespondedAt.setText("Responded: " + respDate);
        } else {
            holder.layoutResponse.setVisibility(View.GONE);
        }
    }

    @Override
    public int getItemCount() {
        return complaints.size();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        TextView tvSubject, tvStatus, tvCategoryDate, tvDescription, tvAdminResponse, tvRespondedAt;
        LinearLayout layoutResponse;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            tvSubject = itemView.findViewById(R.id.tvSubject);
            tvStatus = itemView.findViewById(R.id.tvStatus);
            tvCategoryDate = itemView.findViewById(R.id.tvCategoryDate);
            tvDescription = itemView.findViewById(R.id.tvDescription);
            tvAdminResponse = itemView.findViewById(R.id.tvAdminResponse);
            tvRespondedAt = itemView.findViewById(R.id.tvRespondedAt);
            layoutResponse = itemView.findViewById(R.id.layoutResponse);
        }
    }
}
