package com.example.tendermanagementapp;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.example.tendermanagementapp.model.TenderDocument;

import java.util.List;

public class DocumentAdapter extends RecyclerView.Adapter<DocumentAdapter.ViewHolder> {

    private Context context;
    private List<TenderDocument> documents;

    public DocumentAdapter(Context context, List<TenderDocument> documents) {
        this.context = context;
        this.documents = documents;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.item_document, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        TenderDocument doc = documents.get(position);
        holder.tvName.setText(doc.getName());

        long sizeBytes = 0;
        try {
            sizeBytes = Long.parseLong(doc.getSize());
        } catch (NumberFormatException e) {
            sizeBytes = 0;
        }

        String sizeText = (sizeBytes / 1024) + " KB • PDF Document";
        holder.tvSize.setText(sizeText);

        if (doc.isLocked()) {
            holder.btnDownload.setText("🔒 Locked");
            holder.btnDownload.setBackgroundResource(R.drawable.bg_btn_outline_slate);
            holder.btnDownload.setAlpha(0.6f);
            holder.tvIcon.setText("🔒");
            holder.tvIcon.setBackgroundResource(R.drawable.bg_icon_circle_red);
        } else {
            holder.btnDownload.setText("📥 Download");
            holder.btnDownload.setBackgroundResource(R.drawable.bg_btn_outline_slate);
            holder.btnDownload.setAlpha(1.0f);
            holder.tvIcon.setText("📄");
            holder.tvIcon.setBackgroundResource(R.drawable.bg_icon_circle_blue);
        }

        holder.btnDownload.setOnClickListener(v -> {
            if (context instanceof DocumentListActivity) {
                ((DocumentListActivity) context).downloadDocument(doc);
            }
        });
    }

    @Override
    public int getItemCount() {
        return documents.size();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        TextView tvName, tvSize, tvIcon;
        Button btnDownload;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            tvName = itemView.findViewById(R.id.tvDocName);
            tvSize = itemView.findViewById(R.id.tvDocSize);
            tvIcon = itemView.findViewById(R.id.tvIcon);
            btnDownload = itemView.findViewById(R.id.btnDownload);
        }
    }
}
