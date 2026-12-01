package com.example.tendermanagementapp;

import android.content.Context;
import android.graphics.Color;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.example.tendermanagementapp.model.User;
import com.google.android.material.button.MaterialButton;
import java.util.ArrayList;
import java.util.List;

public class EmployeeAdapter extends RecyclerView.Adapter<EmployeeAdapter.ViewHolder> {

    private List<User> employees;
    private List<User> filteredList;
    private Context context;
    private OnEmployeeStatusToggleListener listener;

    public interface OnEmployeeStatusToggleListener {
        void onStatusToggle(User user);
    }

    public EmployeeAdapter(Context context, List<User> employees, OnEmployeeStatusToggleListener listener) {
        this.context = context;
        this.employees = employees;
        this.filteredList = new ArrayList<>(employees);
        this.listener = listener;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.item_employee, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        User employee = filteredList.get(position);

        String fullName = employee.getProfile() != null ? employee.getProfile().getFullName() : employee.getUsername();
        holder.tvName.setText(fullName);
        holder.tvEmail.setText(employee.getEmail());

        String role = employee.getRole();
        holder.tvRoleBadge.setText(role.replace("_", " ").toUpperCase());
        setRoleStyles(holder, role);

        String status = employee.getStatus();
        holder.tvStatusBadge.setText(status.toUpperCase());
        setStatusStyles(holder, status);

        String dept = employee.getProfile() != null ? employee.getProfile().getDepartment() : "N/A";
        String company = employee.getProfile() != null ? employee.getProfile().getCompany() : "N/A";
        holder.tvDeptCompany.setText(dept + " • " + company);

        String date = employee.getRegisteredAt() != null ? employee.getRegisteredAt()
                : (employee.getCreatedAt() != null ? employee.getCreatedAt() : "N/A");
        if (date.length() > 10)
            date = date.substring(0, 10);
        holder.tvRegisteredDate.setText("Registered: " + date);

        boolean isActive = "active".equalsIgnoreCase(status) || "approved".equalsIgnoreCase(status);
        holder.btnToggle.setText(isActive ? "Deactivate" : "Activate");
        holder.btnToggle.setTextColor(isActive ? Color.parseColor("#EF4444") : Color.parseColor("#10B981"));
        holder.btnToggle
                .setStrokeColorResource(isActive ? android.R.color.holo_red_light : android.R.color.holo_green_light);

        holder.btnToggle.setOnClickListener(v -> listener.onStatusToggle(employee));
    }

    private void setRoleStyles(ViewHolder holder, String role) {
        String icon = "👤";
        int color = Color.parseColor("#64748B");

        switch (role) {
            case "purchasing_officer":
                icon = "📝";
                color = Color.parseColor("#059669");
                break;
            case "finance_officer":
                icon = "💰";
                color = Color.parseColor("#D97706");
                break;
            case "tender_committee":
                icon = "⭐";
                color = Color.parseColor("#7C3AED");
                break;
            case "technical_evaluator":
                icon = "🔧";
                color = Color.parseColor("#0369A1");
                break;
            case "admin":
                icon = "👑";
                color = Color.parseColor("#DC2626");
                break;
        }

        holder.tvRoleIcon.setText(icon);
        holder.tvRoleBadge.setBackgroundColor(color);
    }

    private void setStatusStyles(ViewHolder holder, String status) {
        if ("active".equalsIgnoreCase(status) || "approved".equalsIgnoreCase(status)) {
            holder.tvStatusBadge.setBackgroundColor(Color.parseColor("#10B981"));
        } else {
            holder.tvStatusBadge.setBackgroundColor(Color.parseColor("#64748B"));
        }
    }

    @Override
    public int getItemCount() {
        return filteredList.size();
    }

    public void filter(String query, String role) {
        filteredList.clear();
        for (User emp : employees) {
            boolean matchesSearch = query.isEmpty() ||
                    emp.getEmail().toLowerCase().contains(query.toLowerCase()) ||
                    (emp.getProfile() != null
                            && emp.getProfile().getFullName().toLowerCase().contains(query.toLowerCase()));

            boolean matchesRole = role.equals("All Roles") || emp.getRole().equalsIgnoreCase(role.replace(" ", "_"));

            if (matchesSearch && matchesRole) {
                filteredList.add(emp);
            }
        }
        notifyDataSetChanged();
    }

    public void updateList(List<User> newList) {
        this.employees = newList;
        this.filteredList = new ArrayList<>(newList);
        notifyDataSetChanged();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        TextView tvName, tvEmail, tvRoleIcon, tvRoleBadge, tvStatusBadge, tvDeptCompany, tvRegisteredDate;
        MaterialButton btnToggle;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            tvName = itemView.findViewById(R.id.tvEmployeeName);
            tvEmail = itemView.findViewById(R.id.tvEmployeeEmail);
            tvRoleIcon = itemView.findViewById(R.id.tvRoleIcon);
            tvRoleBadge = itemView.findViewById(R.id.tvRoleBadge);
            tvStatusBadge = itemView.findViewById(R.id.tvStatusBadge);
            tvDeptCompany = itemView.findViewById(R.id.tvDeptCompany);
            tvRegisteredDate = itemView.findViewById(R.id.tvRegisteredDate);
            btnToggle = itemView.findViewById(R.id.btnToggleStatus);
        }
    }
}
