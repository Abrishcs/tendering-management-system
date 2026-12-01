import React from 'react';
import { Box, Container, Typography, Grid, Card, CardContent, CardMedia, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import Footer from './Footer';

const AboutDevelopers = () => {
    const developers = [
        {
            name: 'Section 1 Group 6',
            role: 'Development Team',
            image: '/developers.jpg', // Using the copied image
            description: 'We are a dedicated team of students from Section 1, Group 6, committed to building robust and efficient software solutions. This Tendering System is a testament to our hard work and collaboration.',
            phone: '0963268950',
            email: 'abrehamcheru15@gmail.com'
        },
        {
            name: 'Mr. Paulos Bogale',
            role: 'Project Advisor',
            image: '/advisor.jpg',
            description: 'Our esteemed advisor who provided invaluable guidance and mentorship throughout the development of this project. His expertise helped shape the system into a professional solution.'
        }
    ];

    return (
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f8fafc' }}>
            {/* Navigation Bar (Simplified for Public Page) */}
            <Box sx={{ bgcolor: 'white', py: 2, px: 3, boxShadow: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="h5" component={Link} to="/" sx={{ textDecoration: 'none', color: '#0f172a', fontWeight: 'bold' }}>
                        🏛️ WSU Tendering
                    </Typography>
                </Box>
                <Button component={Link} to="/" variant="outlined">
                    Back to Home
                </Button>
            </Box>

            <Container maxWidth="lg" sx={{ flexGrow: 1, py: 8 }}>
                <Box sx={{ textAlign: 'center', mb: 8 }}>
                    <Typography variant="h3" component="h1" sx={{ fontWeight: 'bold', color: '#0f172a', mb: 2 }}>
                        Meet the Developers
                    </Typography>
                    <Typography variant="h6" sx={{ color: '#64748b', maxWidth: '800px', mx: 'auto' }}>
                        The minds behind the Wolaita Sodo University Tendering System.
                    </Typography>
                </Box>

                <Grid container spacing={4} justifyContent="center">
                    {developers.map((dev, index) => (
                        <Grid item xs={12} md={8} key={index}>
                            <Card sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, overflow: 'hidden', borderRadius: 4, boxShadow: 3 }}>
                                <CardMedia
                                    component="img"
                                    sx={{ width: { xs: '100%', md: '50%' }, height: { xs: 400, md: 'auto' }, objectFit: 'cover' }}
                                    image={dev.image}
                                    alt={dev.name}
                                />
                                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 4, width: { xs: '100%', md: '50%' } }}>
                                    <CardContent>
                                        <Typography component="div" variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                                            {dev.name}
                                        </Typography>
                                        <Typography variant="subtitle1" color="primary" sx={{ mb: 3, fontWeight: 'medium' }}>
                                            {dev.role}
                                        </Typography>
                                        <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8, fontSize: '1.1rem', mb: 3 }}>
                                            {dev.description}
                                        </Typography>

                                        <Box sx={{ mt: 2, borderTop: '1px solid #e2e8f0', pt: 2 }}>
                                            <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: '#475569' }}>
                                                <span>📞</span> {dev.phone}
                                            </Typography>
                                            <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#475569' }}>
                                                <span>✉️</span> {dev.email}
                                            </Typography>
                                        </Box>
                                    </CardContent>
                                </Box>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Container>

            <Footer />
        </Box>
    );
};

export default AboutDevelopers;
