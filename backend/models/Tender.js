const mongoose = require('mongoose');

const tenderSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  openingDate: { type: Date, required: true },
  closingDate: { type: Date, required: true },
  budget: { type: Number, required: false },
  status: { type: String, default: 'published' },
  deadlineReminderSent: { type: Boolean, default: false },
  documents: [{
    name: { type: String },
    type: { type: String },
    size: { type: String },
    url: { type: String },
    uploadDate: { type: String },
    uploadedBy: { type: String }
  }],
  financialReport: {
    summary: { type: Object },
    bidsAnalysis: { type: Array },
    submittedAt: { type: Date },
    submittedBy: { type: String },
    status: { type: String, default: 'pending' } // pending, submitted
  },
  technicalReport: {
    summary: { type: Object },
    bidsAnalysis: { type: Array },
    submittedAt: { type: Date },
    submittedBy: { type: String },
    status: { type: String, default: 'pending' } // pending, submitted
  }
}, { timestamps: true });

module.exports = mongoose.model('Tender', tenderSchema);


