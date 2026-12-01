package com.example.tendermanagementapp.model;

public class TelebirrResponse {
    private boolean success;
    private String message;
    private TelebirrData data;

    public boolean isSuccess() {
        return success;
    }

    public String getMessage() {
        return message;
    }

    public TelebirrData getData() {
        return data;
    }

    public static class TelebirrData {
        private String paymentUrl;
        private String outTradeNo;
        private double amount;

        public String getPaymentUrl() {
            return paymentUrl;
        }

        public String getOutTradeNo() {
            return outTradeNo;
        }

        public double getAmount() {
            return amount;
        }
    }
}
