import React from 'react';
import { motion } from 'framer-motion';

const ContactSection = () => {
    return (
        <section id="contact" style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            padding: '60px 20px', // Reduced padding
            background: '#fff7ed',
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
                transform: 'rotate(180deg)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
            }}></div>

            <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    style={{ textAlign: 'center', marginBottom: '40px' }} // Reduced margin
                >
                    <div style={{
                        display: 'inline-block',
                        padding: '6px 14px', // Smaller padding
                        background: '#FFFBEB',
                        color: '#D90429',
                        borderRadius: '50px',
                        fontWeight: '600',
                        fontSize: '0.8rem', // Smaller font
                        marginBottom: '16px',
                        border: '1px solid #FFD700',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                    }}>
                        CONTACT US
                    </div>
                    <h2 style={{
                        fontSize: '2.25rem', // Smaller title
                        fontWeight: '800',
                        color: '#111827',
                        marginBottom: '12px'
                    }}>
                        Get in Touch & <span style={{ color: '#D90429' }}>Find Us</span>
                    </h2>
                    <p style={{ fontSize: '1rem', color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>
                        Have questions? Visit our office or contact our support team.
                    </p>
                </motion.div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '30px', // Reduced gap
                    alignItems: 'start'
                }}>
                    {/* Contact Info Cards */}
                    <div style={{ display: 'grid', gap: '16px' }}> {/* Reduced gap */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.2 }}
                            style={{
                                background: 'white',
                                padding: '20px', // Reduced padding
                                borderRadius: '16px',
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                                display: 'flex',
                                alignItems: 'center', // Center vertically
                                gap: '16px',
                                borderLeft: '5px solid #D90429',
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
                            <div style={{
                                background: '#FFFBEB',
                                padding: '12px',
                                borderRadius: '10px',
                                fontSize: '1.25rem',
                                color: '#D90429'
                            }}>
                                📍
                            </div>
                            <div>
                                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>Visit Us</h3>
                                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                                    Wolaita Sodo University, Main Campus
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.3 }}
                            style={{
                                background: 'white',
                                padding: '20px',
                                borderRadius: '16px',
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                borderLeft: '5px solid #D90429',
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
                            <div style={{
                                background: '#FFFBEB',
                                padding: '12px',
                                borderRadius: '10px',
                                fontSize: '1.25rem',
                                color: '#D90429'
                            }}>
                                📞
                            </div>
                            <div>
                                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>Call Us</h3>
                                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                                    +251 46 551 4333 / +251 46 551 4334
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.4 }}
                            style={{
                                background: 'white',
                                padding: '20px',
                                borderRadius: '16px',
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                borderLeft: '5px solid #D90429',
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
                            <div style={{
                                background: '#FFFBEB',
                                padding: '12px',
                                borderRadius: '10px',
                                fontSize: '1.25rem',
                                color: '#D90429'
                            }}>
                                ✉️
                            </div>
                            <div>
                                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>Email Us</h3>
                                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                                    info@wsu.edu.et
                                </p>
                            </div>
                        </motion.div>
                    </div>

                    {/* Map */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.4 }}
                        style={{
                            height: '300px', // Fixed smaller height
                            background: 'white',
                            padding: '8px',
                            borderRadius: '20px',
                            boxShadow: '0 10px 20px rgba(0, 0, 0, 0.05)',
                            border: '1px solid #fed7aa'
                        }}
                    >
                        <iframe
                            title="Wolaita Sodo University Map"
                            width="100%"
                            height="100%"
                            style={{ border: 0, borderRadius: '16px' }}
                            loading="lazy"
                            allowFullScreen
                            src="https://maps.google.com/maps?q=Wolaita+Sodo+University&t=&z=15&ie=UTF8&iwloc=&output=embed"
                        ></iframe>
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

export default ContactSection;
