import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import TelebirrMockPayment from '../payment/TelebirrMockPayment';
import { API_BASE_URL } from '../../config/api';

const DocumentDownload = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState({ hasAccess: false });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showMockTelebirr, setShowMockTelebirr] = useState(false);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentTxRef, setPaymentTxRef] = useState(null);
  const [documentMeta, setDocumentMeta] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('chapa');

  useEffect(() => {
    fetchTenders();
    if (user) {
      setEmail(user.email || '');
      const fullName = user.profile?.fullName || '';
      const nameParts = fullName.split(' ');
      setFirstName(nameParts[0] || '');
      setLastName(nameParts.slice(1).join(' ') || '');
    }
  }, [user]);

  const resetPaymentModalState = () => {
    setCheckoutUrl(null);
    setPaymentTxRef(null);
    setPaymentMethod('chapa');
  };

  const openPaymentModal = () => {
    resetPaymentModalState();
    setShowPaymentModal(true);
  };

  const closePaymentModal = () => {
    resetPaymentModalState();
    setShowPaymentModal(false);
  };

  const fetchTenders = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tenders`);
      const result = await response.json();
      if (result.success) {
        setTenders(result.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    }
  };

  const fetchDocuments = async (tender) => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/tenders/${tender._id}/documents`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const result = await response.json();

      console.log('[FETCH DOCS] API Response:', result);
      console.log('[FETCH DOCS] Documents:', result.data);
      console.log('[FETCH DOCS] Meta:', result.meta);

      if (result.success) {
        setDocuments(result.data || []);
        setDocumentMeta(result.meta || {});

        // Log each document's lock status
        (result.data || []).forEach(doc => {
          console.log(`[FETCH DOCS] ${doc.name}: locked=${doc.locked}, url=${doc.url ? 'present' : 'MISSING'}`);
        });
      } else {
        setDocuments([]);
        setDocumentMeta({});
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      setDocuments([]);
      setDocumentMeta({});
    }
    setLoading(false);
  };

  const checkPaymentStatus = async (tenderId) => {
    if (!user || user.role !== 'bidder') {
      setPaymentStatus({ hasAccess: true });
      return;
    }

    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/payments/verify-document-access/${tenderId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const result = await response.json();

      if (result.success) {
        setPaymentStatus({
          hasAccess: result.hasAccess || false,
          requiresPayment: result.requiresPayment || false,
          amount: result.amount || 50,
          pendingPayment: result.pendingPayment || null,
          message: result.message || ''
        });
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setPaymentStatus({ hasAccess: false, requiresPayment: true, amount: 50 });
    }
  };

  const handleTenderSelect = async (tender) => {
    setSelectedTender(tender);
    setPaymentStatus({ hasAccess: false });
    resetPaymentModalState();
    setPhoneNumber('');
    await checkPaymentStatus(tender._id);
    await fetchDocuments(tender);
  };

  const downloadDocument = async (doc) => {
    // CRITICAL: Strict security check for bidders
    if (user?.role === 'bidder') {
      // Check 1: Document must not be locked
      if (doc.locked) {
        alert('❌ Payment required! This document is locked until you complete payment of ETB ' + (paymentStatus.amount || 50));
        openPaymentModal();
        return;
      }

      // Check 2: Must have valid URL (backend removes URL for locked docs)
      if (!doc.url || doc.url === '#') {
        alert('❌ Payment required! Please complete payment to access documents.');
        openPaymentModal();
        return;
      }

      // Check 3: Payment status must show access
      if (!hasPaidAccess && !tenderClosed) {
        alert('❌ Payment required! You must pay ETB ' + (paymentStatus.amount || 50) + ' to download documents.');
        openPaymentModal();
        return;
      }
    }

    // Additional check for privileged users
    const docUnlocked = !doc.locked || isPrivilegedUser || hasPaidAccess || tenderClosed;

    if (!docUnlocked) {
      alert('❌ Access denied. This document is locked.');
      return;
    }

    // Final URL validation
    if (!doc.url || doc.url === '#') {
      alert('❌ Document URL not available. Please contact support.');
      return;
    }

    try {
      console.log('[DOWNLOAD] User:', user?.role, 'Document:', doc.name, 'URL:', doc.url);
      const link = document.createElement('a');
      link.href = doc.url;
      link.download = doc.name;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert(`✅ Downloading: ${doc.name}`);
    } catch (error) {
      console.error('Error downloading document:', error);
      alert('❌ Failed to download document. Please try again.');
    }
  };

  const initiateChapaPayment = async () => {
    if (!selectedTender) {
      alert('❌ Please select a tender first');
      return;
    }

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      alert('❌ Please enter a valid email address');
      return;
    }

    setProcessingPayment(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/payments/initiate-chapa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          tenderId: selectedTender._id,
          email: email.trim(),
          firstName: firstName.trim() || 'Customer',
          lastName: lastName.trim() || 'User',
          phoneNumber: phoneNumber.replace(/\s+/g, '')
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to initialize payment');
      }

      if (result.data.checkout_url) {
        setCheckoutUrl(result.data.checkout_url);
        setPaymentTxRef(result.data.tx_ref);
        window.open(result.data.checkout_url, '_blank');
        startChapaVerification(result.data.tx_ref);
        alert('✅ Chapa payment page opened! Please complete the payment in the new window.');
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      alert(`❌ Error: ${error.message || 'Failed to initiate payment'}`);
    } finally {
      setProcessingPayment(false);
    }
  };

  const initiateTelebirrPayment = async () => {
    if (!selectedTender) {
      alert('❌ Please select a tender first');
      return;
    }
    closePaymentModal();
    setShowMockTelebirr(true);
  };

  const handleMockSuccess = async (data) => {
    alert('✅ Telebirr Payment Successful! Transaction ID: ' + data.transactionId);
    if (selectedTender) {
      await checkPaymentStatus(selectedTender._id);
      await fetchDocuments(selectedTender);
    }
  };

  const handlePaymentInitiation = async () => {
    if (paymentMethod === 'telebirr') {
      await initiateTelebirrPayment();
      return;
    }
    await initiateChapaPayment();
  };

  const startChapaVerification = (txRef) => {
    setCheckingPayment(true);
    let attempts = 0;
    const maxAttempts = 60;

    const checkInterval = setInterval(async () => {
      attempts++;
      try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/payments/chapa/verify/${txRef}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const result = await response.json();

        if (result.success) {
          if (result.status === 'pending' || result.status === 'approved') {
            clearInterval(checkInterval);
            setCheckingPayment(false);
            closePaymentModal();
            setCheckoutUrl(null);
            setPaymentTxRef(null);

            if (result.status === 'approved') {
              alert('✅ Payment approved! You can now download documents.');
              setPaymentStatus({ hasAccess: true });
            } else {
              alert('✅ Payment completed! Awaiting finance officer approval.');
            }

            if (selectedTender) {
              await checkPaymentStatus(selectedTender._id);
              await fetchDocuments(selectedTender);
            }
          } else if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            setCheckingPayment(false);
            alert('⏳ Payment verification timeout. Please refresh and check your payment status.');
          }
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
        if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          setCheckingPayment(false);
        }
      }
    }, 5000);

    return () => clearInterval(checkInterval);
  };

  const getDocumentIcon = (type) => {
    const normalizedType = type?.toLowerCase() || '';
    if (normalizedType.includes('pdf')) return '📄';
    if (normalizedType.includes('word') || normalizedType.includes('doc')) return '📝';
    if (normalizedType.includes('excel') || normalizedType.includes('sheet') || normalizedType.includes('xls')) return '📊';
    if (normalizedType.includes('ppt')) return '📊';
    if (normalizedType.includes('zip')) return '📦';
    if (normalizedType.includes('image') || normalizedType.includes('png') || normalizedType.includes('jpg')) return '🖼️';
    return '📄';
  };

  const getFileSize = (sizeInBytes) => {
    const normalizedSize = Number(sizeInBytes);
    if (!normalizedSize || Number.isNaN(normalizedSize)) return 'Unknown size';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(normalizedSize) / Math.log(1024));
    const sizeValue = normalizedSize / Math.pow(1024, i);
    return `${Math.round(sizeValue * 100) / 100} ${sizes[i]}`;
  };

  const isPrivilegedUser = user && ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator'].includes(user.role);
  const hasPaidAccess = paymentStatus.hasAccess || documentMeta?.hasPaid;
  const tenderClosed = documentMeta?.tenderStatus === 'closed';

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
        📁 Download Tender Documents
      </h1>

      {selectedTender && user?.role === 'bidder' && (documentMeta?.requiresPayment || !paymentStatus.hasAccess) && (
        <div style={{
          backgroundColor: '#fef3c7',
          border: '1px solid #fbbf24',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#92400e', margin: '0 0 4px 0' }}>
              ⚠️ Payment Required
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#78350f', margin: 0 }}>
              You need to pay ETB {paymentStatus.amount || 50} to download documents for this tender.
            </p>
          </div>
          <button
            onClick={openPaymentModal}
            style={{
              backgroundColor: '#2563eb',
              color: 'white',
              padding: '10px 20px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Pay Now
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
            Available Tenders
          </h2>

          {tenders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
              <p>No tenders available.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {tenders.map((tender) => (
                <div
                  key={tender._id}
                  onClick={() => handleTenderSelect(tender)}
                  style={{
                    border: selectedTender?._id === tender._id ? '2px solid #2563eb' : '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    backgroundColor: selectedTender?._id === tender._id ? '#f0f9ff' : '#f9fafb',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
                    {tender.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 8px 0' }}>
                    {tender.description}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{
                      backgroundColor: tender.status === 'open' ? '#10b981' : '#6b7280',
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      textTransform: 'uppercase'
                    }}>
                      {tender.status}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      Budget: ETB {tender.budget?.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px' }}>
                    Closing Date: {new Date(tender.closingDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
            {selectedTender ? `${selectedTender.title} - Documents` : 'Select a Tender'}
          </h2>

          {!selectedTender ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📁</div>
              <p>Select a tender to view its documents.</p>
            </div>
          ) : loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{
                width: '40px',
                height: '40px',
                border: '4px solid #e5e7eb',
                borderTop: '4px solid #2563eb',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 16px'
              }}></div>
              <p>Loading documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📄</div>
              <p>No documents available for this tender.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {documents.map((doc, index) => {
                const docUnlocked = !doc.locked || isPrivilegedUser || hasPaidAccess || tenderClosed;
                return (
                  <div key={doc.id || doc._id || index} style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '16px',
                    backgroundColor: '#f9fafb',
                    opacity: docUnlocked ? 1 : 0.6
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ fontSize: '1.5rem' }}>
                          {getDocumentIcon(doc.type)}
                        </div>
                        <div>
                          <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#111827', margin: '0 0 4px 0' }}>
                            {doc.name}
                          </h4>
                          <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>
                            {doc.type || 'Unknown type'} • {getFileSize(doc.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => downloadDocument(doc)}
                        disabled={!docUnlocked}
                        style={{
                          backgroundColor: docUnlocked ? '#2563eb' : '#9ca3af',
                          color: 'white',
                          padding: '8px 16px',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          cursor: docUnlocked ? 'pointer' : 'not-allowed'
                        }}
                      >
                        {docUnlocked ? 'Download' : 'Locked'}
                      </button>
                    </div>

                    {doc.description && (
                      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '8px 0 0 0' }}>
                        {doc.description}
                      </p>
                    )}

                    {doc.locked && doc.lockMessage && (
                      <p style={{ fontSize: '0.75rem', color: '#b45309', margin: '8px 0 0 0', fontWeight: 500 }}>
                        🔒 {doc.lockMessage}
                      </p>
                    )}

                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px' }}>
                      Uploaded: {doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : 'Unknown date'} by {doc.uploadedBy || 'Unknown'}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <TelebirrMockPayment
        open={showMockTelebirr}
        onClose={() => setShowMockTelebirr(false)}
        onSuccess={handleMockSuccess}
        amount={paymentStatus.amount || 50}
        tenderId={selectedTender?._id}
        initialPhone={phoneNumber}
      />

      {showPaymentModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => {
          if (!processingPayment && !checkingPayment) {
            closePaymentModal();
          }
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '520px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto'
          }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              {paymentMethod === 'telebirr' ? '📱 Pay with Telebirr (Mock)' : '💳 Pay with Chapa'}
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 24px 0' }}>
              Complete payment to download tender documents. Amount: <strong>ETB {paymentStatus.amount || 50}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                  Payment Method *
                </label>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', color: '#374151' }}>
                    <input
                      type="radio"
                      name="document-payment-method"
                      value="chapa"
                      checked={paymentMethod === 'chapa'}
                      onChange={() => setPaymentMethod('chapa')}
                      disabled={processingPayment || checkingPayment}
                    />
                    Chapa (Card / Bank)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', color: '#374151' }}>
                    <input
                      type="radio"
                      name="document-payment-method"
                      value="telebirr"
                      checked={paymentMethod === 'telebirr'}
                      onChange={() => setPaymentMethod('telebirr')}
                      disabled={processingPayment || checkingPayment}
                    />
                    Telebirr (Mobile Money)
                  </label>
                </div>
              </div>

              {paymentMethod === 'telebirr' ? (
                <div style={{ marginTop: '16px' }}>
                  <TelebirrMockPayment
                    inline={true}
                    amount={paymentStatus.amount || 50}
                    tenderId={selectedTender?._id}
                    initialPhone={phoneNumber}
                    onSuccess={handleMockSuccess}
                  />
                  <button
                    type="button"
                    onClick={closePaymentModal}
                    style={{
                      width: '100%',
                      marginTop: '12px',
                      padding: '10px',
                      backgroundColor: 'white',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      color: '#374151',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '10px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        fontSize: '0.875rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                        First Name
                      </label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                      Phone Number (optional)
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 10) setPhoneNumber(val);
                      }}
                      placeholder={'0912345678'}
                      style={{
                        width: '100%',
                        padding: '10px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        fontSize: '0.875rem',
                        boxSizing: 'border-box'
                      }}
                    />
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '4px 0 0 0' }}>
                      Optional: used for SMS receipts.
                    </p>
                  </div>

                  {checkoutUrl && (
                    <div style={{
                      backgroundColor: '#f0f9ff',
                      border: '1px solid #2563eb',
                      borderRadius: '8px',
                      padding: '12px',
                      fontSize: '0.875rem',
                      color: '#1e40af'
                    }}>
                      {checkingPayment ? (
                        <>⏳ Verifying Chapa payment... Please wait.</>
                      ) : (
                        <>✅ Chapa payment page opened. Please complete payment in the new window.</>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={closePaymentModal}
                      disabled={processingPayment || checkingPayment}
                      style={{
                        flex: 1,
                        padding: '12px',
                        backgroundColor: 'white',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        color: '#374151',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handlePaymentInitiation}
                      disabled={processingPayment || checkingPayment}
                      style={{
                        flex: 1,
                        padding: '12px',
                        backgroundColor: '#2563eb',
                        border: 'none',
                        borderRadius: '6px',
                        color: 'white',
                        fontWeight: '600',
                        cursor: (processingPayment || checkingPayment) ? 'wait' : 'pointer',
                        opacity: (processingPayment || checkingPayment) ? 0.7 : 1
                      }}
                    >
                      {processingPayment ? 'Processing...' : `Pay ETB ${paymentStatus.amount || 50}`}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentDownload;


