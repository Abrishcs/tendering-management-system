package com.example.tendermanagementapp.model;

import java.util.List;

public class BidRequest {
    private String tender;
    private String bidderId;
    private String bidderName;
    private double proposedAmount;
    private String proposalDocument; // Technical Proposal URL
    private String deliveryTime;
    private String warranty;
    private String paymentTerms;
    private List<BidDocument> documents;

    public BidRequest(String tenderId, double amount, String technicalProposalUrl) {
        this.tender = tenderId;
        this.proposedAmount = amount;
        this.proposalDocument = technicalProposalUrl;
    }

    public String getTender() {
        return tender;
    }

    public void setTender(String tender) {
        this.tender = tender;
    }

    public String getBidderId() {
        return bidderId;
    }

    public void setBidderId(String bidderId) {
        this.bidderId = bidderId;
    }

    public String getBidderName() {
        return bidderName;
    }

    public void setBidderName(String bidderName) {
        this.bidderName = bidderName;
    }

    public double getProposedAmount() {
        return proposedAmount;
    }

    public void setProposedAmount(double proposedAmount) {
        this.proposedAmount = proposedAmount;
    }

    public String getProposalDocument() {
        return proposalDocument;
    }

    public void setProposalDocument(String proposalDocument) {
        this.proposalDocument = proposalDocument;
    }

    public String getDeliveryTime() {
        return deliveryTime;
    }

    public void setDeliveryTime(String deliveryTime) {
        this.deliveryTime = deliveryTime;
    }

    public String getWarranty() {
        return warranty;
    }

    public void setWarranty(String warranty) {
        this.warranty = warranty;
    }

    public String getPaymentTerms() {
        return paymentTerms;
    }

    public void setPaymentTerms(String paymentTerms) {
        this.paymentTerms = paymentTerms;
    }

    public List<BidDocument> getDocuments() {
        return documents;
    }

    public void setDocuments(List<BidDocument> documents) {
        this.documents = documents;
    }

    public static class BidDocument {
        private String name;
        private String url;
        private String type;

        public BidDocument(String name, String url, String type) {
            this.name = name;
            this.url = url;
            this.type = type;
        }
    }
}