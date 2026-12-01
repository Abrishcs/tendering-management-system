import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './styles/theme';
import { AuthProvider, useAuth } from './components/auth/AuthContext';

// Import Components
import Layout from './components/common/Layout';
import Profile from './components/common/Profile';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import BidderRegistration from './components/auth/BidderRegistration';
import Dashboard from './components/dashboard/Dashboard';

// Import Tender Components
import Tenders from './components/tenders/Tenders';
import CreateTender from './components/tenders/CreateTender';
import UploadTenderDocuments from './components/tenders/UploadTenderDocuments';
import ManageTenders from './components/tenders/ManageTenders';
import EditTender from './components/tenders/EditTender';
import CommitteeTenders from './components/tenders/CommitteeTenders';
import CommitteeDocumentView from './components/tenders/CommitteeDocumentView';
import TelebirrMerchantPortal from './components/finance/TelebirrMerchantPortal';
import TenderLifecycleManagement from './components/tenders/TenderLifecycleManagement';
import TenderDetails from './components/tenders/TenderDetails';


import FinancialReportGeneration from './components/tenders/FinancialReportGeneration';

// Import Bid Components
import MyBids from './components/bids/MyBids';
import PlaceBid from './components/bids/PlaceBid';
import EditBid from './components/bids/EditBid';
import ComplaintSystem from './components/bids/ComplaintSystem';
import PaymentSystem from './components/bids/PaymentSystem';
import DocumentDownload from './components/bids/DocumentDownload';
import Feedback from './components/common/Feedback';
import BidComparison from './components/bids/BidComparison';

// Import Technical Evaluator Components
import TechnicalDashboard from './components/technical/TechnicalDashboard';
import TechnicalEvaluation from './components/technical/TechnicalEvaluation';


// Import Admin Components
import AdminDashboard from './components/admin/AdminDashboard';
import UserManagement from './components/admin/UserManagement';
import ComplaintManagement from './components/admin/ComplaintManagement';
import EmployeeRegistration from './components/admin/EmployeeRegistration';
import BidderApprovalManagement from './components/admin/BidderApprovalManagement';
import FeedbackReview from './components/admin/FeedbackReview';
import AuditTrail from './components/admin/AuditTrail';
import AnalyticsDashboard from './components/admin/AnalyticsDashboard';
import PublicTenderBrowsing from './components/public/PublicTenderBrowsing';
import AboutDevelopers from './components/public/AboutDevelopers';

// Import Finance Components
import FinancialReview from './components/finance/FinancialReview';

import './App.css';

