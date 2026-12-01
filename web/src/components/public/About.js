import React from 'react';
import { motion } from 'framer-motion';

const About = () => {
    const features = [
        {
            icon: '🚀',
            title: 'Efficient Process',
            description: 'Streamlined tendering process from publication to award, reducing paperwork and processing time.'
        },
        {
            icon: '🛡️',
            title: 'Secure & Transparent',
            description: 'Built with advanced security measures ensuring fair play and complete transparency in all transactions.'
        },
        {
            icon: '📱',
            title: 'Digital Accessibility',
            description: 'Access tender documents, submit bids, and track status from anywhere, anytime.'
        }
    ];

    return (
        <section id="about" style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            padding: '100px 20px',
            background: 'white',
            overflow: 'hidden'
        }}>
            {/* Top Pattern Border */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '10px',
                backgroundImage: 'url("/wolaita-pattern.png")',
                backgroundRepeat: 'repeat-x',
                backgroundSize: 'contain',
                zIndex: 5,
                transform: 'rotate(180deg)', // Rotate for top border
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
            }}></div>

            <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '60px' }}>
                    {/* Text Content */}
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        style={{ flex: '1 1 500px' }}
                    >
                        <div style={{
                            display: 'inline-block',
                            padding: '8px 16px',
                            background: '#FFFBEB', // Light yellow
                            color: '#D90429', // Wolaita Red
                            borderRadius: '50px',
                            fontWeight: '600',
                            fontSize: '0.875rem',
                            marginBottom: '20px',
                            border: '1px solid #FFD700' // Wolaita Yellow
                        }}>
                            ABOUT US
                        </div>
                        <h2 style={{
                            fontSize: '3rem', // Larger title
                            fontWeight: '800',
                            color: '#111827',
                            marginBottom: '24px',
                            lineHeight: '1.2'
                        }}>
                            Modernizing Procurement at <span style={{ color: '#D90429' }}>Wolaita Sodo University</span>
                        </h2>
                        <p style={{ fontSize: '1.25rem', color: '#4b5563', lineHeight: '1.8', marginBottom: '32px' }}>
                            The WSU Tendering System represents a significant leap forward in how we handle public procurement.
                            Our platform connects qualified suppliers with university requirements through a transparent,
                            efficient, and digital-first approach.
                        </p>
                        <p style={{ fontSize: '1.25rem', color: '#4b5563', lineHeight: '1.8', marginBottom: '32px' }}>
                            We are committed to fostering fair competition and ensuring value for money in all our
                            procurement activities.
                        </p>

                        <div style={{ display: 'flex', gap: '40px' }}>
                            <div>
                                <div style={{ fontSize: '3rem', fontWeight: '800', color: '#000000' }}>500+</div>
                                <div style={{ color: '#6b7280', fontWeight: '500', fontSize: '1.125rem' }}>Successful Tenders</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '3rem', fontWeight: '800', color: '#000000' }}>1k+</div>
                                <div style={{ color: '#6b7280', fontWeight: '500', fontSize: '1.125rem' }}>Registered Bidders</div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Image/Visual */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        style={{ flex: '1 1 400px', position: 'relative' }}
                    >
                        <div style={{
                            position: 'relative',
                            borderRadius: '24px',
                            overflow: 'hidden',
                            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                            background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)', // Warm gradient
                            padding: '40px',
                            minHeight: '500px', // Taller card
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            border: '1px solid #fed7aa'
                        }}>
                            <div style={{
                                position: 'absolute',
                                top: '-50px',
                                right: '-50px',
                                width: '200px',
                                height: '200px',
                                background: 'rgba(245, 158, 11, 0.1)',
                                borderRadius: '50%'
                            }}></div>

                            {features.map((feature, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: index * 0.2 }}
                                    style={{
                                        background: 'white',
                                        padding: '24px',
                                        borderRadius: '16px',
                                        marginBottom: '24px',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '20px',
                                        borderLeft: '5px solid #D90429', // Wolaita Red
                                        position: 'relative',
                                        overflow: 'hidden'
                                    }}
                                >
                                    {/* Dinguza Accent Strip */}
                                    <div style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: '4px',
                                        background: 'linear-gradient(to bottom, #D90429 33%, #FFD700 33%, #FFD700 66%, #000000 66%)'
                                    }}></div>
                                    <div style={{ fontSize: '2.5rem' }}>{feature.icon}</div>
                                    <div>
                                        <h4 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: '700', color: '#D90429' }}>{feature.title}</h4>
                                        <p style={{ margin: 0, fontSize: '1rem', color: '#64748b', lineHeight: '1.6' }}>{feature.description}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Bottom Pattern Border */}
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
                boxShadow: '0 -4px 20px rgba(0,0,0,0.1)'
            }}></div>
        </section>
    );
};

export default About;
