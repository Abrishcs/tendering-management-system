import { createTheme, alpha } from '@mui/material/styles';

// Premium Corporate Palette
const primaryColor = '#67e8f9'; // Blue 600 - Vibrant Corporate Blue
const secondaryColor = '#0891b2'; // Cyan 500 - Fresh Accent
const accentColor = '#f59e0b'; // Amber 500

const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: primaryColor,
            light: '#60a5fa', // Blue 400
            dark: '#0e7490', // Cyan 700
            contrastText: '#ffffff',
        },
        secondary: {
            main: secondaryColor,
            light: '#67e8f9', // Cyan 300
            dark: '#0891b2', // Cyan 600
            contrastText: '#ffffff',
        },
        background: {
            default: '#f8fafc', // Slate 50
            paper: '#ffffff',
        },
        text: {
            primary: '#1e293b', // Slate 800
            secondary: '#64748b', // Slate 500
        },
        success: {
            main: '#10b981', // Emerald 500
        },
        error: {
            main: '#ef4444', // Red 500
        },
        warning: {
            main: '#f59e0b', // Amber 500
        },
        info: {
            main: '#0ea5e9', // Sky 500
        },
        divider: '#e2e8f0', // Slate 200
    },
    typography: {
        fontFamily: '"Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        h1: {
            fontWeight: 700,
            fontSize: '2.5rem',
            letterSpacing: '-0.02em',
            color: primaryColor,
        },
        h2: {
            fontWeight: 700,
            fontSize: '2rem',
            letterSpacing: '-0.01em',
            color: primaryColor,
        },
        h3: {
            fontWeight: 600,
            fontSize: '1.75rem',
            color: primaryColor,
        },
        h4: {
            fontWeight: 600,
            fontSize: '1.5rem',
            color: primaryColor,
        },
        h5: {
            fontWeight: 600,
            fontSize: '1.25rem',
            color: primaryColor,
        },
        h6: {
            fontWeight: 600,
            fontSize: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
        },
        subtitle1: {
            fontSize: '1rem',
            color: '#475569', // Slate 600
        },
        body1: {
            fontSize: '1rem',
            lineHeight: 1.6,
            color: '#334155', // Slate 700
        },
        button: {
            fontWeight: 600,
            textTransform: 'none', // No uppercase buttons
            letterSpacing: '0.01em',
        },
    },
    shape: {
        borderRadius: 12, // More rounded corners for modern feel
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: '8px',
                    padding: '10px 24px',
                    boxShadow: 'none',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    },
                },
                containedPrimary: {
                    background: `linear-gradient(135deg, ${primaryColor} 0%, #1e293b 100%)`,
                    '&:hover': {
                        background: `linear-gradient(135deg, #1e293b 0%, ${primaryColor} 100%)`,
                    },
                },
                containedSecondary: {
                    background: `linear-gradient(135deg, ${secondaryColor} 0%, #2563eb 100%)`,
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none', // Remove default gradient in dark mode if switched
                },
                elevation1: {
                    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)', // Tailwind shadow-sm
                },
                elevation2: {
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', // Tailwind shadow-md
                },
                elevation3: {
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)', // Tailwind shadow-lg
                },
                rounded: {
                    borderRadius: '16px',
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                    transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                    '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    },
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    '& .MuiOutlinedInput-root': {
                        borderRadius: '10px',
                        '& fieldset': {
                            borderColor: '#cbd5e1', // Slate 300
                        },
                        '&:hover fieldset': {
                            borderColor: '#94a3b8', // Slate 400
                        },
                        '&.Mui-focused fieldset': {
                            borderColor: secondaryColor,
                            borderWidth: '2px',
                        },
                    },
                },
            },
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    backgroundColor: 'rgba(255, 255, 255, 0.8)', // Glassmorphism
                    backdropFilter: 'blur(12px)',
                    color: primaryColor,
                    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.05)',
                    borderBottom: '1px solid #f1f5f9',
                },
            },
        },
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    backgroundColor: '#ffffff',
                    borderRight: '1px solid #f1f5f9',
                },
            },
        },
        MuiTableCell: {
            styleOverrides: {
                head: {
                    fontWeight: 600,
                    backgroundColor: '#f8fafc',
                    color: '#475569',
                    borderBottom: '2px solid #e2e8f0',
                },
                body: {
                    color: '#334155',
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                    borderRadius: '8px',
                },
                filled: {
                    border: '1px solid transparent',
                },
                outlined: {
                    border: '1px solid #e2e8f0',
                    backgroundColor: 'transparent',
                },
            },
        },
    },
});

export default theme;