// Protected Route component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  console.log('ProtectedRoute - Check:', {
    path: window.location.pathname,
    user: !!user,
    role: user?.role,
    loading,
    allowedRoles
  });

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #2563eb',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          <p style={{ color: '#6b7280' }}>Loading...</p>
        </div>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  if (!user) {
    console.log('ProtectedRoute - No user found, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    console.log('ProtectedRoute - Role not allowed:', { userRole: user.role, allowedRoles });
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc2626', margin: '0 0 16px 0' }}>Access Denied</h1>
          <p style={{ color: '#6b7280' }}>You don't have permission to access this page.</p>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '8px' }}>
            Your role: <strong>{user?.role}</strong> | Required roles: <strong>{allowedRoles.join(', ')}</strong>
          </p>
        </div>
      </div>
    );
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
          <div className="App">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<PublicTenderBrowsing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/register" element={<BidderRegistration />} />
              <Route path="/about-developers" element={<AboutDevelopers />} />

              {/* Protected routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute allowedRoles={['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder']}>
                  <Layout />
                </ProtectedRoute>
              }>
                {/* Dashboard */}
                <Route index element={<Dashboard />} />
                <Route path="profile" element={<Profile />} />

                {/* Tender Routes */}
                <Route path="tenders" element={<Tenders />} />
                <Route path="create-tender" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <CreateTender />
                  </ProtectedRoute>
                } />
                <Route path="manage-tenders" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <ManageTenders />
                  </ProtectedRoute>
                } />
                <Route path="edit-tender/:id" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <EditTender />
                  </ProtectedRoute>
                } />
                <Route path="upload-tender-documents/:tenderId" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <UploadTenderDocuments />
                  </ProtectedRoute>
                } />
                <Route path="tender-lifecycle" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <TenderLifecycleManagement />
                  </ProtectedRoute>
                } />
                <Route path="tenders/:tenderId" element={
                  <ProtectedRoute allowedRoles={['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder']}>
                    <TenderDetails />
                  </ProtectedRoute>
                } />

                {/* Bid Routes */}
                <Route path="my-bids" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <MyBids />
                  </ProtectedRoute>
                } />
                <Route path="place-bid/:tenderId" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <PlaceBid />
                  </ProtectedRoute>
                } />
                <Route path="edit-bid/:bidId" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <EditBid />
                  </ProtectedRoute>
                } />
                <Route path="complaints" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <ComplaintSystem />
                  </ProtectedRoute>
                } />
                <Route path="payments" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <PaymentSystem />
                  </ProtectedRoute>
                } />
                <Route path="download-documents" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <DocumentDownload />
                  </ProtectedRoute>
                } />
                <Route path="feedback" element={
                  <ProtectedRoute allowedRoles={['bidder']}>
                    <Feedback />
                  </ProtectedRoute>
                } />

                {/* Tender Committee Routes */}
                <Route path="committee-dashboard" element={
                  <ProtectedRoute allowedRoles={['tender_committee']}>
                    <CommitteeTenders />
                  </ProtectedRoute>
                } />
                <Route path="tender-documents/:tenderId" element={
                  <ProtectedRoute allowedRoles={['tender_committee']}>
                    <CommitteeDocumentView />
                  </ProtectedRoute>
                } />
                <Route path="bid-comparison" element={
                  <ProtectedRoute allowedRoles={['tender_committee']}>
                    <BidComparison />
                  </ProtectedRoute>
                } />
                <Route path="financial-reports" element={
                  <ProtectedRoute allowedRoles={['finance_officer']}>
                    <FinancialReportGeneration />
                  </ProtectedRoute>
                } />

                {/* Technical Evaluator Routes */}
                <Route path="technical-dashboard" element={
                  <ProtectedRoute allowedRoles={['technical_evaluator']}>
                    <TechnicalDashboard />
                  </ProtectedRoute>
                } />
                <Route path="technical-evaluation" element={
                  <ProtectedRoute allowedRoles={['technical_evaluator']}>
                    <TechnicalEvaluation />
                  </ProtectedRoute>
                } />

                {/* Finance Routes */}
                <Route path="financial-review" element={
                  <ProtectedRoute allowedRoles={['finance_officer']}>
                    <FinancialReview />
                  </ProtectedRoute>
                } />
                <Route path="finance/telebirr-portal" element={
                  <ProtectedRoute allowedRoles={['finance_officer']}>
                    <TelebirrMerchantPortal />
                  </ProtectedRoute>
                } />
                <Route path="complaint-management" element={
                  <ProtectedRoute allowedRoles={['purchasing_officer']}>
                    <ComplaintManagement />
                  </ProtectedRoute>
                } />
                <Route path="feedback-review" element={
                  <ProtectedRoute allowedRoles={['admin', 'purchasing_officer']}>
                    <FeedbackReview />
                  </ProtectedRoute>
                } />

                {/* Admin Routes */}
                <Route path="admin">
                  <Route index element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="users" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <UserManagement />
                    </ProtectedRoute>
                  } />

                  <Route path="employees" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <EmployeeRegistration />
                    </ProtectedRoute>
                  } />
                  <Route path="bidder-approvals" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <BidderApprovalManagement />
                    </ProtectedRoute>
                  } />
                  <Route path="audit-trail" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AuditTrail />
                    </ProtectedRoute>
                  } />
                  <Route path="analytics" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AnalyticsDashboard />
                    </ProtectedRoute>
                  } />
                </Route>
              </Route>

              {/* Redirect unknown routes to login */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </div>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
