import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Paper,
  Button,
  Fab,
  useTheme
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import PaymentDashboard from './pages/PaymentDashboard';
import PaymentList from './components/PaymentList';
import RevenueReports from './pages/RevenueReports';
import PaymentForm from './components/PaymentForm';
// import { useAuth } from '../../contexts/AuthContext';

const PaymentsPage = () => {
  const [tabValue, setTabValue] = useState(0);
  const [openForm, setOpenForm] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  // const { user } = useAuth();
  const user = { role: 'Admin' };
  const theme = useTheme();

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleAddPayment = () => {
    setSelectedPayment(null);
    setOpenForm(true);
  };

  const handleEditPayment = (payment) => {
    setSelectedPayment(payment);
    setOpenForm(true);
  };

  const handleFormClose = () => {
    setOpenForm(false);
    setSelectedPayment(null);
  };

  const handleFormSuccess = () => {
    setOpenForm(false);
    setSelectedPayment(null);
    // Refresh data based on current tab
    window.location.reload(); // Temporary - implement proper refresh
  };

  return (
    <Container maxWidth={false} sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ 
        width: '100%',
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        mb: 4 
      }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Payment & Revenue Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track payments, manage invoices, and monitor revenue
          </Typography>
        </Box>
        
        {user?.role !== 'Client' && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddPayment}
            size="large"
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              px: 3
            }}
          >
            Record Payment
          </Button>
        )}
      </Box>

      {/* Main Content */}
      <Paper sx={{ 
        width: '100%',
        borderRadius: 3,
        overflow: 'hidden',
        boxShadow: theme.shadows[3]
      }}>
        {/* Tabs */}
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: theme.palette.background.default,
            '& .MuiTab-root': {
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 500,
              py: 2
            }
          }}
        >
          <Tab label="Dashboard" />
          <Tab label="All Payments" />
          <Tab label="Revenue Reports" />
        </Tabs>

        {/* Tab Panels */}
        <Box sx={{ p: 3 }}>
          {tabValue === 0 && (
            <PaymentDashboard onEditPayment={handleEditPayment} />
          )}
          
          {tabValue === 1 && (
            <PaymentList 
              onEdit={handleEditPayment}
              userRole={user?.role}
            />
          )}
          
          {tabValue === 2 && (
            <RevenueReports />
          )}
        </Box>
      </Paper>

      {/* Floating Action Button for Mobile */}
      {user?.role !== 'Client' && (
        <Fab
          color="primary"
          aria-label="add"
          onClick={handleAddPayment}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            display: { xs: 'flex', md: 'none' }
          }}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Payment Form Dialog */}
      <PaymentForm
        open={openForm}
        onClose={handleFormClose}
        onSuccess={handleFormSuccess}
        payment={selectedPayment}
      />
    </Container>
  );
};

export default PaymentsPage;