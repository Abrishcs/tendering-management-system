import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
	Box,
	Container,
	Paper,
	Typography,
	Grid,
	Card,
	CardContent,
	Button,
	Chip,
	Stepper,
	Step,
	StepLabel,
	StepConnector,
	stepConnectorClasses,
	styled,
	useTheme,
	CircularProgress,
	Stack,
	Divider,
	Alert,
	Dialog,
	DialogTitle,
	DialogContent,
	DialogActions,
	TextField
} from '@mui/material';
import {
	Assignment as AssignmentIcon,
	CheckCircle as CheckCircleIcon,
	Gavel as GavelIcon,
	EmojiEvents as EmojiEventsIcon,
	Schedule as ScheduleIcon,
	ArrowForward as ArrowForwardIcon,
	Refresh as RefreshIcon,
	Timeline as TimelineIcon,
	Edit as EditIcon,
	Visibility as VisibilityIcon,
	Lock as LockIcon,
	Star as StarIcon
} from '@mui/icons-material';

// Custom connector for stepper
const QontoConnector = styled(StepConnector)(({ theme }) => ({
	[`&.${stepConnectorClasses.alternativeLabel}`]: {
		top: 10,
		left: 'calc(-50% + 16px)',
		right: 'calc(50% + 16px)',
	},
	[`&.${stepConnectorClasses.active}`]: {
		[`& .${stepConnectorClasses.line}`]: {
			borderColor: theme.palette.success.main,
		},
	},
	[`&.${stepConnectorClasses.completed}`]: {
		[`& .${stepConnectorClasses.line}`]: {
			borderColor: theme.palette.success.main,
		},
	},
	[`& .${stepConnectorClasses.line}`]: {
		borderColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : '#eaeaf0',
		borderTopWidth: 3,
		borderRadius: 1,
	},
}));

