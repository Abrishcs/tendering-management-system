import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { API_BASE_URL } from '../../config/api';

const PaymentSystem = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    purpose: '',
    tenderId: '',
    paymentMethod: 'bank_transfer',
    description: '',
    pin: ''
  });
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [checkingPayment, setCheckingPayment] = useState(false);

  useEffect(() => {
    fetchPayments();
    fetchTenders();
  }, []);

  const fetchPayments = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/payments`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const result = await response.json();
      if (result.success) {
        // Filter payments for current user
        const userPayments = result.data.filter(
          payment => payment.bidderId === user?._id || payment.bidderId === user?.id || payment.bidderEmail === user?.email
        );
        setPayments(userPayments);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  const fetchTenders = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tenders`);
      const result = await response.json();
      if (result.success) {
        setTenders(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    }
  };

  const submitPayment = async (e) => {
    e.preventDefault();

    // If document download fee with Telebirr, use Telebirr integration
    if (paymentData.purpose === 'document_download_fee' && paymentData.paymentMethod === 'telebirr') {
      if (!phoneNumber || phoneNumber.length < 10) {
        alert('❌ Please enter a valid Telebirr phone number (at least 10 digits)');
        return;
      }

      if (!paymentData.tenderId) {
        alert('❌ Please select a tender for document download payment');
        return;
      }

      setProcessingPayment(true);
      try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/payments/initiate-telebirr`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify({
            tenderId: paymentData.tenderId,
            phoneNumber: phoneNumber.replace(/\s+/g, '')
          })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Failed to initiate Telebirr payment');
        }

        // Show payment URL and open in new window
        if (result.data.paymentUrl) {
          setPaymentUrl(result.data.paymentUrl);
          window.open(result.data.paymentUrl, '_blank');

          // Start polling for payment status
          startPaymentVerification(result.data.outTradeNo);

          alert('✅ Telebirr payment initiated! Please complete the payment in the opened window.');
        }
      } catch (error) {
        console.error('Error initiating Telebirr payment:', error);
        alert(`❌ Error: ${error.message || 'Failed to initiate payment'}`);
      } finally {
        setProcessingPayment(false);
      }
      return;
    }

    // For other payment methods, submit as before
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          ...paymentData,
          bidderId: user?._id || user?.id,
          bidderEmail: user?.email,
          bidderName: user?.profile?.fullName,
          status: 'pending',
          submittedAt: new Date().toISOString(),
          amount: parseFloat(paymentData.amount)
        })
      });

      const result = await response.json();

      if (result.success) {
        alert('✅ Payment request submitted successfully! Awaiting finance officer approval.');
        setShowPaymentForm(false);
        setPaymentData({ amount: '', purpose: '', tenderId: '', paymentMethod: 'bank_transfer', description: '' });
        setPhoneNumber('');
        fetchPayments();
      } else {
        alert(`❌ Failed to submit payment: ${result.message}`);
      }
    } catch (error) {
      console.error('Error submitting payment:', error);
      alert('❌ Failed to submit payment. Please try again.');
    }
  };

  const startPaymentVerification = (transactionId) => {
    setCheckingPayment(true);
    let attempts = 0;
    const maxAttempts = 60; // Check for 5 minutes

    const checkInterval = setInterval(async () => {
      attempts++;

      try {
        const token = sessionStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/payments/telebirr/verify/${transactionId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        const result = await response.json();

        if (result.success && (result.status === 'pending' || result.status === 'approved')) {
          clearInterval(checkInterval);
          setCheckingPayment(false);
          setPaymentUrl(null);
          setShowPaymentForm(false);

          if (result.status === 'approved') {
            alert('✅ Payment completed and approved by finance officer! You can now download documents.');
          } else if (result.status === 'pending') {
            alert('✅ Payment completed via Telebirr! Your payment is pending finance officer approval. You will be able to download documents once approved.');
          }

          fetchPayments();
        } else if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          setCheckingPayment(false);
          alert('⏳ Payment verification timeout. Please refresh and check your payment status.');
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
      }
    }, 5000); // Check every 5 seconds

    // Cleanup on unmount
    return () => clearInterval(checkInterval);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      approved: '#10b981',
      rejected: '#ef4444',
      completed: '#059669'
    };
    return colors[status] || '#6b7280';
  };

  const getPaymentMethodIcon = (method) => {
    const icons = {
      bank_transfer: '🏦',
      mobile_money: '📱',
      telebirr: '📱',
      cash: '💵',
      check: '📄'
    };
    return icons[method] || '💳';
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', margin: 0 }}>
          💳 Payment System
        </h1>
        <button
          onClick={() => setShowPaymentForm(true)}
          style={{
            backgroundColor: '#059669',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          + Make Payment
        </button>
      </div>

      {/* Payment Form Modal */}
      {showPaymentForm && (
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
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '32px',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
              Make Payment
            </h2>

            <form onSubmit={submitPayment}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Payment Purpose *
                </label>
                <select
                  value={paymentData.purpose}
                  onChange={(e) => {
                    const purpose = e.target.value;
                    setPaymentData({
                      ...paymentData,
                      purpose,
                      // Auto-set amount and method for document download fee
                      amount: purpose === 'document_download_fee' ? '50' : paymentData.amount,
                      paymentMethod: purpose === 'document_download_fee' ? 'telebirr' : paymentData.paymentMethod
                    });
                  }}
                  required
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                >
                  <option value="">Select payment purpose</option>
                  <option value="document_download_fee">Document Download Fee (50 ETB - Telebirr only)</option>
                  <option value="tender_fee">Tender Participation Fee</option>
                  <option value="bid_bond">Bid Bond</option>
                  <option value="performance_bond">Performance Bond</option>
                  <option value="advance_payment">Advance Payment</option>
                  <option value="final_payment">Final Payment</option>
                  <option value="penalty">Penalty Payment</option>
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Amount (ETB) *
                </label>
                <input
                  type="number"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                  placeholder={paymentData.purpose === 'document_download_fee' ? 'Fixed: 50 ETB' : 'Enter amount in Ethiopian Birr'}
                  required
                  min={paymentData.purpose === 'document_download_fee' ? '50' : '0'}
                  step="0.01"
                  disabled={paymentData.purpose === 'document_download_fee'}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    backgroundColor: paymentData.purpose === 'document_download_fee' ? '#f3f4f6' : 'white'
                  }}
                />
                {paymentData.purpose === 'document_download_fee' && (
                  <p style={{ fontSize: '0.75rem', color: '#059669', margin: '4px 0 0 0', fontWeight: '500' }}>
                    ✓ Fixed amount: 50 ETB for document download
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Tender {paymentData.purpose === 'document_download_fee' ? '*' : '(if applicable)'}
                </label>
                {paymentData.purpose === 'document_download_fee' ? (
                  <select
                    value={paymentData.tenderId}
                    onChange={(e) => setPaymentData({ ...paymentData, tenderId: e.target.value })}
                    required
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                  >
                    <option value="">Select tender</option>
                    {tenders.map(tender => (
                      <option key={tender._id} value={tender._id}>
                        {tender.title} ({tender.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={paymentData.tenderId}
                    onChange={(e) => setPaymentData({ ...paymentData, tenderId: e.target.value })}
                    placeholder="Enter tender ID if payment is related to specific tender"
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                  />
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Payment Method *
                </label>
                <select
                  value={paymentData.paymentMethod}
                  onChange={(e) => setPaymentData({ ...paymentData, paymentMethod: e.target.value })}
                  required
                  disabled={paymentData.purpose === 'document_download_fee'}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    backgroundColor: paymentData.purpose === 'document_download_fee' ? '#f3f4f6' : 'white'
                  }}
                >
                  {paymentData.purpose === 'document_download_fee' ? (
                    <option value="telebirr">Telebirr (Required for document download)</option>
                  ) : (
                    <>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="mobile_money">Mobile Money</option>
                      <option value="telebirr">Telebirr</option>
                      <option value="cash">Cash</option>
                      <option value="check">Check</option>
                    </>
                  )}
                </select>
                {(paymentData.purpose === 'document_download_fee' || paymentData.paymentMethod === 'telebirr') && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                        Telebirr Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          if (val.length <= 10) setPhoneNumber(val);
                        }}
                        placeholder="09XXXXXXXX"
                        required
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                        Telebirr PIN *
                      </label>
                      <input
                        type="password"
                        value={paymentData.pin}
                        onChange={(e) => setPaymentData({ ...paymentData, pin: e.target.value })}
                        placeholder="****"
                        required
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Description
                </label>
                <textarea
                  value={paymentData.description}
                  onChange={(e) => setPaymentData({ ...paymentData, description: e.target.value })}
                  placeholder="Additional payment details or reference information..."
                  rows="3"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  style={{
                    backgroundColor: '#6b7280',
                    color: 'white',
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingPayment || checkingPayment}
                  style={{
                    backgroundColor: (processingPayment || checkingPayment) ? '#9ca3af' : '#059669',
                    color: 'white',
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: (processingPayment || checkingPayment) ? 'not-allowed' : 'pointer'
                  }}
                >
                  {processingPayment ? '⏳ Processing...' : checkingPayment ? '⏳ Verifying Payment...' : paymentData.purpose === 'document_download_fee' ? '💳 Pay via Telebirr' : 'Submit Payment'}
                </button>
              </div>
            </form>
          </div>
        </div >
      )}

      {/* Payment Processing Status */}
      {
        checkingPayment && (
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
            zIndex: 1001
          }}>
            <div style={{
              backgroundColor: 'white',
              padding: '32px',
              borderRadius: '12px',
              width: '90%',
              maxWidth: '400px',
              textAlign: 'center'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                border: '4px solid #e5e7eb',
                borderTop: '4px solid #10b981',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 16px'
              }}></div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
                Verifying Payment
              </h3>
              <p style={{ color: '#6b7280', margin: '0 0 16px 0' }}>
                Please complete the payment in the opened window. We'll verify automatically.
              </p>
              <p style={{ fontSize: '0.875rem', color: '#9ca3af', margin: 0 }}>
                Note: Payment requires finance officer approval before documents can be downloaded.
              </p>
            </div>
          </div>
        )
      }

      {/* Payments List */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
          Payment History ({payments.length})
        </h3>

        {payments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>💳</div>
            <p>No payments made yet.</p>
            <p>Click "Make Payment" to submit a payment request.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Purpose</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Tender</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Amount</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Method</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment._id} style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: 'white' }}>
                    <td style={{ padding: '12px', color: '#4b5563' }}>
                      {new Date(payment.submittedAt).toLocaleDateString()}
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                        {new Date(payment.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td style={{ padding: '12px', fontWeight: '500', color: '#111827' }}>
                      {payment.purpose.replace('_', ' ').toUpperCase()}
                    </td>
                    <td style={{ padding: '12px', color: '#6b7280', fontSize: '0.875rem' }}>
                      {payment.tenderId ? (
                        tenders.find(t => t._id === payment.tenderId)?.title || payment.tenderId
                      ) : '-'}
                    </td>
                    <td style={{ padding: '12px', fontWeight: '600', color: '#059669' }}>
                      ETB {payment.amount?.toLocaleString()}
                    </td>
                    <td style={{ padding: '12px', color: '#4b5563' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {getPaymentMethodIcon(payment.paymentMethod)}
                        {payment.paymentMethod.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{
                        backgroundColor: getStatusColor(payment.status),
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        textTransform: 'uppercase',
                        display: 'inline-block'
                      }}>
                        {payment.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '0.875rem', color: '#6b7280', maxWidth: '200px' }}>
                      {payment.description && (
                        <div style={{ marginBottom: '4px' }}>{payment.description}</div>
                      )}
                      {payment.transactionId && (
                        <div style={{ fontSize: '0.75rem' }}>Ref: {payment.transactionId}</div>
                      )}
                      {payment.financeOfficerResponse && (
                        <div style={{ marginTop: '4px', padding: '4px', backgroundColor: '#f0f9ff', borderRadius: '4px', border: '1px solid #bae6fd', color: '#0369a1', fontSize: '0.75rem' }}>
                          <strong>Response:</strong> {payment.financeOfficerResponse}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div >
  );
};

export default PaymentSystem;


