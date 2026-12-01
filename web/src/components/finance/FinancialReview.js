import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { motion } from 'framer-motion';
import { FaFileInvoiceDollar, FaClipboardCheck, FaShieldAlt, FaChartPie, FaFileAlt } from 'react-icons/fa';
import { API_BASE_URL } from '../../config/api';

const Stat = ({ label, value, icon, color, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    style={{
      background: 'white',
      borderRadius: '12px',
      padding: '18px',
      border: '1px solid #e5e7eb',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}
  >
    <div>
      <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>{value}</div>
    </div>
    <div style={{ width: 44, height: 44, borderRadius: 10, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
      {icon}
    </div>
  </motion.div>
);

const BudgetGauge = ({ amount = 0, budget = 0 }) => {
  const pct = budget > 0 ? Math.min(100, Math.round((amount / budget) * 100)) : 0;
  const color = pct <= 100 ? '#059669' : pct <= 120 ? '#f59e0b' : '#dc2626';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, height: 10, background: '#eef2ff', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
      <div style={{ fontWeight: 700, color }}>{pct}%</div>
    </div>
  );
};

const FinancialReviewCard = ({ bid, review, financialScore, selectedTender, onReviewChange, onSubmit, loading }) => {


  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        backgroundColor: 'white',
        padding: '24px',
        borderRadius: '12px',
        boxShadow: '0 1px 8px rgba(0, 0, 0, 0.08)',
        border: '1px solid #e5e7eb',
        marginBottom: '16px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: '700', color: '#111827', margin: '0 0 6px 0' }}>
            {bid.bidderName || 'Unknown'}
          </h3>
          <div style={{ color: '#6b7280', margin: 0, fontSize: '0.9rem' }}>
            Amount: <strong>ETB {(bid.proposedAmount || 0).toLocaleString()}</strong>
          </div>
          <div style={{ color: '#6b7280', marginTop: 6, fontSize: '0.85rem' }}>
            Budget compliance
            <div style={{ marginTop: 6 }}>
              <BudgetGauge amount={bid.proposedAmount || 0} budget={selectedTender?.budget || 0} />
              {bid.proposedAmount && selectedTender?.budget && (
                <div style={{ fontSize: '0.75rem', marginTop: 4, color: bid.proposedAmount <= selectedTender.budget ? '#10b981' : '#dc2626' }}>
                  {bid.proposedAmount <= selectedTender.budget ? '✅ Within Budget' : '⚠️ Exceeds Budget'}
                </div>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <span style={{
            backgroundColor: bid.status === 'financially_approved' ? '#10b981' : bid.status === 'rejected' ? '#ef4444' : bid.status === 'under_financial_review' ? '#f59e0b' : '#6b7280',
            color: 'white', padding: '6px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600
          }}>
            {bid.status === 'financially_approved' ? 'Approved' : bid.status === 'rejected' ? 'Rejected' : bid.status === 'under_financial_review' ? 'Under Review' : bid.status || 'Pending'}
          </span>
          {financialScore > 0 && (
            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#059669' }}>
              Financial: {financialScore}/100
            </span>
          )}
        </div>
      </div>

      {/* Technical Assessment (Read-only for Finance) */}
      {(bid.technicalScore > 0 || bid.technicalStatus !== 'pending') && (
        <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: bid.technicalStatus === 'technical_pass' ? '#f0fdf4' : '#fef2f2', borderRadius: '8px', border: `1px solid ${bid.technicalStatus === 'technical_pass' ? '#bbf7d0' : '#fecaca'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: bid.technicalStatus === 'technical_pass' ? '#166534' : '#991b1b', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaClipboardCheck /> Technical Evaluation
              </h4>
              <div style={{ fontSize: '0.85rem', color: bid.technicalStatus === 'technical_pass' ? '#15803d' : '#b91c1c', fontWeight: '600' }}>
                Status: {bid.technicalStatus === 'technical_pass' ? 'PASSED' : 'FAILED'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Technical Score</div>
              <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0369a1' }}>
                {bid.technicalScore}<span style={{ fontSize: '0.85rem', color: '#64748b' }}>/100</span>
              </div>
            </div>
          </div>
          {bid.technicalEvaluationDetails && bid.technicalEvaluationDetails.length > 0 && (
            <div style={{ marginTop: '12px', display: 'grid', gap: '8px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Requirement Feedback</div>
              {bid.technicalEvaluationDetails.map((detail, dIdx) => (
                <div key={dIdx} style={{ fontSize: '0.85rem', padding: '8px', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: '6px', border: '1px solid rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '600' }}>{detail.requirement}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: detail.status === 'pass' ? '#059669' : '#dc2626', textTransform: 'uppercase' }}>{detail.status}</span>
                  </div>
                  {detail.comments && <div style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>"{detail.comments}"</div>}
                </div>
              ))}
            </div>
          )}
          {bid.technicalComments && (
            <div style={{ marginTop: '12px', fontSize: '0.85rem', color: '#475569', fontStyle: 'italic', padding: '8px', backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: '4px' }}>
              "{bid.technicalComments}"
            </div>
          )}
        </div>
      )}

      {/* Bid Documents */}
      <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#0369a1', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FaFileAlt /> Submitted Bid Documents
        </h4>
        {bid.documents && bid.documents.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
            {bid.documents.map((doc, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', backgroundColor: doc.type === 'financial_proposal' ? '#fffbeb' : 'white', borderRadius: '6px', border: '1px solid #e0f2fe', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📎</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: '600', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                  <a href={doc.url?.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url?.startsWith('/') ? '' : '/'}${doc.url}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: '#0284c7', textDecoration: 'none' }}>View Document ↗</a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>No documents attached.</div>
        )}
        {bid.proposalDocument && (
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #bae6fd' }}>
            <a href={bid.proposalDocument.startsWith('http') ? bid.proposalDocument : `${API_BASE_URL}${bid.proposalDocument.startsWith('/') ? '' : '/'}${bid.proposalDocument}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#0369a1', fontWeight: '600', textDecoration: 'none', padding: '8px 12px', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #bae6fd' }}>
              <span>📄 View Main Proposal Document</span>
              <span>↗</span>
            </a>
          </div>
        )}
      </div>



      {/* Assessment */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>
            Budget Compliance Score
          </label>
          <input
            type="number"
            value={review.budgetScore || 0}
            onChange={(e) => onReviewChange('budgetScore', e.target.value)}
            style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}
            placeholder="Enter points"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>
            Tax Compliance Score
          </label>
          <input
            type="number"
            value={review.taxScore || 0}
            onChange={(e) => onReviewChange('taxScore', e.target.value)}
            style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}
            placeholder="Enter points"
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>
            Financial Strength Score
          </label>
          <input
            type="number"
            value={review.strengthScore || 0}
            onChange={(e) => onReviewChange('strengthScore', e.target.value)}
            style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}
            placeholder="Enter points"
          />
        </div>
      </div>

      {/* Score & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FaChartPie color={financialScore >= 70 ? '#059669' : financialScore >= 50 ? '#f59e0b' : '#dc2626'} />
          <span style={{ fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>Calculated Financial Score:</span>
          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: financialScore >= 70 ? '#059669' : financialScore >= 50 ? '#f59e0b' : '#dc2626' }}>{financialScore}/100</span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {(!bid.financialScore || bid.financialScore === 0) && (
            <button
              onClick={onSubmit}
              disabled={loading}
              style={{
                backgroundColor: loading ? '#9ca3af' : '#10b981',
                color: 'white', padding: '10px 16px', border: 'none', borderRadius: 8, fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer'
              }}>
              <FaClipboardCheck style={{ marginRight: 6 }} />
              {loading ? 'Submitting...' : 'Submit Financial Review'}
            </button>
          )}
        </div>
      </div>

      {/* Comments */}
      <div style={{ marginTop: 12 }}>
        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Review Comments</label>
        <textarea value={review.comments || ''} onChange={(e) => onReviewChange('comments', e.target.value)} placeholder="Enter financial review comments..." rows={2} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.875rem', resize: 'vertical' }} />
      </div>
    </motion.div>
  );
};

const FinancialReview = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [bids, setBids] = useState([]);
  const [filter, setFilter] = useState('all');
  const [reviewData, setReviewData] = useState({});
  const [loadingTenders, setLoadingTenders] = useState(true);
  const [loadingBids, setLoadingBids] = useState(false);

  // Fetch tenders from backend on mount
  useEffect(() => {
    setLoadingTenders(true);
    const token = sessionStorage.getItem('token');
    fetch(`${API_BASE_URL}/api/tenders`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Only show tenders that are CLOSED and have a SUBMITTED technical report
          const readyTenders = data.data.filter(t =>
            (t.status === 'closed' || t.status === 'awarded') &&
            t.technicalReport?.status === 'submitted'
          );
          setTenders(readyTenders);
        }
        else setTenders([]);
        setLoadingTenders(false);
      })
      .catch(() => { setTenders([]); setLoadingTenders(false); });
  }, []);

  // When a new tender is selected, load its bids from backend
  useEffect(() => {
    if (!selectedTender) return setBids([]);
    setLoadingBids(true);
    const token = sessionStorage.getItem('token');
    fetch(`${API_BASE_URL}/api/bids`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const thisTenderBids = data.data.filter(bid => {
            const tId = bid.tender?._id || bid.tender;
            return tId === selectedTender._id;
          });
          setBids(thisTenderBids);

          // Initialize review data for each bid
          const initialReview = {};
          thisTenderBids.forEach(bid => {
            initialReview[bid._id] = {
              budgetScore: bid.budgetScore || 0,
              taxScore: bid.taxScore || 0,
              strengthScore: bid.strengthScore || 0,
              comments: bid.financialComments || bid.comments || '',
              verifiedDocs: bid.verifiedDocs || {}
            };
          });
          setReviewData(initialReview);
        } else {
          setBids([]);
        }
        setLoadingBids(false);
      })
      .catch(() => { setBids([]); setLoadingBids(false); });
  }, [selectedTender]);

  const handleTenderSelect = (tender) => {
    setSelectedTender(tender);
    setFilter('all');
  };

  const handleReviewChange = (bidId, field, value) => {
    setReviewData(prev => ({
      ...prev,
      [bidId]: {
        ...prev[bidId],
        [field]: value
      }
    }));
  };

  const calculateFinancialScore = (bidId) => {
    const review = reviewData[bidId];
    if (!review) return 0;
    const total = Number(review.budgetScore || 0) + Number(review.taxScore || 0) + Number(review.strengthScore || 0);
    // (sum / 300) * 100 = sum / 3
    return Math.round((total / 3) * 10) / 10; // Round to 1 decimal place
  };

  const submitFinancialReview = async (bidId) => {
    const review = reviewData[bidId];
    // Ensure scores are numbers, defaulting to 0 if missing
    const budgetScore = Number(review.budgetScore || 0);
    const taxScore = Number(review.taxScore || 0);
    const strengthScore = Number(review.strengthScore || 0);

    const financialScore = calculateFinancialScore(bidId);
    setLoadingBids(true);

    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/evaluations/${bidId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          financialScore,
          budgetScore,
          taxScore,
          strengthScore,
          verifiedDocs: review.verifiedDocs,
          financialComments: review.comments || '',
          comments: review.comments || '',
          status: 'financially_approved'
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Failed to submit financial review');

      setBids(prevBids => prevBids.map(bid =>
        bid._id === bidId
          ? { ...bid, financialScore, status: 'financially_approved', budgetScore, taxScore, strengthScore, financialComments: review.comments }
          : bid
      ));

      alert(`✅ Financial review submitted for ${bids.find(b => b._id === bidId)?.bidderName}\nFinancial Score: ${financialScore}/100`);
    } catch (error) {
      console.error('Error submitting financial review:', error);
      alert(`❌ Error: ${error.message || 'Failed to submit financial review'}`);
    } finally {
      setLoadingBids(false);
    }
  };

  const getStatusText = (status) => {
    const texts = {
      under_financial_review: 'Under Review',
      financially_approved: 'Approved',
      rejected: 'Rejected',
      pending: 'Pending',
      submitted: 'Submitted'
    };
    return texts[status] || status || 'pending';
  };

  const filteredBids = bids.filter(bid => {
    if (filter === 'all') return true;
    if (filter === 'pending') return bid.status === 'under_financial_review' || !bid.status;
    if (filter === 'approved') return bid.status === 'financially_approved';
    return true;
  });



  const totalPending = bids.filter(b => b.status === 'under_financial_review' || !b.status).length;
  const totalApproved = bids.filter(b => b.status === 'financially_approved').length;

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #22c55e 100%)', padding: '32px', borderRadius: '16px', boxShadow: '0 16px 40px rgba(14,165,233,0.25)', color: 'white', marginBottom: '24px' }}
      >
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 8px 0' }}>💰 Financial Review</h1>
        <p style={{ opacity: 0.95, margin: 0 }}>Verify financial documents • Validate budget compliance • Review financial evaluation</p>
      </motion.div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <Stat label="Tenders Loaded" value={tenders.length} icon={<FaFileInvoiceDollar />} color="#ffffff" delay={0.05} />
        <Stat label="Bids Pending Review" value={totalPending} icon={<FaShieldAlt />} color="#f59e0b" delay={0.1} />
        <Stat label="Financially Approved" value={totalApproved} icon={<FaClipboardCheck />} color="#10b981" delay={0.15} />
      </div>

      {selectedTender && (
        <button
          onClick={async () => {
            if (!window.confirm(`Are you sure you want to submit the consolidated financial report for "${selectedTender.title}"?`)) return;
            try {
              const token = sessionStorage.getItem('token');
              const response = await fetch(`${API_BASE_URL}/api/evaluations/financial-report/${selectedTender._id}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              const result = await response.json();
              if (result.success) alert('✅ Financial Report submitted successfully!');
              else alert('❌ Failed to submit report: ' + result.message);
            } catch (err) {
              console.error('Error submitting report:', err);
              alert('❌ Error submitting report');
            }
          }}
          style={{ backgroundColor: '#2563eb', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}
        >
          <FaFileAlt /> Submit Report to Committee
        </button>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        {/* Tender List */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 16px 0' }}>Tenders for Financial Review</h2>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 8px rgba(0,0,0,0.08)', maxHeight: '600px', overflowY: 'auto' }}>
            {loadingTenders ? (
              <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px 0' }}>Loading tenders…</div>
            ) : tenders.length > 0 ? (
              tenders.map(tender => (
                <div
                  key={tender._id}
                  style={{ backgroundColor: selectedTender?._id === tender._id ? '#eff6ff' : 'white', padding: '16px', borderRadius: '6px', border: selectedTender?._id === tender._id ? '2px solid #2563eb' : '1px solid #e5e7eb', marginBottom: '12px', cursor: 'pointer' }}
                  onClick={() => handleTenderSelect(tender)}
                >
                  <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>{tender.title}</h4>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    <div><strong>Budget:</strong> ETB {(tender.budget || 0).toLocaleString()}</div>
                    <div><strong>Status:</strong> {getStatusText(tender.status)}</div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px 0' }}>No tenders available.</div>
            )}
          </div>
        </div>

        {/* Financial Review Section */}
        <div>
          {selectedTender ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: 0 }}>Financial Review: {selectedTender.title}</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['all', 'pending', 'approved'].map(s => (
                    <button key={s} onClick={() => setFilter(s)} style={{ backgroundColor: filter === s ? '#2563eb' : 'white', color: filter === s ? 'white' : '#374151', padding: '6px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer', textTransform: 'capitalize' }}>{s}</button>
                  ))}
                </div>
              </div>

              {loadingBids ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px' }}>Loading bids…</div>
              ) : filteredBids.length === 0 ? (
                <div style={{ backgroundColor: 'white', padding: '48px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151' }}>No bids to review</h3>
                </div>
              ) : (
                <div>
                  {filteredBids.map(bid => (
                    <FinancialReviewCard
                      key={bid._id}
                      bid={bid}
                      review={reviewData[bid._id] || {}}
                      financialScore={calculateFinancialScore(bid._id)}
                      selectedTender={selectedTender}
                      onReviewChange={(field, value) => handleReviewChange(bid._id, field, value)}
                      onSubmit={() => submitFinancialReview(bid._id)}
                      loading={loadingBids}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ backgroundColor: 'white', padding: '48px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151' }}>Select a Tender</h3>
              <p style={{ color: '#6b7280' }}>Choose a tender from the list to start financial review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinancialReview;

