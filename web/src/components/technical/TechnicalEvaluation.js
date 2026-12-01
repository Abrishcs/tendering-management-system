import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { API_BASE_URL } from '../../config/api';

const TechnicalEvaluation = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const bidIdParam = searchParams.get('bidId');
  const [inspectionTasks, setInspectionTasks] = useState([]);
  const [readyForReport, setReadyForReport] = useState([]);
  const [allBids, setAllBids] = useState([]);
  const [awardedBids, setAwardedBids] = useState([]);
  const [activeTab, setActiveTab] = useState('evaluation'); // 'evaluation' or 'physical'
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedAwardedBid, setSelectedAwardedBid] = useState(null);
  const [evaluationData, setEvaluationData] = useState({});
  const [physicalInspectionData, setPhysicalInspectionData] = useState({
    status: 'passed',
    comments: '',
    hasErrors: false,
    errorDetails: '',
    verifiedItems: []
  });
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const fetchBids = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const [bidsRes, tendersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/bids`, { headers }),
        fetch(`${API_BASE_URL}/api/tenders`, { headers })
      ]);

      const bidsJson = await bidsRes.json();
      const tendersJson = await tendersRes.json();

      if (bidsJson.success && tendersJson.success) {
        const bidsData = bidsJson.data || [];
        const allTenders = tendersJson.data || [];
        setAllBids(bidsData);

        const pendingBids = bidsData
          .filter(bid => (bid.status === 'submitted' || bid.status === 'under_review') && (!bid.technicalScore || bid.technicalScore === 0))
          .map(bid => {
            const tender = allTenders.find(t => t._id === (bid.tender?._id || bid.tender));
            return {
              id: bid._id,
              bidId: bid._id,
              tenderTitle: tender?.title || 'Unknown Tender',
              tenderId: tender?._id || bid.tender,
              bidderName: bid.bidderName || 'Unknown Bidder',
              proposedAmount: bid.proposedAmount || 0,
              currency: bid.currency || 'ETB',
              deliveryDate: tender?.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A',
              inspectionDate: new Date().toLocaleDateString(),
              location: "WSU Main Campus",
              items: [
                {
                  id: 1,
                  name: tender?.category || "Item",
                  specification: tender?.description || "No specification provided",
                  quantity: 1,
                  deliveredQuantity: 1,
                  condition: "pending",
                  compliance: "pending"
                }
              ],
              status: bid.status,
              technicalScore: bid.technicalScore || 0
            };
          });

        setInspectionTasks(pendingBids);

        const awarded = bidsData
          .filter(bid => bid.status === 'awarded')
          .map(bid => {
            const tender = allTenders.find(t => t._id === (bid.tender?._id || bid.tender));
            return {
              ...bid,
              tenderTitle: tender?.title || 'Unknown Tender',
              tenderId: tender?._id || bid.tender
            };
          });
        setAwardedBids(awarded);

        const readyTenders = allTenders.filter(tender => {
          if (tender.status !== 'closed') return false;
          if (tender.technicalReport?.status === 'submitted') return false;

          const tenderBids = bidsData.filter(b => (b.tender?._id || b.tender) === tender._id);
          if (tenderBids.length === 0) return false;

          const allEvaluated = tenderBids.every(b => b.technicalStatus && b.technicalStatus !== 'pending');
          return allEvaluated;
        });

        setReadyForReport(readyTenders);
      }
    } catch (error) {
      console.error('Error fetching bids for evaluation:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBids();
  }, []);

  useEffect(() => {
    if (bidIdParam && inspectionTasks.length > 0 && !selectedTask) {
      const task = inspectionTasks.find(t => t.id === bidIdParam);
      if (task) {
        handleInspectionStart(task.id);
      }
    }
  }, [inspectionTasks, bidIdParam]);

  const fetchTenderDocuments = async (tenderId, bidId) => {
    setLoadingDocuments(true);
    try {
      const token = sessionStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const [tenderDocsRes, bidRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/tenders/${tenderId}/documents`, { headers }),
        fetch(`${API_BASE_URL}/api/evaluations/${bidId}`, { headers })
      ]);

      const tenderDocsJson = await tenderDocsRes.json();
      const bidJson = await bidRes.json();

      let allDocs = [];
      if (tenderDocsJson.success) {
        allDocs = [...(tenderDocsJson.data || [])];
      }

      if (bidJson.success && bidJson.data) {
        const bid = bidJson.data;

        if (bid.documents && Array.isArray(bid.documents)) {
          bid.documents.forEach((doc) => {
            if (doc.type === 'financial_proposal') return;
            let friendlyName = doc.name;
            if (doc.type === 'technical_proposal') friendlyName = 'Technical Proposal';
            if (doc.type === 'tax_clearance') friendlyName = 'Tax Clearance';

            allDocs.push({
              name: friendlyName,
              url: doc.url,
              type: 'Bidder Document',
              isBidderDoc: true,
              docType: doc.type
            });
          });
        }

        if (bid.proposalDocument && !allDocs.some(d => d.url === bid.proposalDocument)) {
          allDocs.push({
            name: 'Technical Proposal (Main)',
            url: bid.proposalDocument,
            type: 'Bidder Document',
            isBidderDoc: true,
            docType: 'technical_proposal'
          });
        }
      }

      setDocuments(allDocs);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setDocuments([]);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const handleInspectionStart = (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    setSelectedTask(task);
    setEvaluationData({
      ...evaluationData,
      [taskId]: {
        inspectionDate: new Date().toISOString().split('T')[0],
        inspector: user?.profile?.fullName,
        technicalStatus: 'pending',
        technicalScore: 0,
        technicalComments: '',
        technicalEvaluationDetails: []
      }
    });

    if (task.tenderId && task.bidId) {
      fetchTenderDocuments(task.tenderId, task.bidId);
    }
    setAiInsights(null); // Reset insights when starting new evaluation
  };

  const fetchAIInsights = async (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    if (!task) return;

    setLoadingInsights(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/evaluations/insights/${task.bidId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          technicalScore: evaluationData[taskId]?.technicalScore || 0,
          technicalStatus: evaluationData[taskId]?.technicalStatus || 'pending',
          technicalComments: evaluationData[taskId]?.technicalComments || ''
        })
      });

      const result = await response.json();
      if (result.success) {
        setAiInsights(result.data);
      } else {
        alert('❌ AI Insight Error: ' + result.message);
      }
    } catch (error) {
      console.error('Error fetching AI insights:', error);
    } finally {
      setLoadingInsights(false);
    }
  };

  const handlePhysicalInspectionStart = (bid) => {
    setSelectedAwardedBid(bid);
    setPhysicalInspectionData({
      status: bid.physicalInspection?.status || 'passed',
      comments: bid.physicalInspection?.comments || '',
      hasErrors: bid.physicalInspection?.hasErrors || false,
      errorDetails: bid.physicalInspection?.errorDetails || '',
      verifiedItems: bid.physicalInspection?.verifiedItems?.length > 0
        ? bid.physicalInspection.verifiedItems
        : [{ itemName: 'Main Deliverable', isCorrect: true, remarks: '' }]
    });
  };

  const submitEvaluation = async (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    if (!task) return;

    const manualStatus = evaluationData[taskId]?.technicalStatus;
    const manualComments = evaluationData[taskId]?.technicalComments;
    const manualScore = evaluationData[taskId]?.technicalScore;
    const evaluationDetails = evaluationData[taskId]?.technicalEvaluationDetails || [];

    if (!manualStatus || manualStatus === 'pending') {
      alert('Please select a technical decision (Pass or Fail)');
      return;
    }

    if (manualScore === undefined || manualScore === null || manualScore < 0 || manualScore > 100) {
      alert('Please provide a valid technical score between 0 and 100');
      return;
    }

    if (!manualComments || manualComments.trim().length < 5) {
      alert('Please provide detailed technical comments (at least 5 characters)');
      return;
    }

    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/evaluations/${task.bidId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          technicalScore: manualScore,
          technicalStatus: manualStatus,
          technicalComments: manualComments,
          technicalEvaluationDetails: evaluationDetails,
          status: 'evaluated'
        })
      });

      if (response.ok) {
        alert(`✅ Technical evaluation submitted successfully!`);
        fetchBids();
        setSelectedTask(null);
      } else {
        const result = await response.json();
        alert('❌ Error: ' + result.message);
      }
    } catch (error) {
      console.error('Error submitting evaluation:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitPhysicalInspection = async () => {
    if (!selectedAwardedBid) return;

    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/bids/${selectedAwardedBid._id}/physical-inspection`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          physicalInspection: {
            ...physicalInspectionData,
            inspectionDate: new Date().toISOString(),
            inspectorName: user?.profile?.fullName || user?.username
          }
        })
      });

      const result = await response.json();
      if (result.success) {
        alert('✅ Physical inspection report saved successfully!');
        fetchBids();
        setSelectedAwardedBid(null);
      } else {
        alert('❌ Failed: ' + result.message);
      }
    } catch (error) {
      console.error('Error saving physical inspection:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitFinalReport = async (tenderId) => {
    if (!window.confirm('Are you sure you want to submit the final technical report? This will notify the Finance Officer and Tender Committee.')) return;

    const tenderBids = allBids.filter(b => (b.tender?._id || b.tender) === tenderId);

    if (tenderBids.length === 0) {
      alert('❌ No bids found for this tender.');
      return;
    }

    const totalEvaluated = tenderBids.length;
    const passedBids = tenderBids.filter(b => b.technicalStatus === 'technical_pass');
    const failedBids = tenderBids.filter(b => b.technicalStatus === 'technical_fail');
    const passRate = (passedBids.length / totalEvaluated) * 100;
    const avgTechnicalScore = tenderBids.reduce((sum, b) => sum + (b.technicalScore || 0), 0) / totalEvaluated;

    const bidsAnalysis = tenderBids.map(bid => ({
      bidderName: bid.bidderName,
      technicalScore: bid.technicalScore,
      technicalStatus: bid.technicalStatus,
      comments: bid.technicalComments
    }));

    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/tenders/${tenderId}/technical-report`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: {
            totalEvaluated,
            passRate,
            avgTechnicalScore,
            failedBids: failedBids.length,
            status: 'Complete',
            message: 'All bids technically evaluated'
          },
          bidsAnalysis,
          submittedBy: user?.profile?.fullName || 'Technical Evaluator'
        })
      });

      const result = await response.json();
      if (result.success) {
        alert('✅ Final Technical Report submitted successfully!');
        fetchBids();
      } else {
        alert('❌ Failed: ' + result.message);
      }
    } catch (error) {
      console.error('Error submitting final report:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadDocument = (doc) => {
    if (!doc.url) {
      alert('❌ Document URL not available');
      return;
    }
    const fullUrl = doc.url.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url.startsWith('/') ? '' : '/'}${doc.url}`;
    window.open(fullUrl, '_blank');
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '32px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', border: '1px solid #e2e8f0' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', paddingBottom: '24px', borderBottom: '2px solid #f1f5f9' }}>
          <div style={{ width: '60px', height: '60px', backgroundColor: '#0369a1', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', color: 'white' }}>🔧</div>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>Technical Dashboard</h1>
            <p style={{ fontSize: '1rem', color: '#64748b', margin: '4px 0 0 0' }}>Manage technical evaluations and physical inspections</p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', backgroundColor: '#f0fdf4', border: '1px solid #22c55e', borderRadius: '20px' }}>
            <span style={{ fontSize: '1.2rem' }}>🤖</span>
            <div>
              <div style={{ fontSize: '0.875rem', fontWeight: '700', color: '#15803d' }}>AI Audit Active</div>
              <div style={{ fontSize: '0.75rem', color: '#166534' }}>Anti-Corruption Monitor</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '32px' }}>
          <button
            onClick={() => { setActiveTab('evaluation'); setSelectedTask(null); setSelectedAwardedBid(null); }}
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              backgroundColor: activeTab === 'evaluation' ? '#0369a1' : 'white',
              color: activeTab === 'evaluation' ? 'white' : '#64748b',
              border: activeTab === 'evaluation' ? 'none' : '1px solid #e2e8f0',
              transition: 'all 0.2s'
            }}
          >
            📋 Technical Evaluation
          </button>
          <button
            onClick={() => { setActiveTab('physical'); setSelectedTask(null); setSelectedAwardedBid(null); }}
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              backgroundColor: activeTab === 'physical' ? '#0369a1' : 'white',
              color: activeTab === 'physical' ? 'white' : '#64748b',
              border: activeTab === 'physical' ? 'none' : '1px solid #e2e8f0',
              transition: 'all 0.2s'
            }}
          >
            🔍 Physical Inspection
          </button>
        </div>

        {activeTab === 'evaluation' ? (
          !selectedTask ? (
            <div>
              {/* Ready for Final Report Section */}
              {readyForReport.length > 0 && (
                <div style={{ marginBottom: '40px', padding: '24px', backgroundColor: '#ecfdf5', border: '1px solid #10b981', borderRadius: '12px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#065f46', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    🏁 Tenders Ready for Final Report
                  </h2>
                  <div style={{ display: 'grid', gap: '16px' }}>
                    {readyForReport.map(tender => (
                      <div key={tender._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #10b981' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b' }}>{tender.title}</h3>
                          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#64748b' }}>All bids have been evaluated. Submit report to notify Finance.</p>
                        </div>
                        <button
                          onClick={() => submitFinalReport(tender._id)}
                          disabled={loading}
                          style={{ backgroundColor: '#059669', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
                        >
                          Submit Final Report
                        </button>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#fffbeb', border: '1px solid #f59e0b', borderRadius: '8px', color: '#92400e', fontSize: '0.875rem', fontWeight: '500' }}>
                    💡 <strong>Important:</strong> You must click "Submit Final Report" for each tender above. Until you do, the <strong>Finance Officer</strong> will not be able to see any bids for these tenders.
                  </div>
                </div>
              )}

              <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#1e293b', marginBottom: '24px' }}>Pending Evaluation Tasks</h2>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
                  <p>Loading bids for technical evaluation...</p>
                </div>
              ) : inspectionTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '16px' }}>✅</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>No Pending Evaluations</h3>
                  <p>All submitted bids have been technically evaluated.</p>
                </div>
              ) : (
                <div>
                  {Object.entries(inspectionTasks.reduce((acc, task) => {
                    const tenderId = task.tenderId;
                    if (!acc[tenderId]) acc[tenderId] = { title: task.tenderTitle, tasks: [] };
                    acc[tenderId].tasks.push(task);
                    return acc;
                  }, {})).map(([tenderId, { title, tasks }]) => (
                    <div key={tenderId} style={{ marginBottom: '40px', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                      <div style={{ backgroundColor: '#f1f5f9', padding: '16px 24px', borderBottom: '1px solid #e2e8f0' }}>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#334155' }}>📁 {title}</h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#64748b' }}>{tasks.length} pending bid(s)</p>
                      </div>
                      <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '20px' }}>
                        {tasks.map(task => (
                          <div key={task.id} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                              <div>
                                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0 0 4px 0' }}><strong>Bidder:</strong> {task.bidderName}</p>
                              </div>
                              <span style={{ backgroundColor: '#f59e0b', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '500' }}>Pending</span>
                            </div>
                            <button onClick={() => handleInspectionStart(task.id)} style={{ width: '100%', backgroundColor: '#0369a1', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>🔍 Start Evaluation</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#1e293b', margin: '0 0 8px 0' }}>Technical Evaluation: {selectedTask.tenderTitle}</h2>
                  <p style={{ fontSize: '1rem', color: '#64748b', margin: 0 }}>Bidder: {selectedTask.bidderName}</p>
                </div>
                <button onClick={() => setSelectedTask(null)} style={{ backgroundColor: '#6b7280', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '0.875rem', cursor: 'pointer' }}>← Back to Tasks</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                {/* Documents Section */}
                <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1e293b', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    📄 Technical Documents
                  </h3>
                  {loadingDocuments ? (
                    <div style={{ textAlign: 'center', padding: '20px' }}>⏳ Loading documents...</div>
                  ) : documents.length === 0 ? (
                    <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>No documents found for this bid.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {documents.map((doc, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '16px',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          backgroundColor: doc.isBidderDoc ? '#f0fdf4' : '#f8fafc',
                          borderLeft: `4px solid ${doc.isBidderDoc ? '#22c55e' : '#3b82f6'}`
                        }}>
                          <div>
                            <div style={{ fontWeight: '600', color: '#1e293b' }}>{doc.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                              {doc.isBidderDoc ? '✅ Bidder Submission' : '📋 Tender Requirement'}
                            </div>
                          </div>
                          <button
                            onClick={() => downloadDocument(doc)}
                            style={{
                              backgroundColor: 'white',
                              color: '#0369a1',
                              border: '1px solid #0369a1',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.875rem',
                              fontWeight: '500',
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                          >
                            View File
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Evaluation Form */}
                <div style={{ backgroundColor: '#f8fafc', padding: '24px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1e293b', marginBottom: '20px' }}>Technical Decision & Scoring</h3>

                  {/* AI Insights Section */}
                  <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.25rem' }}>🤖</span>
                        <span style={{ fontWeight: '700', color: '#1e40af' }}>AI Evaluation Assistant</span>
                      </div>
                      <button
                        onClick={() => fetchAIInsights(selectedTask.id)}
                        disabled={loadingInsights}
                        style={{
                          backgroundColor: '#2563eb',
                          color: 'white',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        {loadingInsights ? 'Analyzing...' : 'Get AI Insights'}
                      </button>
                    </div>

                    {aiInsights ? (
                      <div style={{ fontSize: '0.875rem', color: '#1e3a8a' }}>
                        <div style={{ marginBottom: '8px', padding: '8px', backgroundColor: 'white', borderRadius: '6px', borderLeft: '4px solid #3b82f6' }}>
                          <strong>AI Summary:</strong> {aiInsights.summary}
                        </div>
                        {aiInsights.flags && aiInsights.flags.length > 0 && (
                          <div style={{ marginTop: '8px' }}>
                            <strong style={{ color: '#b91c1c' }}>🚩 Red Flags Detected:</strong>
                            <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
                              {aiInsights.flags.map((flag, i) => <li key={i}>{flag}</li>)}
                            </ul>
                          </div>
                        )}
                        <div style={{ marginTop: '8px', display: 'flex', gap: '16px' }}>
                          <span><strong>AI Suggested Score:</strong> {aiInsights.aiScore}/100</span>
                          <span><strong>Confidence:</strong> {(aiInsights.confidence * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
                        Click the button to get an AI-powered analysis of this bid based on the documents and budget.
                      </p>
                    )}
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>
                      1. Technical Score (0 - 100)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={evaluationData[selectedTask.id]?.technicalScore || ''}
                        onChange={(e) => {
                          const score = parseInt(e.target.value);
                          setEvaluationData(prev => ({
                            ...prev,
                            [selectedTask.id]: {
                              ...prev[selectedTask.id],
                              technicalScore: score,
                              technicalStatus: score >= 70 ? 'technical_pass' : 'technical_fail'
                            }
                          }));
                        }}
                        style={{
                          width: '100px',
                          padding: '12px',
                          border: '2px solid #3b82f6',
                          borderRadius: '8px',
                          fontSize: '1.25rem',
                          fontWeight: 'bold',
                          textAlign: 'center'
                        }}
                      />
                      <div style={{ color: '#64748b', fontSize: '0.875rem' }}>
                        Raw points out of 100.
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>
                      2. Final Technical Status
                    </label>
                    <div style={{ display: 'flex', gap: '20px' }}>
                      <label style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        cursor: 'pointer',
                        padding: '12px 20px',
                        backgroundColor: evaluationData[selectedTask.id]?.technicalStatus === 'technical_pass' ? '#dcfce7' : 'white',
                        border: `2px solid ${evaluationData[selectedTask.id]?.technicalStatus === 'technical_pass' ? '#22c55e' : '#e2e8f0'}`,
                        borderRadius: '8px',
                        flex: 1
                      }}>
                        <input
                          type="radio"
                          name="technicalStatus"
                          value="technical_pass"
                          checked={evaluationData[selectedTask.id]?.technicalStatus === 'technical_pass'}
                          onChange={(e) => setEvaluationData(prev => ({ ...prev, [selectedTask.id]: { ...prev[selectedTask.id], technicalStatus: e.target.value } }))}
                        />
                        <span style={{ fontWeight: '600', color: '#166534' }}>PASS (≥ 70)</span>
                      </label>
                      <label style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        cursor: 'pointer',
                        padding: '12px 20px',
                        backgroundColor: evaluationData[selectedTask.id]?.technicalStatus === 'technical_fail' ? '#fee2e2' : 'white',
                        border: `2px solid ${evaluationData[selectedTask.id]?.technicalStatus === 'technical_fail' ? '#ef4444' : '#e2e8f0'}`,
                        borderRadius: '8px',
                        flex: 1
                      }}>
                        <input
                          type="radio"
                          name="technicalStatus"
                          value="technical_fail"
                          checked={evaluationData[selectedTask.id]?.technicalStatus === 'technical_fail'}
                          onChange={(e) => setEvaluationData(prev => ({ ...prev, [selectedTask.id]: { ...prev[selectedTask.id], technicalStatus: e.target.value } }))}
                        />
                        <span style={{ fontWeight: '600', color: '#991b1b' }}>FAIL (&lt; 70)</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>
                      3. Overall Technical Evaluation Comments:
                    </label>
                    <textarea
                      value={evaluationData[selectedTask.id]?.technicalComments || ''}
                      onChange={(e) => setEvaluationData(prev => ({ ...prev, [selectedTask.id]: { ...prev[selectedTask.id], technicalComments: e.target.value } }))}
                      placeholder="Provide a summary of the technical evaluation..."
                      rows="4"
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        fontSize: '0.95rem',
                        fontFamily: 'inherit',
                        resize: 'vertical'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    <button onClick={() => setSelectedTask(null)} style={{ backgroundColor: 'white', color: '#64748b', border: '1px solid #cbd5e1', padding: '12px 24px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                    <button onClick={() => submitEvaluation(selectedTask.id)} disabled={loading} style={{ backgroundColor: '#059669', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>{loading ? 'Submitting...' : 'Submit Evaluation'}</button>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Physical Inspection Tab Content */
          !selectedAwardedBid ? (
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#1e293b', marginBottom: '24px' }}>Awarded Bids for Physical Inspection</h2>
              {awardedBids.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📦</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>No Awarded Bids</h3>
                  <p>When a tender is awarded, it will appear here for physical inspection.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
                  {awardedBids.map(bid => (
                    <div key={bid._id} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#1e293b' }}>{bid.tenderTitle}</h3>
                          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#64748b' }}><strong>Bidder:</strong> {bid.bidderName}</p>
                        </div>
                        <span style={{
                          backgroundColor: bid.physicalInspection?.status === 'passed' ? '#dcfce7' : bid.physicalInspection?.status === 'failed' ? '#fee2e2' : '#fef3c7',
                          color: bid.physicalInspection?.status === 'passed' ? '#166534' : bid.physicalInspection?.status === 'failed' ? '#991b1b' : '#92400e',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '600'
                        }}>
                          {bid.physicalInspection?.status === 'passed' ? 'Passed' : bid.physicalInspection?.status === 'failed' ? 'Failed' : 'Pending Inspection'}
                        </span>
                      </div>
                      <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '0.875rem' }}>
                        <p style={{ margin: '0 0 4px 0' }}><strong>Awarded Date:</strong> {new Date(bid.awardedAt).toLocaleDateString()}</p>
                        <p style={{ margin: 0 }}><strong>Amount:</strong> ETB {bid.proposedAmount?.toLocaleString()}</p>
                      </div>
                      <button
                        onClick={() => handlePhysicalInspectionStart(bid)}
                        style={{ width: '100%', backgroundColor: '#0369a1', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                      >
                        {bid.physicalInspection?.status ? 'Update Inspection' : 'Start Physical Inspection'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Physical Inspection Form */
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#1e293b', margin: '0 0 8px 0' }}>Physical Inspection: {selectedAwardedBid.tenderTitle}</h2>
                  <p style={{ fontSize: '1rem', color: '#64748b', margin: 0 }}>Bidder: {selectedAwardedBid.bidderName}</p>
                </div>
                <button onClick={() => setSelectedAwardedBid(null)} style={{ backgroundColor: '#6b7280', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '0.875rem', cursor: 'pointer' }}>← Back to List</button>
              </div>

              <div style={{ backgroundColor: '#f8fafc', padding: '32px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1e293b', marginBottom: '24px' }}>Inspection Report</h3>

                <div style={{ marginBottom: '32px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>1. Overall Inspection Result</label>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <label style={{
                      display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '16px 24px',
                      backgroundColor: physicalInspectionData.status === 'passed' ? '#dcfce7' : 'white',
                      border: `2px solid ${physicalInspectionData.status === 'passed' ? '#22c55e' : '#e2e8f0'}`,
                      borderRadius: '12px', flex: 1
                    }}>
                      <input type="radio" name="pStatus" value="passed" checked={physicalInspectionData.status === 'passed'} onChange={(e) => setPhysicalInspectionData({ ...physicalInspectionData, status: e.target.value })} />
                      <span style={{ fontWeight: '700', color: '#166534' }}>PASSED (No Errors)</span>
                    </label>
                    <label style={{
                      display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '16px 24px',
                      backgroundColor: physicalInspectionData.status === 'failed' ? '#fee2e2' : 'white',
                      border: `2px solid ${physicalInspectionData.status === 'failed' ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px', flex: 1
                    }}>
                      <input type="radio" name="pStatus" value="failed" checked={physicalInspectionData.status === 'failed'} onChange={(e) => setPhysicalInspectionData({ ...physicalInspectionData, status: e.target.value })} />
                      <span style={{ fontWeight: '700', color: '#991b1b' }}>FAILED (Has Errors)</span>
                    </label>
                  </div>
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>2. Item Verification</label>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    {physicalInspectionData.verifiedItems.map((item, idx) => (
                      <div key={idx} style={{ padding: '20px', backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <input
                          placeholder="Item Name"
                          value={item.itemName}
                          onChange={(e) => {
                            const items = [...physicalInspectionData.verifiedItems];
                            items[idx].itemName = e.target.value;
                            setPhysicalInspectionData({ ...physicalInspectionData, verifiedItems: items });
                          }}
                          style={{ flex: 2, padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                        />
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                          <input type="checkbox" checked={item.isCorrect} onChange={(e) => {
                            const items = [...physicalInspectionData.verifiedItems];
                            items[idx].isCorrect = e.target.checked;
                            setPhysicalInspectionData({ ...physicalInspectionData, verifiedItems: items });
                          }} />
                          <span style={{ fontSize: '0.875rem' }}>Correct</span>
                        </label>
                        <input
                          placeholder="Remarks"
                          value={item.remarks}
                          onChange={(e) => {
                            const items = [...physicalInspectionData.verifiedItems];
                            items[idx].remarks = e.target.value;
                            setPhysicalInspectionData({ ...physicalInspectionData, verifiedItems: items });
                          }}
                          style={{ flex: 3, padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                        />
                        <button onClick={() => {
                          const items = physicalInspectionData.verifiedItems.filter((_, i) => i !== idx);
                          setPhysicalInspectionData({ ...physicalInspectionData, verifiedItems: items });
                        }} style={{ padding: '10px', color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer' }}>🗑️</button>
                      </div>
                    ))}
                    <button onClick={() => setPhysicalInspectionData({ ...physicalInspectionData, verifiedItems: [...physicalInspectionData.verifiedItems, { itemName: '', isCorrect: true, remarks: '' }] })} style={{ padding: '12px', border: '1px dashed #cbd5e1', borderRadius: '12px', background: 'white', cursor: 'pointer', color: '#64748b' }}>+ Add Item</button>
                  </div>
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>3. Detailed Inspection Comments</label>
                  <textarea
                    value={physicalInspectionData.comments}
                    onChange={(e) => setPhysicalInspectionData({ ...physicalInspectionData, comments: e.target.value })}
                    placeholder="Describe the physical condition, any discrepancies found, and final recommendation..."
                    rows="5"
                    style={{ width: '100%', padding: '16px', border: '1px solid #cbd5e1', borderRadius: '12px', fontSize: '1rem' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
                  <button onClick={() => setSelectedAwardedBid(null)} style={{ padding: '12px 32px', borderRadius: '12px', border: '1px solid #cbd5e1', background: 'white', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                  <button onClick={submitPhysicalInspection} disabled={loading} style={{ padding: '12px 32px', borderRadius: '12px', border: 'none', background: '#0369a1', color: 'white', fontWeight: '700', cursor: 'pointer' }}>{loading ? 'Saving...' : 'Save Inspection Report'}</button>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default TechnicalEvaluation;

