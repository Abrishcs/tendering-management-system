import { API_BASE_URL } from '../../config/api';
import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import NotificationBell from './NotificationBell';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Tooltip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Gavel as GavelIcon,
  Assignment as AssignmentIcon,
  Description as DescriptionIcon,
  Business as BusinessIcon,
  ReportProblem as ReportProblemIcon,
  Payment as PaymentIcon,
  CloudDownload as CloudDownloadIcon,
  AddCircle as AddCircleIcon,
  Settings as SettingsIcon,
  Autorenew as AutorenewIcon,
  CompareArrows as CompareArrowsIcon,
  TrendingUp as TrendingUpIcon,
  Computer as ComputerIcon,
  Build as BuildIcon,
  Engineering as EngineeringIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  Group as GroupIcon,
  PersonAdd as PersonAddIcon,
  VerifiedUser as VerifiedUserIcon,
  Logout as LogoutIcon,
  ExpandLess,
  ExpandMore
} from '@mui/icons-material';

const drawerWidth = 280;

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorElUser, setAnchorElUser] = useState(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleOpenUserMenu = (event) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  const handleLogout = () => {
    handleCloseUserMenu();
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const getNavItems = () => {
    const userRole = user?.role?.toLowerCase();

    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon />, roles: ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder'] },
      { path: '/dashboard/tenders', label: 'Browse Tenders', icon: <GavelIcon />, roles: ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder'] },
    ];

    // Bidder specific items
    if (userRole === 'bidder') {
      baseItems.push(
        { path: '/dashboard/my-bids', label: 'My Bids', icon: <BusinessIcon />, roles: ['bidder'] },
        { path: '/dashboard/complaints', label: 'Submit Complaint', icon: <ReportProblemIcon />, roles: ['bidder'] },
        { path: '/dashboard/payments', label: 'Make Payment', icon: <PaymentIcon />, roles: ['bidder'] },
        { path: '/dashboard/feedback', label: 'Feedback', icon: <ReportProblemIcon />, roles: ['bidder'] }
      );
    }

    // Purchase Officer specific items
    if (userRole === 'purchasing_officer') {
      baseItems.push(
        { path: '/dashboard/create-tender', label: 'Create Tender', icon: <AddCircleIcon />, roles: ['purchasing_officer'] },
        { path: '/dashboard/manage-tenders', label: 'Manage Tenders', icon: <SettingsIcon />, roles: ['purchasing_officer'] },
        { path: '/dashboard/tender-lifecycle', label: 'Tender Lifecycle', icon: <AutorenewIcon />, roles: ['purchasing_officer'] },
        { path: '/dashboard/complaint-management', label: 'Complaints', icon: <ReportProblemIcon />, roles: ['purchasing_officer'] },
        { path: '/dashboard/feedback-review', label: 'Feedback Review', icon: <ReportProblemIcon />, roles: ['purchasing_officer'] },
        { path: '/dashboard/bid-comparison', label: 'Bid Comparison', icon: <CompareArrowsIcon />, roles: ['purchasing_officer'] },
      );
    }

    // Tender Committee specific items
    if (userRole === 'tender_committee') {
      baseItems.push(
        { path: '/dashboard/committee-dashboard', label: 'Committee Dashboard', icon: <AssignmentIcon />, roles: ['tender_committee'] },
        { path: '/dashboard/bid-comparison', label: 'Bid Comparison', icon: <CompareArrowsIcon />, roles: ['tender_committee', 'purchasing_officer'] }
      );
    }

    // Finance Officer specific items
    if (userRole === 'finance_officer') {
      baseItems.push(
        { path: '/dashboard/financial-review', label: 'Financial Review', icon: <PaymentIcon />, roles: ['finance_officer'] },
        { path: '/dashboard/financial-reports', label: 'Financial Reports', icon: <TrendingUpIcon />, roles: ['finance_officer'] },
        { path: '/dashboard/finance/telebirr-portal', label: 'Telebirr Portal', icon: <BusinessIcon />, roles: ['finance_officer'] }
      );
    }
    // Technical Evaluator specific items
    if (userRole === 'technical_evaluator') {
      baseItems.push(
        { path: '/dashboard/technical-dashboard', label: 'Tech Dashboard', icon: <ComputerIcon />, roles: ['technical_evaluator'] },
        { path: '/dashboard/technical-evaluation', label: 'Technical Eval', icon: <EngineeringIcon />, roles: ['technical_evaluator'] }
      );
    }

    // Admin specific items
    if (userRole === 'admin') {
      baseItems.push(
        { path: '/dashboard/admin', label: 'Admin Dashboard', icon: <AdminPanelSettingsIcon />, roles: ['admin'] },
        { path: '/dashboard/admin/users', label: 'User Management', icon: <GroupIcon />, roles: ['admin'] },
        { path: '/dashboard/admin/employees', label: 'Employee Registration', icon: <PersonAddIcon />, roles: ['admin'] },
        { path: '/dashboard/admin/bidder-approvals', label: 'Bidder Approvals', icon: <VerifiedUserIcon />, roles: ['admin'] },
        { path: '/dashboard/complaint-management', label: 'Complaints', icon: <ReportProblemIcon />, roles: ['admin'] },
        { path: '/dashboard/finance/telebirr-portal', label: 'Telebirr Portal', icon: <BusinessIcon />, roles: ['admin'] }
      );
    }

    const navItems = baseItems.filter(item =>
      item.roles.includes(userRole)
    );

    console.log('Layout Debug:', {
      user,
      role: userRole,
      navItemsCount: navItems.length
    });

    return navItems;
  };

  const getProfileImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    // Prepend backend URL for relative paths
    return `${API_BASE_URL}${imageUrl}`;
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2 }}>
        <Box
          component="img"
          src="/wsu-logo.png"
          alt="WSU Logo"
          sx={{ height: 40, mr: 1.5 }}
        />
        <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 700, color: 'primary.main', fontSize: '1.1rem' }}>
          WSU Tendering
        </Typography>
      </Toolbar>
      <Divider />

      {/* User Profile Summary in Drawer */}
      <Box
        onClick={() => navigate('/dashboard/profile')}
        sx={{
          p: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          bgcolor: 'action.hover',
          mx: 2,
          my: 2,
          borderRadius: 2,
          cursor: 'pointer',
          transition: 'all 0.2s',
          '&:hover': {
            bgcolor: 'action.selected',
            transform: 'translateY(-2px)'
          }
        }}
      >
        <Avatar
          src={getProfileImageUrl(user?.profile?.profileImage)}
          sx={{ bgcolor: 'secondary.main', width: 40, height: 40 }}
        >
          {user?.profile?.fullName?.charAt(0) || 'U'}
        </Avatar>
        <Box sx={{ overflow: 'hidden' }}>
          <Typography variant="subtitle2" noWrap fontWeight="bold">
            {user?.profile?.fullName || 'User'}
          </Typography>
          <Typography variant="caption" display="block" noWrap color="text.secondary" sx={{ textTransform: 'capitalize' }}>
            {user?.role?.replace('_', ' ')}
          </Typography>
        </Box>
      </Box>

      <List sx={{ flexGrow: 1, px: 2 }}>
        {/* Debug Info */}
        <Box sx={{ p: 1, mb: 1, bgcolor: 'warning.light', borderRadius: 1, fontSize: '0.7rem' }}>
          Role: {user?.role} ({getNavItems().length} items)
        </Box>

        {getNavItems().length === 0 && (
          <ListItem disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton component={Link} to="/dashboard" sx={{ borderRadius: 2 }}>
              <ListItemIcon sx={{ minWidth: 40 }}><DashboardIcon /></ListItemIcon>
              <ListItemText primary="Dashboard (Fallback)" />
            </ListItemButton>
          </ListItem>
        )}

        {getNavItems().map((item) => (
          <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              component={Link}
              to={item.path}
              selected={isActive(item.path)}
              onClick={() => isMobile && setMobileOpen(false)}
              sx={{
                borderRadius: 2,
                '&.Mui-selected': {
                  bgcolor: 'secondary.main', // Changed from primary.main (black) to secondary.main (blue)
                  color: 'secondary.contrastText',
                  '&:hover': {
                    bgcolor: 'secondary.dark',
                  },
                  '& .MuiListItemIcon-root': {
                    color: 'inherit',
                  },
                },
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: isActive(item.path) ? 'inherit' : 'text.secondary' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: '0.95rem', fontWeight: isActive(item.path) ? 600 : 500 }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Divider />
      <Box sx={{ p: 2 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 2,
            color: 'error.main',
            '&:hover': { bgcolor: 'error.lighter' }
          }}
        >
          <ListItemIcon sx={{ minWidth: 40, color: 'error.main' }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Logout" primaryTypographyProps={{ fontWeight: 600 }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: 'background.paper',
          color: 'text.primary',
          boxShadow: 1,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
        elevation={0}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <NotificationBell />

            <Tooltip title="Account settings">
              <IconButton onClick={handleOpenUserMenu} sx={{ p: 0, ml: 1 }}>
                <Avatar
                  alt={user?.profile?.fullName}
                  src={getProfileImageUrl(user?.profile?.profileImage)}
                  sx={{ bgcolor: 'primary.main' }}
                >
                  {user?.profile?.fullName?.charAt(0) || 'U'}
                </Avatar>
              </IconButton>
            </Tooltip>
            <Menu
              sx={{ mt: '45px' }}
              id="menu-appbar"
              anchorEl={anchorElUser}
              anchorOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorElUser)}
              onClose={handleCloseUserMenu}
            >
              <MenuItem onClick={() => { handleCloseUserMenu(); navigate('/dashboard/profile'); }}>
                <Typography textAlign="center">Profile</Typography>
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <Typography textAlign="center" color="error">Logout</Typography>
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="mailbox folders"
      >
        {/* The implementation can be swapped with js to avoid SEO duplication of links. */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, borderRight: '1px solid', borderColor: 'divider' },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          bgcolor: 'background.default',
          pt: 8 // Reduced padding to match standard Toolbar height
        }}
      >
        {/* <Toolbar /> Spacer removed to reduce gap */}
        <Outlet />

        {/* Dashboard Footer */}
        <Box sx={{ mt: 4, pt: 4, borderTop: '1px solid', borderColor: 'divider', textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2">
            &copy; {new Date().getFullYear()} Wolaita Sodo University. All rights reserved.
          </Typography>
          <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
            Developed by Section 1 Group 6 Members
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default Layout;
