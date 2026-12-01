# Technical and Financial Report Flow to Tender Committee

## How It Works:

### 1. **Technical Evaluator → Tender Committee**

**Technical Evaluator's Work:**
- Technical Evaluator reviews each bid (physical inspection, compliance check)
- For each bid, they assign:
  - **Technical Score** (0-100)
  - **Technical Status** (Pass/Fail)
  - **Condition rating** (Excellent, Good, Fair, Poor)
  - **Compliance** (Compliant, Non-Compliant)

**Current Implementation:**
- Individual bid evaluations are saved to the database via `/api/evaluations/:bidId`
- Each bid is updated with `technicalScore` and `technicalStatus`

**What I Just Added:**
- **New endpoint:** `POST /api/tenders/:id/technical-report`
- **Purpose:** Allows Technical Evaluator to submit a consolidated technical report
- **What it contains:**
  - Summary (total bids evaluated, pass/fail rate, avg technical score)
  - Individual bid analysis
  - Submitter name and timestamp

**How Committee Sees It:**
- The technical report is stored in the `tender.technicalReport` field
- Committee Dashboard will display:
  - 🔧 "Technical Report Available" section
  - Summary metrics: Total Evaluated, Pass Rate, Average Technical Score
  - Individual bid technical status

---

### 2. **Finance Officer → Tender Committee**

**Finance Officer's Work:**
- Reviews financial documents (Tax clearance, financial statements, bank statements)
- Checks budget compliance
- Assigns:
  - **Financial Score** (0-100)
  - **Budget Compliance** (Compliant, Minor Issues, Non-Compliant)
  - **Tax Compliance** (Compliant/Non-Compliant)
  - **Financial Strength** (Excellent, Strong, Moderate, Weak)

**Current Implementation:**
- Individual bid financial reviews are saved via `/api/evaluations/:bidId`
- Finance Officer can generate a **Financial Report** showing:
  - Budget variance
  - Average bid amount
  - Lowest/highest bids
  - Financial compliance summary

**How to Send Report:**
1. Finance Officer goes to **"Financial Reports"** page
2. Selects a tender
3. Clicks **"Generate Report"**
4. Reviews the analysis
5. Clicks **"Submit to Committee"** button
   - This calls `POST /api/tenders/:id/financial-report`
   - Stores the report in `tender.financialReport`
   - Sends notification to all Tender Committee members

**How Committee Sees It:**
- Committee Dashboard displays:
  - 📊 "Financial Report Available" section (blue highlight)
  - Key metrics in 4 boxes:
    - Total Bids
    - Avg Bid Amount
    - Budget Variance %
    - Lowest Bid
  - Submitter name and timestamp

---

### 3. **Tender Committee Dashboard View**

**What the Committee Sees:**
When they open the **Committee Dashboard**, for each tender they see:

1. **Basic Tender Info** (title, budget, closing date, status)

2. **Financial Report Section** (if submitted)
   - Blue highlighted box
   - 4 metric cards showing financial summary
   - "Submitted by [Name] on [Date]"

3. **Technical Report Section** (if submitted - TO BE ADDED)
   - Green highlighted box
   - Technical summary metrics
   - "Submitted by [Name] on [Date]"

4. **Bids List**
   - All submitted bids with their amounts, status
   - "Evaluate" button for each bid

**During Evaluation:**
When committee clicks "Evaluate" on a bid, they see:
- Technical Score (from Technical Evaluator)
- Financial Score (from Finance Officer)
- All uploaded documents
- Space to add their own committee evaluation scores

---

## Next Steps (What Needs to be Done):

1. ✅ Backend: Add `technicalReport` field to Tender model
2. ✅ Backend: Add `POST /:id/technical-report` endpoint
3. ⏳ Frontend: Add "Submit Report to Committee" in Technical Dashboard
4. ⏳ Frontend: Display Technical Report in Committee Dashboard (similar to Financial Report)

