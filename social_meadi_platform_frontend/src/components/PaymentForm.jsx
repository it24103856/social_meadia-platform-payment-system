import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Grid,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,  
  Button, MenuItem, FormControl, InputLabel, Select, 
  Box, Alert, CircularProgress
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

const PaymentForm = ({ open, onClose, onSuccess, payment }) => {
  const [formData, setFormData] = useState({
    paymentId: '', // Required by Backend
    clientId: '',
    clientName: '', 
    amount: '',     
    paymentDate: new Date(),
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Pending',
    transactionReference: '',
    packageName: 'General Tour', 
    description: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Filling existing data to the Form when Editing
  useEffect(() => {
    if (payment) {
      setFormData({
        ...payment,
        paymentId: payment.paymentId || '',
        clientId: payment.clientId?._id || payment.clientId || '',
        amount: payment.amount || '', 
        paymentDate: new Date(payment.paymentDate)
      });
    } else {
      setFormData({
        paymentId: '',
        clientId: '',
        clientName: '',
        amount: '',
        paymentDate: new Date(),
        paymentMethod: 'Bank Transfer',
        paymentStatus: 'Pending',
        transactionReference: '',
        packageName: 'General Tour', 
        description: ''
      });
    }
  }, [payment, open]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    // Validation: Checking if Client ID is 24 characters (To prevent Cast Error)
    if (formData.clientId.length !== 24) {
      setError("Client ID must be a 24 character MongoDB ID.");
      setSubmitting(false);
      return;
    }

    const payload = {
      paymentId: formData.paymentId, // Required field
      clientId: formData.clientId,
      clientName: formData.clientName,
      amount: Number(formData.amount),
      paymentDate: formData.paymentDate.toISOString(),
      paymentMethod: formData.paymentMethod,
      paymentStatus: formData.paymentStatus,
      transactionReference: formData.transactionReference,
      packageName: formData.packageName,
      description: formData.description
    };

    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: token ? `Bearer ${token}` : '' }
      };

      if (payment && payment._id) {
        await axios.put(`http://localhost:5000/api/payments/${payment._id}`, payload, config);
      } else {
        // Inserting new record
        await axios.post('http://localhost:5000/api/payments/create', payload, config);
      }
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Payment Save Error:', err.response?.data);
      setError(err.response?.data?.message || 'An error occurred while saving data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          {payment ? 'Update Payment' : 'Add New Payment'}
        </DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          
          <Box component="form" sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              {/* Payment ID Field (REQUIRED) */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Payment ID (e.g., PAY-1001)"
                  name="paymentId"
                  value={formData.paymentId}
                  onChange={handleChange}
                  required
                  helperText="This is a required field"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Client ID (MongoDB _id)"
                  name="clientId"
                  placeholder="65a..."
                  value={formData.clientId}
                  onChange={handleChange}
                  required
                  helperText="Enter a 24-character ID"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Client Name"
                  name="clientName"
                  value={formData.clientName}
                  onChange={handleChange}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Amount (LKR)"
                  name="amount"
                  type="number"
                  value={formData.amount}
                  onChange={handleChange}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="Payment Date"
                  value={formData.paymentDate}
                  onChange={(date) => setFormData({ ...formData, paymentDate: date })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Method</InputLabel>
                  <Select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} label="Method">
                    <MenuItem value="Cash">Cash</MenuItem>
                    <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                    <MenuItem value="Credit Card">Credit Card</MenuItem>
                    <MenuItem value="Cheque">Cheque</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select name="paymentStatus" value={formData.paymentStatus} onChange={handleChange} label="Status">
                    <MenuItem value="Paid">Paid</MenuItem>
                    <MenuItem value="Pending">Pending</MenuItem>
                    <MenuItem value="Overdue">Overdue</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Package Name"
                  name="packageName"
                  value={formData.packageName}
                  onChange={handleChange}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Reference (Invoice # / TxID)"
                  name="transactionReference"
                  value={formData.transactionReference}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={onClose} color="inherit">Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained" 
            disabled={submitting}
            startIcon={submitting && <CircularProgress size={20} />}
          >
            {payment ? 'Update' : 'Save Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default PaymentForm;