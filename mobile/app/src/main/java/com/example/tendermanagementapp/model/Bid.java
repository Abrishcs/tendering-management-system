package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;
import java.io.Serializable;
import java.util.List;

public class Bid implements Serializable {
    @SerializedName(value = "id", alternate = { "_id" })
    private String id;

    @SerializedName("tender")
    private Tender tender;

    @SerializedName("proposedAmount")
    private double bidAmount;

    @SerializedName("proposalDocument")
    private String proposalText;

    private String status;

    @SerializedName("submittedAt")
    private String createdAt;

    // Technical Evaluation fields
    private String technicalStatus;
    private double technicalScore;
    private String technicalComments;
    private List<TechnicalDetail> technicalEvaluationDetails;

    // Financial Evaluation fields
    private double financialScore;
    private String financialComments;
    private double budgetScore;
    private double taxScore;
    private double strengthScore;

    // Overall
    private double overallScore;
    private String comments;

    // Award fields
    private String awardStatus;
    private String acceptanceDeadline;

    public static class TechnicalDetail implements Serializable {
        private String requirement;
        private String status;
        private String comments;

        public String getRequirement() {
            return requirement;
        }

        public String getStatus() {
            return status;
        }

        public String getComments() {
            return comments;
        }
    }

    public String getId() {
        return id;
    }

    public Tender getTender() {
        return tender;
    }

    public double getBidAmount() {
        return bidAmount;
    }

    public String getProposal() {
        return proposalText;
    }

    public String getStatus() {
        return status;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public String getTechnicalStatus() {
        return technicalStatus;
    }

    public double getTechnicalScore() {
        return technicalScore;
    }

    public String getTechnicalComments() {
        return technicalComments;
    }

    public List<TechnicalDetail> getTechnicalEvaluationDetails() {
        return technicalEvaluationDetails;
    }

    public double getFinancialScore() {
        return financialScore;
    }

    public String getFinancialComments() {
        return financialComments;
    }

    public double getBudgetScore() {
        return budgetScore;
    }

    public double getTaxScore() {
        return taxScore;
    }

    public double getStrengthScore() {
        return strengthScore;
    }

    public double getOverallScore() {
        return overallScore;
    }

    public String getOverallComments() {
        return comments;
    }

    public String getAwardStatus() {
        return awardStatus;
    }

    public String getAcceptanceDeadline() {
        return acceptanceDeadline;
    }
}