import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    IconButton,
    Badge,
    Menu,
    MenuItem,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    Avatar,
    Typography,
    Box,
    Divider,
    Button,
    CircularProgress,
    useTheme
} from '@mui/material';
import {
    Notifications as NotificationsIcon,
    Person as PersonIcon,
    Email as EmailIcon,
    Campaign as CampaignIcon,
    Payment as PaymentIcon,
    CheckCircle as CheckCircleIcon,
    Warning as WarningIcon,
    Schedule as ScheduleIcon,
    DoneAll as DoneAllIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns'; // You might need to install date-fns or use a simple helper
import { API_BASE_URL } from '../../config/api';

const NotificationBell = () => {
    const theme = useTheme();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [anchorEl, setAnchorEl] = useState(null);
    const [loading, setLoading] = useState(false);
    const open = Boolean(anchorEl);

    // Fetch notifications
    const fetchNotifications = async () => {
        try {
            const token = sessionStorage.getItem('token');
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/api/notifications?limit=10`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await response.json();
            if (data.success) {
                setNotifications(data.data);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    // Fetch unread count
    const fetchUnreadCount = async () => {
        try {
            const token = sessionStorage.getItem('token');
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/api/notifications/unread-count`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await response.json();
            if (data.success) {
                setUnreadCount(data.count);
            }
        } catch (error) {
            console.error('Error fetching unread count:', error);
        }
    };

    // Mark notification as read
    const markAsRead = async (id) => {
        try {
            const token = sessionStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.ok) {
                fetchNotifications();
                fetchUnreadCount();
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    // Mark all as read
    const markAllAsRead = async () => {
        try {
            setLoading(true);
            const token = sessionStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/api/notifications/mark-all-read`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.ok) {
                fetchNotifications();
                fetchUnreadCount();
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        } finally {
            setLoading(false);
        }
    };

    // Initial fetch
    useEffect(() => {
        fetchNotifications();
        fetchUnreadCount();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Socket.io Real-time Updates
    useEffect(() => {
        const token = sessionStorage.getItem('token');
        if (!token) return;

        let userId = null;
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            userId = JSON.parse(jsonPayload).id;
        } catch (e) {
            console.error('Error decoding token for socket:', e);
        }

        if (!userId) return;

        import('socket.io-client').then(({ io }) => {
            const socket = io(API_BASE_URL);

            socket.on('connect', () => {
                console.log('🔌 Connected to notification socket');
                socket.emit('join', userId);
            });

            socket.on('notification', (newNotification) => {
                console.log('🔔 New notification received:', newNotification);
                setNotifications(prev => [newNotification, ...prev]);
                setUnreadCount(prev => prev + 1);
            });

            return () => {
                socket.disconnect();
            };
        }).catch(err => {
            console.error('Failed to load socket.io-client:', err);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Auto-refresh every 30 seconds (Fallback)
    useEffect(() => {
        const interval = setInterval(() => {
            fetchNotifications();
            fetchUnreadCount();
        }, 30000);

        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleClick = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleNotificationClick = (notif) => {
        if (!notif.read) markAsRead(notif._id);
        handleClose();
        // Navigate if needed, e.g., navigate(`/dashboard/tenders/${notif.relatedId}`)
    };

    const formatTime = (date) => {
        try {
            return formatDistanceToNow(new Date(date), { addSuffix: true });
        } catch (e) {
            return new Date(date).toLocaleDateString();
        }
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'bidder_registered': return <PersonIcon color="primary" />;
            case 'bid_submitted': return <EmailIcon color="info" />;
            case 'tender_published': return <CampaignIcon color="secondary" />;
            case 'payment_submitted': return <PaymentIcon color="warning" />;
            case 'payment_approved': return <CheckCircleIcon color="success" />;
            case 'user_approved': return <CheckCircleIcon color="success" />;
            case 'complaint_filed': return <WarningIcon color="error" />;
            case 'tender_deadline': return <ScheduleIcon color="error" />;
            case 'bid_reviewed': return <DoneAllIcon color="info" />;
            case 'tender_closed': return <ScheduleIcon color="error" />;
            case 'tender_cancelled': return <WarningIcon color="error" />;
            case 'tender_extended': return <ScheduleIcon color="info" />;
            case 'financial_report_submitted': return <PaymentIcon color="success" />;
            case 'technical_report_submitted': return <CheckCircleIcon color="success" />;
            case 'technical_passed': return <CheckCircleIcon color="success" />;
            case 'tender_awarded_confirmed': return <CampaignIcon color="primary" />;
            case 'bid_awarded_pending': return <CampaignIcon color="warning" />;
            case 'bid_rejected': return <WarningIcon color="error" />;
            case 'complaint_updated': return <WarningIcon color="info" />;
            default: return <NotificationsIcon color="action" />;
        }
    };

    return (
        <>
            <IconButton
                color="inherit"
                onClick={handleClick}
                aria-controls={open ? 'notification-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={open ? 'true' : undefined}
            >
                <Badge badgeContent={unreadCount} color="error">
                    <NotificationsIcon />
                </Badge>
            </IconButton>

            <Menu
                anchorEl={anchorEl}
                id="notification-menu"
                open={open}
                onClose={handleClose}
                onClick={null}
                PaperProps={{
                    elevation: 0,
                    sx: {
                        overflow: 'visible',
                        filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                        mt: 1.5,
                        width: 360,
                        maxHeight: 480,
                        '&:before': {
                            content: '""',
                            display: 'block',
                            position: 'absolute',
                            top: 0,
                            right: 14,
                            width: 10,
                            height: 10,
                            bgcolor: 'background.paper',
                            transform: 'translateY(-50%) rotate(45deg)',
                            zIndex: 0,
                        },
                    },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                        Notifications
                    </Typography>
                    {unreadCount > 0 && (
                        <Button
                            size="small"
                            onClick={markAllAsRead}
                            disabled={loading}
                            sx={{ textTransform: 'none' }}
                        >
                            {loading ? 'Marking...' : 'Mark all read'}
                        </Button>
                    )}
                </Box>
                <Divider />

                <List sx={{ p: 0, maxHeight: 350, overflow: 'auto' }}>
                    {notifications.length === 0 ? (
                        <Box sx={{ p: 4, textAlign: 'center' }}>
                            <NotificationsIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                            <Typography variant="body2" color="text.secondary">
                                No notifications yet
                            </Typography>
                        </Box>
                    ) : (
                        notifications.map((notif) => [
                            <MenuItem
                                key={notif._id}
                                onClick={() => handleNotificationClick(notif)}
                                sx={{
                                    py: 1.5,
                                    px: 2,
                                    bgcolor: notif.read ? 'transparent' : 'action.hover',
                                    '&:hover': { bgcolor: 'action.selected' }
                                }}
                            >
                                <ListItemAvatar>
                                    <Avatar sx={{ bgcolor: 'transparent' }}>
                                        {getNotificationIcon(notif.type)}
                                    </Avatar>
                                </ListItemAvatar>
                                <ListItemText
                                    primary={
                                        <Typography variant="body2" fontWeight={notif.read ? 400 : 600} color="text.primary">
                                            {notif.title}
                                        </Typography>
                                    }
                                    secondary={
                                        <React.Fragment>
                                            <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.2 }}>
                                                {notif.message}
                                            </Typography>
                                            <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: 'block', fontSize: '0.7rem' }}>
                                                {formatTime(notif.createdAt)}
                                            </Typography>
                                        </React.Fragment>
                                    }
                                />
                                {!notif.read && (
                                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', ml: 1 }} />
                                )}
                            </MenuItem>,
                            <Divider key={`div-${notif._id}`} component="li" />
                        ]).flat()
                    )}
                </List>

                {notifications.length > 0 && [
                    <Divider key="footer-divider" />,
                    <Box key="footer-box" sx={{ p: 1, textAlign: 'center' }}>
                        <Button
                            fullWidth
                            size="small"
                            onClick={() => {
                                handleClose();
                                navigate('/dashboard/notifications');
                            }}
                        >
                            View All Notifications
                        </Button>
                    </Box>
                ]}
            </Menu>
        </>
    );
};

export default NotificationBell;


