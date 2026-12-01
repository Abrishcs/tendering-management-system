import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/AuthContext';

const Navbar = () => {
    const { user } = useAuth();
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToSection = (id) => {
        if (location.pathname !== '/') {
            navigate('/');
            setTimeout(() => {
                const element = document.getElementById(id);
                if (element) element.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } else {
            const element = document.getElementById(id);
            if (element) element.scrollIntoView({ behavior: 'smooth' });
        }
        setMobileMenuOpen(false);
    };

    const navLinks = [
        { name: 'Home', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
        { name: 'About', action: () => scrollToSection('about') },
        { name: 'Tenders', action: () => scrollToSection('tenders') },
        { name: 'Contact', action: () => scrollToSection('contact') },
    ];

    return (
        <motion.nav
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.5 }}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 1000,
                background: scrolled ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
                backdropFilter: scrolled ? 'blur(10px)' : 'none',
                boxShadow: scrolled ? '0 4px 20px rgba(0, 0, 0, 0.05)' : 'none',
                padding: '16px 0',
                transition: 'all 0.3s ease'
            }}
        >
            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Logo */}
                <div
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
                >
                    <div style={{
                        width: '40px',
                        height: '40px',
                        background: scrolled ? 'linear-gradient(135deg, #0f172a 0%, #1e40af 100%)' : 'rgba(255, 255, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        color: 'white',
                        border: scrolled ? 'none' : '1px solid rgba(255, 255, 255, 0.3)'
                    }}>
                        🏛️
                    </div>
                    <span style={{
                        fontSize: '1.25rem',
                        fontWeight: '800',
                        color: scrolled ? '#0f172a' : 'white',
                        letterSpacing: '-0.5px'
                    }}>
                        WSU Tendering
                    </span>
                </div>

                {/* Desktop Links */}
                <div style={{ display: 'none', md: { display: 'flex' } }} className="desktop-menu">
                    <style>{`
                @media (min-width: 768px) {
                    .desktop-menu { display: flex !important; gap: 32px; align-items: center; }
                    .mobile-toggle { display: none !important; }
                }
            `}</style>
                    {navLinks.map((link) => (
                        <button
                            key={link.name}
                            onClick={link.action}
                            style={{
                                background: 'none',
                                border: 'none',
                                fontSize: '1rem',
                                fontWeight: '600',
                                color: scrolled ? '#4b5563' : 'rgba(255, 255, 255, 0.9)',
                                cursor: 'pointer',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.target.style.color = scrolled ? '#1e40af' : 'white';
                                e.target.style.background = scrolled ? '#f3f4f6' : 'rgba(255, 255, 255, 0.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.target.style.color = scrolled ? '#4b5563' : 'rgba(255, 255, 255, 0.9)';
                                e.target.style.background = 'none';
                            }}
                        >
                            {link.name}
                        </button>
                    ))}
                </div>

                {/* Auth Buttons */}
                <div className="desktop-menu" style={{ display: 'none' }}>
                    {!user ? (
                        <>
                            <Link to="/login" style={{
                                textDecoration: 'none',
                                color: scrolled ? '#4b5563' : 'white',
                                fontWeight: '600',
                                marginRight: '16px',
                                padding: '10px 20px',
                                borderRadius: '8px',
                                transition: 'all 0.2s ease'
                            }}
                                onMouseEnter={(e) => e.target.style.background = scrolled ? '#f3f4f6' : 'rgba(255, 255, 255, 0.1)'}
                                onMouseLeave={(e) => e.target.style.background = 'none'}
                            >
                                Login
                            </Link>
                            <Link to="/register" style={{
                                textDecoration: 'none',
                                background: '#3b82f6',
                                color: 'white',
                                fontWeight: '600',
                                padding: '10px 24px',
                                borderRadius: '8px',
                                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                                transition: 'all 0.2s ease'
                            }}
                                onMouseEnter={(e) => {
                                    e.target.style.background = '#2563eb';
                                    e.target.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.background = '#3b82f6';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                Sign Up
                            </Link>
                        </>
                    ) : (
                        <Link to="/dashboard" style={{
                            textDecoration: 'none',
                            background: scrolled ? '#0f172a' : 'rgba(255, 255, 255, 0.2)',
                            backdropFilter: 'blur(10px)',
                            color: 'white',
                            fontWeight: '600',
                            padding: '10px 24px',
                            borderRadius: '8px',
                            border: scrolled ? 'none' : '1px solid rgba(255, 255, 255, 0.3)',
                            transition: 'all 0.2s ease'
                        }}>
                            Dashboard
                        </Link>
                    )}
                </div>

                {/* Mobile Toggle */}
                <button
                    className="mobile-toggle"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: scrolled ? '#0f172a' : 'white',
                        fontSize: '1.5rem',
                        cursor: 'pointer',
                        padding: '8px'
                    }}
                >
                    {mobileMenuOpen ? '✕' : '☰'}
                </button>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{
                            background: 'white',
                            borderBottom: '1px solid #e5e7eb',
                            overflow: 'hidden'
                        }}
                    >
                        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {navLinks.map((link) => (
                                <button
                                    key={link.name}
                                    onClick={link.action}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        textAlign: 'left',
                                        fontSize: '1.125rem',
                                        fontWeight: '600',
                                        color: '#374151',
                                        padding: '12px',
                                        borderRadius: '8px'
                                    }}
                                >
                                    {link.name}
                                </button>
                            ))}
                            <div style={{ height: '1px', background: '#e5e7eb', margin: '8px 0' }}></div>
                            {!user ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <Link to="/login" style={{
                                        textAlign: 'center',
                                        textDecoration: 'none',
                                        color: '#374151',
                                        fontWeight: '600',
                                        padding: '12px',
                                        background: '#f3f4f6',
                                        borderRadius: '8px'
                                    }}>
                                        Login
                                    </Link>
                                    <Link to="/register" style={{
                                        textAlign: 'center',
                                        textDecoration: 'none',
                                        background: '#3b82f6',
                                        color: 'white',
                                        fontWeight: '600',
                                        padding: '12px',
                                        borderRadius: '8px'
                                    }}>
                                        Sign Up
                                    </Link>
                                </div>
                            ) : (
                                <Link to="/dashboard" style={{
                                    textAlign: 'center',
                                    textDecoration: 'none',
                                    background: '#0f172a',
                                    color: 'white',
                                    fontWeight: '600',
                                    padding: '12px',
                                    borderRadius: '8px'
                                }}>
                                    Dashboard
                                </Link>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.nav>
    );
};

export default Navbar;
