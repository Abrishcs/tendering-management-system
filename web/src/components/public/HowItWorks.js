import React from 'react';
import { motion } from 'framer-motion';

const HowItWorks = () => {
    const steps = [
        {
            id: 1,
            title: 'Register & Verify',
            description: 'Create your supplier account and upload necessary business documents for verification.',
            icon: '📝'
        },
        {
            id: 2,
            title: 'Browse Tenders',
            description: 'Search through available tenders, filter by category, and find opportunities that match your business.',
            icon: '🔍'
        },
        {
            id: 3,
            title: 'Submit Proposal',
            description: 'Download documents, prepare your technical and financial offers, and submit them securely online.',
            icon: '📤'
        },
        {
            id: 4,
            title: 'Win & Deliver',
            description: 'Track your bid status. If awarded, sign the contract digitally and commence the project.',
            icon: '🏆'
        }
    ];

    return (
        <section style={{
            padding: '100px 20px',
            background: 'white',
            position: 'relative',
            overflow: 'hidden'
        }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                <div style={{ textAlign: 'center', marginBottom: '60px' }}>
                    <div style={{
                        display: 'inline-block',
                        padding: '8px 16px',
                        background: '#fff7ed',
                        color: '#d97706',
                        borderRadius: '50px',
                        fontWeight: '600',
                        fontSize: '0.875rem',
                        marginBottom: '20px',
                        border: '1px solid #fed7aa'
                    }}>
                        PROCESS GUIDE
                    </div>
                    <h2 style={{
                        fontSize: '2.5rem',
                        fontWeight: '800',
                        color: '#111827',
                        marginBottom: '16px'
                    }}>
                        How to <span style={{ color: '#d97706' }}>Participate</span>
                    </h2>
                    <p style={{ fontSize: '1.125rem', color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>
                        Follow these simple steps to start doing business with Wolaita Sodo University.
                    </p>
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '30px',
                    position: 'relative'
                }}>
                    {/* Connecting Line (Desktop only) */}
                    <div style={{
                        position: 'absolute',
                        top: '40px',
                        left: '10%',
                        right: '10%',
                        height: '2px',
                        background: '#fed7aa',
                        zIndex: 0,
                        display: 'none', // Hidden on mobile, shown via media query if possible, but inline styles make media queries hard. We'll keep it simple.
                    }}></div>

                    {steps.map((step, index) => (
                        <motion.div
                            key={step.id}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.2 }}
                            style={{
                                background: 'white',
                                padding: '30px',
                                borderRadius: '20px',
                                border: '1px solid #f3f4f6',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
                                textAlign: 'center',
                                position: 'relative',
                                zIndex: 1,
                                transition: 'transform 0.3s ease',
                                cursor: 'default'
                            }}
                            whileHover={{ y: -10, borderColor: '#fed7aa' }}
                        >
                            <div style={{
                                width: '80px',
                                height: '80px',
                                background: '#fff7ed',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '2.5rem',
                                margin: '0 auto 24px',
                                border: '2px solid #fed7aa',
                                position: 'relative'
                            }}>
                                {step.icon}
                                <div style={{
                                    position: 'absolute',
                                    top: '-5px',
                                    right: '-5px',
                                    width: '30px',
                                    height: '30px',
                                    background: '#f59e0b',
                                    borderRadius: '50%',
                                    color: 'white',
                                    fontSize: '1rem',
                                    fontWeight: '700',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '2px solid white'
                                }}>
                                    {step.id}
                                </div>
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', marginBottom: '12px' }}>
                                {step.title}
                            </h3>
                            <p style={{ color: '#64748b', lineHeight: '1.6', fontSize: '0.95rem' }}>
                                {step.description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default HowItWorks;
