package com.example.tendermanagementapp;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.model.Payment;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class PaymentAdapter extends RecyclerView.Adapter<PaymentAdapter.PaymentViewHolder> {

    private Context context;
    private List<Payment> paymentList;

    public PaymentAdapter(Context context, List<Payment> paymentList) {
        this.context = context;
        this.paymentList = paymentList;
    }

    @NonNull
    @Override
    public PaymentViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.item_payment, parent, false);
        return new PaymentViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull PaymentViewHolder holder, int position) {
        Payment payment = paymentList.get(position);

        String purpose = payment.getPurpose() != null ? payment.getPurpose().replace("_", " ") : "PAYMENT";
        holder.tvPurpose.setText(purpose.toUpperCase());
        holder.tvAmount.setText("ETB " + String.format("%,.2f", payment.getAmount()));

        holder.tvTender.setText("Tender ID: " + (payment.getTenderId() != null ? payment.getTenderId() : "-"));

        String method = payment.getPaymentMethod() != null ? payment.getPaymentMethod().replace("_", " ") : "-";
        holder.tvMethod.setText("Method: " + method.toUpperCase());

        // Date Formatting
        String rawDate = payment.getSubmittedAt();
        if (rawDate != null) {
            try {
                SimpleDateFormat inputFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
                SimpleDateFormat outputFormat = new SimpleDateFormat("MMM dd, yyyy", Locale.US);
                Date date = inputFormat.parse(rawDate);
                holder.tvDate.setText(outputFormat.format(date));
            } catch (Exception e) {
                holder.tvDate.setText(rawDate);
            }
        }

        String status = payment.getStatus();
        holder.tvStatus.setText(status != null ? status.toUpperCase() : "PENDING");

        // Status Styling
        if ("approved".equalsIgnoreCase(status) || "completed".equalsIgnoreCase(status)) {
            holder.tvStatus.setBackgroundResource(R.drawable.bg_green_gradient);
            holder.tvStatus.setTextColor(context.getResources().getColor(R.color.white));
        } else if ("rejected".equalsIgnoreCase(status)) {
            holder.tvStatus.setBackgroundResource(R.drawable.bg_btn_outline_red);
            holder.tvStatus.setTextColor(context.getResources().getColor(R.color.red_600));
        } else {
            holder.tvStatus.setBackgroundResource(R.drawable.bg_slate_gradient);
            holder.tvStatus.setTextColor(context.getResources().getColor(R.color.white));
        }
    }

    @Override
    public int getItemCount() {
        return paymentList.size();
    }

    public static class PaymentViewHolder extends RecyclerView.ViewHolder {
        TextView tvPurpose, tvAmount, tvDate, tvStatus, tvTender, tvMethod;

        public PaymentViewHolder(@NonNull View itemView) {
            super(itemView);
            tvPurpose = itemView.findViewById(R.id.tvPurpose);
            tvAmount = itemView.findViewById(R.id.tvAmount);
            tvTender = itemView.findViewById(R.id.tvTender);
            tvMethod = itemView.findViewById(R.id.tvMethod);
            tvDate = itemView.findViewById(R.id.tvDate);
            tvStatus = itemView.findViewById(R.id.tvStatus);
        }
    }
}
