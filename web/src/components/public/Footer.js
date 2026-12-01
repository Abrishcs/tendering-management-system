import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    return (
        <footer style={{ background: '#0f172a', color: 'white', paddingTop: '40px', paddingBottom: '20px', position: 'relative' }}>
            {/* Top Pattern Border */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '12px',
                backgroundImage: 'url("/wolaita-pattern.png")',
                backgroundRepeat: 'repeat-x',
                backgroundSize: 'contain',
                zIndex: 5
            }}></div>

            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    {/* Brand */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                            <div style={{ fontSize: '1.5rem' }}>🏛️</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: '800' }}>WSU Tendering</div>
                        </div>
                        <p style={{ color: '#94a3b8', lineHeight: '1.5', marginBottom: '16px', fontSize: '0.9rem' }}>
                            The official public procurement portal for Wolaita Sodo University.
                        </p>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            {['facebook', 'twitter', 'linkedin', 'instagram'].map(social => (
                                <a key={social} href={`#${social}`} style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: 'rgba(255,255,255,0.1)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    textDecoration: 'none',
                                    transition: 'all 0.3s ease',
                                    border: '1px solid transparent',
                                    fontSize: '0.8rem'
                                }}
                                    onMouseEnter={(e) => {
                                        e.target.style.background = '#f59e0b';
                                        e.target.style.color = 'white';
                                        e.target.style.transform = 'translateY(-2px)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.background = 'rgba(255,255,255,0.1)';
                                        e.target.style.color = 'white';
                                        e.target.style.transform = 'translateY(0)';
                                    }}
                                >
                                    <span style={{ textTransform: 'capitalize' }}>{social[0]}</span>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '16px', color: '#f59e0b' }}>Quick Links</h3>
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.9rem' }}>
                            {[
                                { name: 'Home', to: '/' },
                                { name: 'Available Tenders', to: '/#tenders' },
                                { name: 'Bidder Registration', to: '/register' },
                                { name: 'Login', to: '/login' },
                                { name: 'Help Center', to: '#' }
                            ].map(link => (
                                <li key={link.name} style={{ marginBottom: '8px' }}>
                                    <Link
                                        to={link.to}
                                        style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }}
                                        onMouseEnter={(e) => e.target.style.color = '#f59e0b'}
                                        onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
                                    >
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '16px', color: '#f59e0b' }}>Contact Us</h3>
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.9rem' }}>
                            <li style={{ marginBottom: '12px', display: 'flex', gap: '8px', color: '#94a3b8' }}>
                                <span>📍</span>
                                <span>Wolaita Sodo University, P.O. Box 138</span>
                            </li>
                            <li style={{ marginBottom: '12px', display: 'flex', gap: '8px', color: '#94a3b8' }}>
                                <span>📞</span>
                                <span>+251 46 551 4333</span>
                            </li>
                            <li style={{ marginBottom: '12px', display: 'flex', gap: '8px', color: '#94a3b8' }}>
                                <span>✉️</span>
                                <span>procurement@wsu.edu.et</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div style={{ borderTop: '1px solid #1e293b', paddingTop: '20px', textAlign: 'center', color: '#64748b', fontSize: '0.8rem' }}>
                    <p style={{ margin: 0 }}>&copy; {new Date().getFullYear()} Wolaita Sodo University. All rights reserved.</p>
                    <p style={{ margin: '15px 0 0' }}>
                        <Link
                            to="/about-developers"
                            style={{
                                display: 'inline-block',
                                padding: '8px 16px',
                                background: 'rgba(255, 255, 255, 0.1)',
                                color: '#f8fafc',
                                textDecoration: 'none',
                                borderRadius: '20px',
                                fontWeight: 'bold',
                                fontSize: '0.85rem',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.target.style.background = '#f59e0b';
                                e.target.style.borderColor = '#f59e0b';
                                e.target.style.color = 'white';
                                e.target.style.transform = 'translateY(-2px)';
                            }}
                            onMouseLeave={(e) => {
                                e.target.style.background = 'rgba(255, 255, 255, 0.1)';
                                e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                                e.target.style.color = '#f8fafc';
                                e.target.style.transform = 'translateY(0)';
                            }}
                        >
                            Developed by Section 1 Group 6 Members
                        </Link>
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
