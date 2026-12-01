import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/AuthContext';
import Navbar from './Navbar';
import About from './About';
import ContactSection from './ContactSection';
import Footer from './Footer';
import AIAssistant from './AIAssistant';
import { API_BASE_URL } from '../../config/api';

const PublicTenderBrowsing = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [sortBy, setSortBy] = useState('latest'); // latest, closing

  useEffect(() => {
    fetchTenders();
  }, []);

  const fetchTenders = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/tenders`);
      const result = await response.json();
      if (result.success) {
        setTenders(result.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    }
    setLoading(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#10b981',
      closed: '#6b7280',
      cancelled: '#ef4444',
      draft: '#f59e0b'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusGradient = (status) => {
    const gradients = {
      open: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
      closed: 'linear-gradient(135deg, #475569 0%, #94a3b8 100%)',
      cancelled: 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
      draft: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)'
    };
    return gradients[status] || gradients.closed;
  };

  const getDaysRemaining = (closingDate) => {
    const today = new Date();
    const closing = new Date(closingDate);
    const diffTime = closing - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const filteredAndSortedTenders = tenders
    .filter(tender => {
      const matchesFilter = filter === 'all' || tender.status === filter;
      const matchesSearch = tender.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.referenceNumber?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'latest':
          return new Date(b.createdAt || b.publishedAt) - new Date(a.createdAt || a.publishedAt);

        case 'closing':
          return new Date(a.closingDate) - new Date(b.closingDate);
        default:
          return 0;
      }
    });

  const stats = {
    total: tenders.length,
    open: tenders.filter(t => t.status === 'open').length,
    closed: tenders.filter(t => t.status === 'closed').length,
    cancelled: tenders.filter(t => t.status === 'cancelled').length
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      y: -8,
      transition: {
        duration: 0.3
      }
    }
  };

  const statCardVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: "easeOut"
      }
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      padding: '0'
    }}>
      <Navbar />
      {/* Enhanced Header with Gradient */}
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        style={{
          background: `linear-gradient(rgba(15, 23, 42, 0.7), rgba(30, 64, 175, 0.6)), url("/wsu-gate.jpg")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          color: 'white',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Scroll Down Indicator */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 1, repeat: Infinity, repeatType: "reverse" }}
          style={{
            position: 'absolute',
            bottom: '40px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
            cursor: 'pointer'
          }}
          onClick={() => document.getElementById('about').scrollIntoView({ behavior: 'smooth' })}
        >
          <div style={{ fontSize: '2rem', color: 'white', opacity: 0.8 }}>
            ↓
          </div>
        </motion.div>
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
          borderRadius: '50%'
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: '-30%',
          left: '-5%',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
          borderRadius: '50%'
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '10px',
          backgroundImage: 'url("/wolaita-pattern.png")',
          backgroundRepeat: 'repeat-x',
          backgroundSize: 'contain',
          zIndex: 5,
          boxShadow: '0 -4px 20px rgba(0,0,0,0.2)'
        }}></div>

        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 20px', position: 'relative', zIndex: 1, width: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '32px' }}>
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8, type: "spring" }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}
            >
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                style={{
                  width: '100px',
                  height: '100px',
                  background: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(12px)',
                  borderRadius: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3.5rem',
                  border: '2px solid rgba(255, 255, 255, 0.4)',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
                }}
              >
                🏛️
              </motion.div>
              <div>
                <motion.h1
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.8 }}
                  style={{
                    fontSize: '4rem',
                    fontWeight: '900',
                    margin: '0 0 16px 0',
                    letterSpacing: '-1px',
                    textShadow: '0 4px 12px rgba(0,0,0,0.3)',
                    background: 'linear-gradient(to right, #ffffff, #e2e8f0)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  WSU Tendering System
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  style={{
                    fontSize: '1.5rem',
                    margin: 0,
                    opacity: 0.95,
                    fontWeight: '300',
                    maxWidth: '800px',
                    lineHeight: '1.6'
                  }}
                >
                  Wolaita Sodo University - Public Tender Portal
                </motion.p>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '100px' }}
                  transition={{ delay: 0.8, duration: 0.8 }}
                  style={{
                    height: '4px',
                    background: '#f59e0b', // Cultural accent color
                    margin: '24px auto 0',
                    borderRadius: '2px'
                  }}
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
              style={{ display: 'flex', gap: '20px', marginTop: '16px' }}
            >
              {!user ? (
                <>
                  <Link
                    to="/login"
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(10px)',
                      color: 'white',
                      padding: '16px 32px',
                      borderRadius: '16px',
                      textDecoration: 'none',
                      fontWeight: '700',
                      fontSize: '1.125rem',
                      transition: 'all 0.3s ease',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                    }}
                  >
                    🔐 Login
                  </Link>
                  <Link
                    to="/register"
                    style={{
                      background: '#f59e0b', // Changed to a warmer, more cultural accent
                      color: 'white',
                      padding: '16px 32px',
                      borderRadius: '16px',
                      textDecoration: 'none',
                      fontWeight: '700',
                      fontSize: '1.125rem',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
                      border: '1px solid #d97706',
                    }}
                  >
                    ✨ Sign Up
                  </Link>
                </>
              ) : (
                <Link
                  to="/dashboard"
                  style={{
                    background: 'white',
                    color: '#0f172a',
                    padding: '16px 40px',
                    borderRadius: '16px',
                    textDecoration: 'none',
                    fontWeight: '700',
                    fontSize: '1.125rem',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
                  }}
                >
                  📊 Go to Dashboard
                </Link>
              )}
            </motion.div>
          </div>
        </div>
      </motion.header>

      <About />

      {/* Main Content */}
      <main id="tenders" style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 20px' }}>
        {/* Enhanced Statistics Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '24px',
            marginBottom: '40px'
          }}
        >
          <motion.div variants={statCardVariants} style={{
            background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                  {stats.total}
                </div>
                <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                  Total Tenders
                </div>
              </div>
              <div style={{ fontSize: '3rem', opacity: 0.3 }}>📋</div>
            </div>
          </motion.div>

          <motion.div variants={statCardVariants} style={{
            background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                  {stats.open}
                </div>
                <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                  Open Tenders
                </div>
              </div>
              <div style={{ fontSize: '3rem', opacity: 0.3 }}>🟢</div>
            </div>
          </motion.div>

          <motion.div variants={statCardVariants} style={{
            background: 'linear-gradient(135deg, #475569 0%, #64748b 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(100, 116, 139, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                  {stats.closed}
                </div>
                <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                  Closed Tenders
                </div>
              </div>
              <div style={{ fontSize: '3rem', opacity: 0.3 }}>⚫</div>
            </div>
          </motion.div>
        </motion.div>

        {/* Advanced Search and Filter Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{
            background: 'white',
            padding: '20px', // Reduced padding
            borderRadius: '16px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            border: '1px solid #fed7aa', // Cultural border
            marginBottom: '24px'
          }}
        >
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search */}
            <div style={{ flex: '1', minWidth: '250px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                🔍 Search Tenders
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '0.9rem',
                  background: '#f9fafb',
                  transition: 'all 0.3s ease',
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b'; // Cultural accent
                  e.target.style.background = 'white';
                  e.target.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.background = '#f9fafb';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* Status Filter */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                📊 Status
              </label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                style={{
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '0.9rem',
                  background: '#f9fafb',
                  minWidth: '140px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b';
                  e.target.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.boxShadow = 'none';
                }}
              >
                <option value="all">All Tenders</option>
                <option value="open">🟢 Open</option>
                <option value="closed">⚫ Closed</option>
                <option value="cancelled">🔴 Cancelled</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                🔄 Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '0.9rem',
                  background: '#f9fafb',
                  minWidth: '140px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b';
                  e.target.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.boxShadow = 'none';
                }}
              >
                <option value="latest">📅 Latest First</option>

                <option value="closing">⏰ Closing Soon</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '22px' }}>
              <button
                onClick={() => setViewMode('grid')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: viewMode === 'grid' ? '#f59e0b' : '#f3f4f6',
                  color: viewMode === 'grid' ? 'white' : '#6b7280',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
              >
                ⊞ Grid
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: viewMode === 'list' ? '#f59e0b' : '#f3f4f6',
                  color: viewMode === 'list' ? 'white' : '#6b7280',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
              >
                ☰ List
              </button>
            </div>
          </div>
        </motion.div>

        {/* Tenders Display */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{
            background: 'white',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            border: '1px solid #e5e7eb'
          }}
        >
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '28px'
          }}>
            <h2 style={{
              fontSize: '1.75rem',
              fontWeight: '800',
              color: '#111827',
              margin: 0
            }}>
              📋 Available Tenders
            </h2>
            <div style={{
              fontSize: '0.9375rem',
              color: '#6b7280',
              fontWeight: '500'
            }}>
              Showing {filteredAndSortedTenders.length} of {tenders.length}
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                style={{
                  width: '60px',
                  height: '60px',
                  border: '4px solid #e5e7eb',
                  borderTop: '4px solid #3b82f6',
                  borderRadius: '50%',
                  margin: '0 auto 24px'
                }}
              ></motion.div>
              <p style={{ fontSize: '1.125rem', fontWeight: '600' }}>Loading tenders...</p>
            </div>
          ) : filteredAndSortedTenders.length === 0 ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}
            >
              <div style={{ fontSize: '5rem', marginBottom: '24px' }}>🔍</div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#374151', margin: '0 0 12px 0' }}>
                No tenders found
              </h3>
              <p style={{ fontSize: '1rem' }}>Try adjusting your search or filter criteria.</p>
            </motion.div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              style={{
                display: viewMode === 'grid' ? 'grid' : 'flex',
                gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(300px, 1fr))' : '1fr', // Smaller min-width
                flexDirection: viewMode === 'list' ? 'column' : 'unset',
                gap: '20px'
              }}
            >
              <AnimatePresence>
                {filteredAndSortedTenders.map((tender) => {
                  const daysRemaining = getDaysRemaining(tender.closingDate);
                  const isUrgent = daysRemaining > 0 && daysRemaining <= 7;

                  return (
                    <motion.div
                      key={tender._id}
                      variants={cardVariants}
                      whileHover="hover"
                      layout
                      style={{
                        background: 'white',
                        border: '1px solid #fed7aa', // Cultural border
                        borderRadius: '16px',
                        padding: '20px', // Reduced padding
                        boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer',
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      {/* Cultural Pattern Strip on Card */}
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '6px',
                        backgroundImage: 'url("/wolaita-pattern.png")',
                        backgroundRepeat: 'repeat-x',
                        backgroundSize: 'contain'
                      }}></div>
                      {/* Urgent Badge */}
                      {isUrgent && tender.status === 'open' && (
                        <div style={{
                          position: 'absolute',
                          top: '20px',
                          right: '20px',
                          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                          color: 'white',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          zIndex: 10,
                          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)'
                        }}>
                          ⚡ URGENT
                        </div>
                      )}

                      {/* Status Badge */}
                      <div style={{
                        position: 'absolute',
                        top: '20px',
                        right: isUrgent && tender.status === 'open' ? '100px' : '20px',
                        background: getStatusGradient(tender.status),
                        color: 'white',
                        padding: '8px 18px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        zIndex: 10
                      }}>
                        {tender.status}
                      </div>

                      <div style={{ marginTop: '36px' }}>
                        <h3 style={{
                          fontSize: '1.1rem', // Smaller font
                          fontWeight: '700',
                          color: '#111827',
                          margin: '0 0 8px 0',
                          lineHeight: '1.4',
                          paddingRight: '80px',
                          minHeight: '3em' // Consistent height
                        }}>
                          {tender.title}
                        </h3>
                        <p style={{
                          fontSize: '0.85rem', // Smaller font
                          color: '#6b7280',
                          margin: '0 0 16px 0',
                          lineHeight: '1.5',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          minHeight: '2.5em'
                        }}>
                          {tender.description}
                        </p>

                        {/* Key Information */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr',
                          gap: '12px',
                          marginBottom: '16px',
                          padding: '12px',
                          background: '#fff7ed', // Warm background
                          borderRadius: '10px',
                          border: '1px solid #ffedd5'
                        }}>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: '#9a3412', fontWeight: '600', marginBottom: '2px', textTransform: 'uppercase' }}>
                              ⏰ Closing Date
                            </div>
                            <div style={{ fontSize: '0.95rem', fontWeight: '700', color: '#ea580c' }}>
                              {new Date(tender.closingDate).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Call to Action */}
                        {tender.status === 'open' && (
                          <div style={{
                            padding: '16px',
                            background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                            borderRadius: '12px',
                            border: '1px solid #86efac',
                            marginTop: '20px'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <p style={{
                                  fontSize: '0.9375rem',
                                  fontWeight: '700',
                                  color: '#166534',
                                  margin: 0
                                }}>
                                  🟢 Open for Bidding
                                </p>
                                <p style={{
                                  fontSize: '0.8125rem',
                                  color: '#15803d',
                                  margin: '4px 0 0 0'
                                }}>
                                  {daysRemaining > 0
                                    ? `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left to submit your bid`
                                    : 'Closing today'}
                                </p>
                              </div>
                              {user && user.role === 'bidder' ? (
                                <Link
                                  to={`/dashboard/place-bid/${tender._id}`}
                                  style={{
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    color: 'white',
                                    padding: '12px 24px',
                                    borderRadius: '10px',
                                    textDecoration: 'none',
                                    fontWeight: '700',
                                    fontSize: '0.9375rem',
                                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                                    transition: 'all 0.3s ease',
                                    display: 'inline-block'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.transform = 'translateY(-2px)';
                                    e.target.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.transform = 'translateY(0)';
                                    e.target.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.3)';
                                  }}
                                >
                                  Place Bid →
                                </Link>
                              ) : user ? (
                                <span style={{
                                  background: '#e5e7eb',
                                  color: '#6b7280',
                                  padding: '12px 24px',
                                  borderRadius: '10px',
                                  fontWeight: '700',
                                  fontSize: '0.9375rem',
                                  display: 'inline-block',
                                  cursor: 'not-allowed'
                                }}>
                                  Bidder Only
                                </span>
                              ) : (
                                <Link
                                  to={`/login?redirect=/dashboard/place-bid/${tender._id}`}
                                  style={{
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    color: 'white',
                                    padding: '12px 24px',
                                    borderRadius: '10px',
                                    textDecoration: 'none',
                                    fontWeight: '700',
                                    fontSize: '0.9375rem',
                                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                                    transition: 'all 0.3s ease',
                                    display: 'inline-block'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.transform = 'translateY(-2px)';
                                    e.target.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.transform = 'translateY(0)';
                                    e.target.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.3)';
                                  }}
                                >
                                  Login to Bid →
                                </Link>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      </main>

      <ContactSection />
      <Footer />
      <AIAssistant />
    </div>
  );
};

export default PublicTenderBrowsing;