const TenderLifecycleManagement = () => {
	const theme = useTheme();
	const navigate = useNavigate();
	const [tenders, setTenders] = useState([]);
	const [bids, setBids] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [stats, setStats] = useState({
		draft: 0,
		published: 0,
		evaluation: 0,
		awarded: 0
	});
	const [awardDialog, setAwardDialog] = useState({ open: false, tender: null, recommendedBid: null });
	const [awardComments, setAwardComments] = useState('');

	const fetchData = async () => {
		setLoading(true);
		try {
			const token = sessionStorage.getItem('token');
			const [tendersRes, bidsRes] = await Promise.all([
				fetch(`${API_BASE_URL}/api/tenders`, { headers: { Authorization: `Bearer ${token}` } }),
				fetch(`${API_BASE_URL}/api/bids`, { headers: { Authorization: `Bearer ${token}` } })
			]);

			const tendersData = await tendersRes.json();
			const bidsData = await bidsRes.json();

			if (tendersData.success && bidsData.success) {
				setTenders(tendersData.data);
				setBids(bidsData.data);
				calculateStats(tendersData.data);
			} else {
				setError('Failed to fetch data');
			}
		} catch (err) {
			console.error('Error fetching data:', err);
			setError('Error connecting to server');
		} finally {
			setLoading(false);
		}
	};

	const calculateStats = (tenderData) => {
		const newStats = {
			draft: tenderData.filter(t => t.status === 'draft').length,
			published: tenderData.filter(t => t.status === 'open').length,
			evaluation: tenderData.filter(t => t.status === 'closed' || t.status === 'evaluation').length,
			awarded: tenderData.filter(t => t.status === 'awarded').length
		};
		setStats(newStats);
	};

	useEffect(() => {
		fetchData();
	}, []);

	const handleAwardClick = (tender) => {
		// Find the recommended bid for this tender
		const tenderBids = bids.filter(b => (b.tender?._id || b.tender) === tender._id);
		const recommended = tenderBids.find(b => b.recommendation === 'accept');

		if (!recommended) {
			alert('No bidder has been recommended by the Tender Committee yet.');
			return;
		}

		setAwardDialog({ open: true, tender, recommendedBid: recommended });
	};

	const confirmAward = async () => {
		if (!awardDialog.recommendedBid) return;

		try {
			const token = sessionStorage.getItem('token');
			const response = await fetch(`${API_BASE_URL}/api/bids/${awardDialog.recommendedBid._id}/award`, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({
					status: 'awarded',
					comments: awardComments
				})
			});

			const result = await response.json();
			if (result.success) {
				alert('🎉 Tender awarded successfully!');
				setAwardDialog({ open: false, tender: null, recommendedBid: null });
				setAwardComments('');
				fetchData(); // Refresh data
			} else {
				alert('❌ Failed to award tender: ' + result.message);
			}
		} catch (err) {
			console.error('Error awarding tender:', err);
			alert('❌ Error awarding tender');
		}
	};

	const getStatusColor = (status) => {
		switch (status) {
			case 'draft': return 'default';
			case 'open': return 'success';
			case 'closed': return 'warning';
			case 'evaluation': return 'info';
			case 'awarded': return 'secondary';
			default: return 'default';
		}
	};

	const LifecycleTimeline = ({ currentStatus }) => {
		const stages = [
			{ id: 'draft', label: 'Draft', icon: <AssignmentIcon /> },
			{ id: 'open', label: 'Published', icon: <CheckCircleIcon /> },
			{ id: 'evaluation', label: 'Evaluation', icon: <GavelIcon /> },
			{ id: 'awarded', label: 'Awarded', icon: <EmojiEventsIcon /> }
		];

		const getStageIndex = (status) => {
			if (status === 'closed') return 2;
			return stages.findIndex(s => s.id === status);
		};

		const activeStep = getStageIndex(currentStatus);

		return (
			<Stepper alternativeLabel activeStep={activeStep} connector={<QontoConnector />}>
				{stages.map((stage, index) => (
					<Step key={stage.id}>
						<StepLabel
							StepIconComponent={() => (
								<Box
									sx={{
										width: 32,
										height: 32,
										borderRadius: '50%',
										bgcolor: index <= activeStep ? 'success.main' : 'grey.300',
										color: 'white',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										boxShadow: index <= activeStep ? 2 : 0
									}}
								>
									{React.cloneElement(stage.icon, { fontSize: 'small' })}
								</Box>
							)}
						>
							<Typography
								variant="caption"
								fontWeight={index === activeStep ? 'bold' : 'normal'}
								color={index === activeStep ? 'primary.main' : 'text.secondary'}
							>
								{stage.label}
							</Typography>
						</StepLabel>
					</Step>
				))}
			</Stepper>
		);
	};

	if (loading) return (
		<Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
			<CircularProgress />
		</Box>
	);

	if (error) return (
		<Container maxWidth="lg" sx={{ py: 4 }}>
			<Alert severity="error">{error}</Alert>
		</Container>
	);

	return (
		<Container maxWidth="xl" sx={{ py: 4 }}>
			{/* Header */}
			<Paper
				component={motion.div}
				initial={{ opacity: 0, y: -20 }}
				animate={{ opacity: 1, y: 0 }}
				elevation={0}
				sx={{
					p: 4,
					mb: 4,
					borderRadius: 4,
					background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
					color: 'white',
					position: 'relative',
					overflow: 'hidden',
					boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
				}}
			>
				<Box
					sx={{
						position: 'absolute',
						top: '-50%',
						right: '-10%',
						width: 300,
						height: 300,
						background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
						borderRadius: '50%'
					}}
				/>
				<Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3 }}>
					<Box
						sx={{
							width: 60,
							height: 60,
							bgcolor: 'rgba(255, 255, 255, 0.2)',
							backdropFilter: 'blur(10px)',
							borderRadius: 3,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: 'white',
							border: '1px solid rgba(255, 255, 255, 0.3)',
							boxShadow: 2
						}}
					>
						<TimelineIcon fontSize="large" />
					</Box>
					<Box>
						<Typography variant="h4" fontWeight="bold" gutterBottom>
							Tender Lifecycle Management
						</Typography>
						<Typography variant="body1" sx={{ opacity: 0.9 }}>
							Track and manage tenders through their complete lifecycle
						</Typography>
					</Box>
				</Box>
			</Paper>

			{/* Stats */}
			<Grid container spacing={3} sx={{ mb: 4 }}>
				{[
					{ label: 'Draft Tenders', value: stats.draft, color: 'text.secondary', icon: <AssignmentIcon /> },
					{ label: 'Active / Published', value: stats.published, color: 'success.main', icon: <CheckCircleIcon /> },
					{ label: 'In Evaluation', value: stats.evaluation, color: 'info.main', icon: <GavelIcon /> },
					{ label: 'Awarded', value: stats.awarded, color: 'secondary.main', icon: <EmojiEventsIcon /> }
				].map((stat, index) => (
					<Grid item xs={12} sm={6} md={3} key={index}>
						<Card elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
							<CardContent>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'text.secondary' }}>
									{stat.icon}
									<Typography variant="subtitle2" fontWeight="bold">{stat.label}</Typography>
								</Box>
								<Typography variant="h3" fontWeight="800" color={stat.color}>
									{stat.value}
								</Typography>
							</CardContent>
						</Card>
					</Grid>
				))}
			</Grid>

			{/* Tenders List */}
			<Paper elevation={0} sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
				<Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'grey.50', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
					<Typography variant="h6" fontWeight="bold">Tender Lifecycle Status</Typography>
					<Button startIcon={<RefreshIcon />} onClick={fetchData}>Refresh Data</Button>
				</Box>

				<Box sx={{ p: 3 }}>
					{tenders.length === 0 ? (
						<Box sx={{ textAlign: 'center', py: 4 }}>
							<Typography color="text.secondary">No tenders found. Create a new tender to get started.</Typography>
						</Box>
					) : (
						<Stack spacing={3}>
							{tenders.map((tender, index) => {
								const tenderBids = bids.filter(b => (b.tender?._id || b.tender) === tender._id);
								const recommendedBid = tenderBids.find(b => b.recommendation === 'accept');
								const awardedBid = tenderBids.find(b => b.status === 'awarded');

								return (
									<Card
										key={tender._id}
										component={motion.div}
										initial={{ opacity: 0, y: 20 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: index * 0.05 }}
										elevation={0}
										sx={{
											borderRadius: 3,
											border: '1px solid',
											borderColor: 'divider',
											transition: 'all 0.2s',
											'&:hover': {
												boxShadow: theme.shadows[4],
												borderColor: 'primary.main'
											}
										}}
									>
										<CardContent>
											<Grid container spacing={3} alignItems="center">
												<Grid item xs={12} md={4}>
													<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
														<Chip
															label={tender.status}
															color={getStatusColor(tender.status)}
															size="small"
															sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}
														/>
														<Typography variant="caption" color="text.secondary">#{tender.tenderNumber || 'N/A'}</Typography>
													</Box>
													<Typography variant="h6" fontWeight="bold" gutterBottom>{tender.title}</Typography>
													<Typography variant="body2" color="text.secondary" sx={{ mb: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
														{tender.description}
													</Typography>
													<Stack direction="row" spacing={2} color="text.secondary">
														<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
															<ScheduleIcon fontSize="small" />
															<Typography variant="caption">Deadline: {new Date(tender.deadline || tender.closingDate).toLocaleDateString()}</Typography>
														</Box>
														<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
															<GavelIcon fontSize="small" />
															<Typography variant="caption">Budget: {tender.budget?.toLocaleString()} ETB</Typography>
														</Box>
													</Stack>
												</Grid>

												<Grid item xs={12} md={5}>
													<LifecycleTimeline currentStatus={tender.status} />

													{/* Recommendation Status */}
													{tender.status !== 'awarded' && (tender.status === 'closed' || tender.status === 'evaluation' || recommendedBid) && (
														<Box sx={{ mt: 2, p: 2, bgcolor: 'info.lighter', borderRadius: 2, border: '1px dashed', borderColor: 'info.main' }}>
															<Typography variant="subtitle2" color="info.dark" fontWeight="bold">
																Committee Recommendation:
															</Typography>
															{recommendedBid ? (
																<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
																	<StarIcon sx={{ color: '#f59e0b' }} />
																	<Typography variant="body2" fontWeight="600">
																		{recommendedBid.bidderName} (Score: {recommendedBid.totalScore})
																	</Typography>
																</Box>
															) : (
																<Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
																	Pending committee decision...
																</Typography>
															)}
														</Box>
													)}

													{awardedBid && (
														<Box sx={{
															mt: 2, p: 2,
															bgcolor: awardedBid.awardStatus === 'accepted' ? 'success.lighter' :
																awardedBid.awardStatus === 'declined' ? 'error.lighter' :
																	awardedBid.awardStatus === 'expired' ? 'grey.100' : 'info.lighter',
															borderRadius: 2, border: '1px solid',
															borderColor: awardedBid.awardStatus === 'accepted' ? 'success.main' :
																awardedBid.awardStatus === 'declined' ? 'error.main' :
																	awardedBid.awardStatus === 'expired' ? 'grey.400' : 'info.main'
														}}>
															<Typography variant="subtitle2"
																color={awardedBid.awardStatus === 'accepted' ? 'success.dark' :
																	awardedBid.awardStatus === 'declined' ? 'error.dark' :
																		awardedBid.awardStatus === 'expired' ? 'text.secondary' : 'info.dark'}
																fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
																{awardedBid.awardStatus === 'accepted' ? '🏆 Winner (Accepted)' :
																	awardedBid.awardStatus === 'declined' ? '❌ Award Declined' :
																		awardedBid.awardStatus === 'expired' ? '⏰ Award Expired' : '⏳ Award Pending Acceptance'}
															</Typography>
															<Typography variant="body2" fontWeight="600">
																{awardedBid.bidderName} (ETB {awardedBid.proposedAmount?.toLocaleString()})
															</Typography>
															{awardedBid.respondedAt && (
																<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
																	Responded at: {new Date(awardedBid.respondedAt).toLocaleString()}
																</Typography>
															)}
															{awardedBid.awardStatus === 'pending_acceptance' && awardedBid.acceptanceDeadline && (
																<Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5 }}>
																	Deadline: {new Date(awardedBid.acceptanceDeadline).toLocaleString()}
																</Typography>
															)}
														</Box>
													)}
												</Grid>

												<Grid item xs={12} md={3} sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: { xs: 'stretch', md: 'flex-end' } }}>
													<Button
														variant="outlined"
														startIcon={<VisibilityIcon />}
														size="small"
														onClick={() => navigate(`/dashboard/tenders/${tender._id}`)}
													>
														View Details
													</Button>
													{tender.status === 'draft' && (
														<Button variant="contained" color="primary" startIcon={<ArrowForwardIcon />} size="small">
															Publish
														</Button>
													)}
													{tender.status === 'open' && (
														<Button variant="contained" color="warning" startIcon={<LockIcon />} size="small">
															Close Bidding
														</Button>
													)}
													{tender.status !== 'awarded' && recommendedBid && (
														<Button
															variant="contained"
															color="secondary"
															startIcon={<EmojiEventsIcon />}
															size="small"
															onClick={() => handleAwardClick(tender)}
														>
															Award Tender
														</Button>
													)}
												</Grid>
											</Grid>
										</CardContent>
									</Card>
								);
							})}
						</Stack>
					)}
				</Box>
			</Paper>

			{/* Award Dialog */}
			<Dialog open={awardDialog.open} onClose={() => setAwardDialog({ open: false, tender: null, recommendedBid: null })} maxWidth="sm" fullWidth>
				<DialogTitle sx={{ bgcolor: 'secondary.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
					<EmojiEventsIcon /> Award Tender
				</DialogTitle>
				<DialogContent dividers>
					{awardDialog.recommendedBid && (
						<Box>
							<Typography variant="subtitle1" gutterBottom>
								You are about to award the tender <strong>{awardDialog.tender?.title}</strong> to:
							</Typography>
							<Paper variant="outlined" sx={{ p: 2, my: 2, bgcolor: 'success.lighter', borderColor: 'success.main' }}>
								<Typography variant="h6" color="success.dark" fontWeight="bold">
									{awardDialog.recommendedBid.bidderName}
								</Typography>
								<Grid container spacing={1} sx={{ mt: 1 }}>
									<Grid item xs={6}>
										<Typography variant="body2"><strong>Bid Amount:</strong></Typography>
										<Typography variant="body1">ETB {awardDialog.recommendedBid.proposedAmount?.toLocaleString()}</Typography>
									</Grid>
									<Grid item xs={4}>
										<Typography variant="body2"><strong>Technical Score:</strong></Typography>
										<Typography variant="body1" fontWeight="bold">
											{awardDialog.recommendedBid.technicalScore || 0}
										</Typography>
									</Grid>
									<Grid item xs={4}>
										<Typography variant="body2"><strong>Financial Score:</strong></Typography>
										<Typography variant="body1" fontWeight="bold">
											{awardDialog.recommendedBid.financialScore || 0}
										</Typography>
									</Grid>
									<Grid item xs={4}>
										<Typography variant="body2"><strong>Tender Score:</strong></Typography>
										<Typography variant="body1" color="secondary.main" fontWeight="bold">
											{Math.round(((awardDialog.recommendedBid.complianceScore || 0) + (awardDialog.recommendedBid.qualityScore || 0) + (awardDialog.recommendedBid.deliveryScore || 0)) / 3)}
										</Typography>
									</Grid>
									<Grid item xs={6}>
										<Typography variant="body2"><strong>Delivery Time:</strong></Typography>
										<Typography variant="body2">{awardDialog.recommendedBid.deliveryTime ? `${awardDialog.recommendedBid.deliveryTime} days` : 'N/A'}</Typography>
									</Grid>
									<Grid item xs={6}>
										<Typography variant="body2"><strong>Warranty:</strong></Typography>
										<Typography variant="body2">{awardDialog.recommendedBid.warranty ? `${awardDialog.recommendedBid.warranty} months` : 'N/A'}</Typography>
									</Grid>
									<Grid item xs={12}>
										<Typography variant="body2"><strong>Payment Terms:</strong></Typography>
										<Typography variant="body2">{awardDialog.recommendedBid.paymentTerms ? awardDialog.recommendedBid.paymentTerms.replace('_', ' ') : 'N/A'}</Typography>
									</Grid>
									{awardDialog.recommendedBid.comments && (
										<Grid item xs={12}>
											<Divider sx={{ my: 1 }} />
											<Typography variant="body2"><strong>Committee Comments:</strong></Typography>
											<Typography variant="body2" sx={{ fontStyle: 'italic' }}>"{awardDialog.recommendedBid.comments}"</Typography>
										</Grid>
									)}
								</Grid>
							</Paper>
							<Alert severity="warning" sx={{ mb: 2 }}>
								This action is final. All other bids will be automatically rejected and bidders will be notified.
							</Alert>
							<TextField
								fullWidth
								multiline
								rows={3}
								label="Award Comments (Optional)"
								value={awardComments}
								onChange={(e) => setAwardComments(e.target.value)}
								placeholder="Enter any official comments regarding this award..."
							/>
						</Box>
					)}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setAwardDialog({ open: false, tender: null, recommendedBid: null })}>Cancel</Button>
					<Button onClick={confirmAward} variant="contained" color="secondary">
						Confirm Award
					</Button>
				</DialogActions>
			</Dialog>
		</Container>
	);
};

export default TenderLifecycleManagement;


