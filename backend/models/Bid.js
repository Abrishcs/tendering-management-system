const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
  tender: { type: mongoose.Schema.Types.ObjectId, ref: 'Tender', required: true },
  bidderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  bidderName: { type: String, required: true },
  proposedAmount: { type: Number, required: true },
  currency: { type: String, default: 'ETB' },
  deliveryTime: { type: String }, // e.g. "30 days"
  warranty: { type: String }, // e.g. "12 months"
  paymentTerms: { type: String }, // e.g. "30_70"
  status: { type: String, enum: ['submitted', 'under_review', 'evaluated', 'awarded', 'rejected', 'under_financial_review', 'financially_approved'], default: 'submitted' },
  technicalStatus: { type: String, enum: ['pending', 'technical_pass', 'technical_fail'], default: 'pending' },
  technicalScore: { type: Number, default: 0 },
  financialScore: { type: Number, default: 0 },
  totalScore: { type: Number, default: 0 },
  technicalComments: { type: String, default: '' },
  // Financial review fields
  budgetCompliance: { type: String, enum: ['compliant', 'minor_issues', 'non_compliant', ''], default: '' },
  taxCompliance: { type: String, enum: ['compliant', 'non_compliant', ''], default: '' },
  financialStrength: { type: String, enum: ['excellent', 'strong', 'moderate', 'weak', ''], default: '' },
  budgetScore: { type: Number, default: 0 },
  taxScore: { type: Number, default: 0 },
  strengthScore: { type: Number, default: 0 },
  financialComments: { type: String, default: '' },
  evaluatedAt: { type: Date },
  complianceScore: { type: Number, default: 0 },
  qualityScore: { type: Number, default: 0 },
  deliveryScore: { type: Number, default: 0 },
  recommendation: { type: String, enum: ['pending', 'accept', 'conditional', 'reject'], default: 'pending' },
  strengths: { type: String, default: '' },
  weaknesses: { type: String, default: '' },
  risks: { type: String, default: '' },
  proposalDocument: { type: String, default: '' },
  documents: [{
    name: String,
    url: String,
    type: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],
  technicalEvaluationDetails: [{
    requirement: String,
    status: { type: String, enum: ['pass', 'fail', 'partial', 'pending'], default: 'pending' },
    comments: String
  }],
  awardStatus: { type: String, enum: ['none', 'pending_acceptance', 'accepted', 'declined', 'expired'], default: 'none' },
  acceptanceDeadline: { type: Date },
  awardedAt: { type: Date },
  respondedAt: { type: Date },
  physicalInspection: {
    status: { type: String, enum: ['pending', 'passed', 'failed'], default: 'pending' },
    inspectionDate: { type: Date },
    inspectorName: { type: String },
    comments: { type: String },
    verifiedItems: [{
      itemName: String,
      isCorrect: { type: Boolean, default: true },
      remarks: String
    }],
    hasErrors: { type: Boolean, default: false },
    errorDetails: { type: String }
  },
  submittedAt: { type: Date, default: Date.now },
  aiAnalysis: {
    aiScore: { type: Number },
    confidence: { type: Number },
    flags: [{ type: String }],
    analyzedAt: { type: Date }
  }
});

bidSchema.index({ tender: 1, bidderId: 1 });

module.exports = mongoose.model('Bid', bidSchema);


