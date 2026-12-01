package com.example.tendermanagementapp.model;

import java.util.List;

public class DocumentListResponse {
    private boolean success;
    private List<TenderDocument> data;
    private Meta meta;

    public boolean isSuccess() {
        return success;
    }

    public List<TenderDocument> getData() {
        return data;
    }

    public Meta getMeta() {
        return meta;
    }

    public static class Meta {
        private boolean requiresPayment;
        private boolean hasPaid;

        public boolean isRequiresPayment() {
            return requiresPayment;
        }

        public boolean isHasPaid() {
            return hasPaid;
        }
    }
}
