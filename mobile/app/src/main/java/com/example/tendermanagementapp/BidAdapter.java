package com.example.tendermanagementapp;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

// --- THE FIX IS HERE: Using the correct folder 'model' ---
import com.example.tendermanagementapp.model.Bid;

import java.util.Collections;
import java.util.List;

public class BidAdapter extends RecyclerView.Adapter<BidAdapter.BidViewHolder> {

    private List<Bid> bidList = Collections.emptyList();

    public void setBidList(List<Bid> bidList) {
        this.bidList = bidList;
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public BidViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        // Using a standard Android layout to avoid layout errors for now
        View view = LayoutInflater.from(parent.getContext()).inflate(android.R.layout.simple_list_item_2, parent, false);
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

    static class BidViewHolder extends RecyclerView.ViewHolder {
        TextView text1, text2;

        public BidViewHolder(@NonNull View itemView) {
            super(itemView);
            text1 = itemView.findViewById(android.R.id.text1);
            text2 = itemView.findViewById(android.R.id.text2);
        }

        public void bind(Bid bid) {
            // Displaying basic info
            text1.setText("Bid Amount: " + bid.getBidAmount());
            text2.setText("Status: " + bid.getStatus());
        }
    }
}