const { GoogleGenerativeAI } = require("@google/generative-ai");
const axios = require('axios');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

const AIService = {
    /**
     * Extracts text from a document (PDF or DOCX).
     * Tries to read from local filesystem first, then falls back to URL.
     */
    extractText: async (url) => {
        try {
            console.log('[AI AUDITOR] extractText called with URL:', url);
            let buffer;
            // Handle both full URLs and relative paths
            const filename = url.split('/').pop();
            const localPath = path.join(__dirname, '..', 'uploads', filename);
            console.log('[AI AUDITOR] Resolved filename:', filename);
            console.log('[AI AUDITOR] Resolved localPath:', localPath);

            if (fs.existsSync(localPath)) {
                console.log('[AI AUDITOR] File found locally. Reading...');
                buffer = fs.readFileSync(localPath);
            } else {
                console.log('[AI AUDITOR] File NOT found locally. Fetching from URL...');
                const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 5000 });
                buffer = Buffer.from(response.data);
            }

            const ext = filename.split('.').pop().toLowerCase();
            console.log('[AI AUDITOR] File extension:', ext);
            let text = '';

            if (ext === 'pdf') {
                const data = await pdf(buffer);
                text = data.text;
            } else if (ext === 'docx' || ext === 'doc') {
                const data = await mammoth.extractRawText({ buffer });
                text = data.value;
            } else {
                console.warn('[AI AUDITOR] Unsupported file type:', ext);
                return null;
            }

            console.log(`[AI AUDITOR] Successfully extracted ${text.length} characters.`);
            return text.substring(0, 7000);
        } catch (error) {
            console.error('[AI AUDITOR] Extraction Error:', error.message);
            return null;
        }
    },

    /**
     * Analyzes a bid by comparing the Bidder's Proposal against the University's Tender Requirements.
     */
    analyzeBid: async (bid, evaluationData) => {
        console.log('[AI AUDITOR] Starting Technical Analysis for bid:', bid._id);

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey || apiKey === 'your_gemini_api_key_here') {
            console.warn('[AI AUDITOR] No Gemini API Key found. Using Mock Logic.');
            return AIService.mockAnalyze(bid, evaluationData);
        }

        try {
            const genAI = new GoogleGenerativeAI(apiKey);
            // Using gemini-2.5-flash as confirmed available in 2026
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

            // 1. Extract Bidder's Technical Proposal
            let bidderProposalText = "";
            const techDoc = bid.documents?.find(d => d.type === 'technical_proposal') ||
                (bid.proposalDocument ? { url: bid.proposalDocument } : null);

            if (techDoc && techDoc.url) {
                console.log('[AI AUDITOR] Processing Technical Proposal:', techDoc.url);
                bidderProposalText = await AIService.extractText(techDoc.url) || "";
            }

            // 2. Extract University's Tender Requirements
            let tenderRequirementsText = bid.tender?.description || "No detailed description provided.";
            const tenderDoc = bid.tender?.documents?.find(d => d.type === 'technical_specification' || d.name?.toLowerCase().includes('requirement'));

            if (tenderDoc && tenderDoc.url) {
                console.log('[AI AUDITOR] Processing Tender Requirements:', tenderDoc.url);
                const extracted = await AIService.extractText(tenderDoc.url);
                if (extracted) tenderRequirementsText = extracted;
            }

            // 3. Construct Technical-Only Prompt
            const currentDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            const prompt = `
                You are an expert Technical Auditor for a University Tendering System.
                Today's Date: ${currentDate}
                Your task is to compare the UNIVERSITY'S TECHNICAL REQUIREMENTS with the BIDDER'S TECHNICAL PROPOSAL.

                CRITICAL RULE: DO NOT mention budget, price, or financial amounts. Focus ONLY on technical specifications, quality, and compliance.
                
                UNIVERSITY TECHNICAL REQUIREMENTS:
                """
                ${tenderRequirementsText}
                """

                BIDDER'S TECHNICAL PROPOSAL:
                """
                ${bidderProposalText || "WARNING: No text could be extracted from the bidder's technical proposal file. Please evaluate based on the fact that a file was submitted but its contents are unreadable or empty."}
                """

                EVALUATOR'S TECHNICAL INPUT:
                - Technical Score: ${evaluationData.technicalScore}/100
                - Technical Comments: "${evaluationData.technicalComments}"

                TASK:
                1. Does the Bidder's Proposal technically meet the University's Requirements? (Check specs, quantities, and quality).
                2. Is the Evaluator's technical score fair based on the technical content?
                3. Identify "Technical Red Flags" (e.g., missing specs, generic proposal, or high score for poor technical quality).
                4. Provide a confidence score (0.0 to 1.0).

                SCORING RATIONALE (RATIONAL AUDIT):
                - NEVER give 0/100. The minimum score for any submitted bid is 10/100 to acknowledge the submission effort.
                - If the proposal is empty or unreadable, give a score between 10-15/100.
                - If the proposal is present but fails major requirements, give a score between 20-40/100.
                - If the proposal is good but has minor issues, give 70-85/100.
                - Only give 90+ for exceptional, fully compliant proposals.
                - Be a rational human-like auditor.

                RETURN JSON ONLY:
                {
                    "aiScore": number (your independent technical score, 10-100),
                    "confidence": number (0.0 to 1.0),
                    "flags": ["string", "string"],
                    "summary": "Detailed technical comparison of how the proposal meets or fails the requirements."
                }
            `;

            console.log('[AI AUDITOR] Requesting Gemini Analysis...');
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            const jsonStr = text.replace(/```json|```/g, "").trim();
            const aiAnalysis = JSON.parse(jsonStr);

            // Ensure minimum score of 10
            if (aiAnalysis.aiScore < 10) aiAnalysis.aiScore = 10;

            return {
                ...aiAnalysis,
                analyzedAt: new Date(),
                method: 'Gemini AI (Deep Document Audit)'
            };

        } catch (error) {
            console.error('[AI AUDITOR] Gemini API Error:', error.message);
            return AIService.mockAnalyze(bid, evaluationData);
        }
    },

    mockAnalyze: (bid, evaluationData) => {
        const flags = [];
        let confidence = 0.95;
        let aiScore = Math.max(10, evaluationData.technicalScore || 10);

        const hasDocuments = bid.documents && bid.documents.length > 0;
        if (aiScore > 80 && !hasDocuments) {
            flags.push('High score awarded despite missing technical documents.');
            confidence -= 0.2;
            aiScore = 40; // Rational adjustment
        }

        return {
            aiScore: aiScore,
            confidence: parseFloat(confidence.toFixed(2)),
            flags: flags,
            summary: "Technical analysis performed using rational rule-based logic (Minimum score 10 applied).",
            analyzedAt: new Date(),
            method: 'Mock Logic (Technical)'
        };
    }
};

module.exports = AIService;
