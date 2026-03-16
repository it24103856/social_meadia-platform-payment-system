import React, { useState, useEffect } from 'react';
import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, 
  TableRow, TablePagination, TextField, MenuItem, Box, Chip, 
  IconButton, InputAdornment, Typography, Button, FormControl, 
  InputLabel, Select, Grid, CircularProgress
} from '@mui/material';
import { Edit, Delete, Search, Receipt, FilterList, Clear } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { formatCurrency, getStatusColor } from '../utils/paymentUtils';

const PaymentList = ({ onEdit, userRole }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    clientName: '',
    startDate: null,
    endDate: null
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, [page, rowsPerPage, filters]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.get('http://localhost:5000/api/payments/get', {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
        params: {
          page: page + 1,
          limit: rowsPerPage,
          status: filters.status || undefined,
          clientName: filters.clientName || undefined,
          startDate: filters.startDate,
          endDate: filters.endDate
        }
      });
      
      if (response.data.success) {
        setPayments(response.data.payments || []);
        setTotalCount(response.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      setPayments([]); 
    } finally {
      setLoading(false);
    }
  };

  const handleChangePage = (event, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const handleClearFilters = () => {
    setFilters({ status: '', clientName: '', startDate: null, endDate: null });
    setPage(0);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this payment record?')) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`http://localhost:5000/api/payments/${id}`, {
          headers: { Authorization: token ? `Bearer ${token}` : '' }
        });
        fetchPayments();
      } catch (error) {
        console.error('Failed to delete payment:', error);
        alert('Payment delete failed');
      }
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 3 }}>
        <Box sx={{ p: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by client or invoice..."
                value={filters.clientName}
                onChange={(e) => handleFilterChange('clientName', e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search color="action" />
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
            <Grid item>
              <Button
                startIcon={<FilterList />}
                onClick={() => setShowFilters(!showFilters)}
                variant={showFilters ? 'contained' : 'outlined'}
              >
                Filters
              </Button>
            </Grid>
            {(filters.status || filters.startDate || filters.endDate) && (
              <Grid item>
                <Button startIcon={<Clear />} onClick={handleClearFilters} color="error">
                  Clear
                </Button>
              </Grid>
            )}
          </Grid>

          {showFilters && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={filters.status}
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    label="Status"
                  >
                    <MenuItem value="">All Statuses</MenuItem>
                    <MenuItem value="Paid">Paid</MenuItem>
                    <MenuItem value="Pending">Pending</MenuItem>
                    <MenuItem value="Overdue">Overdue</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={4}>
                <DatePicker
                  label="From"
                  value={filters.startDate}
                  onChange={(date) => handleFilterChange('startDate', date)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <DatePicker
                  label="To"
                  value={filters.endDate}
                  onChange={(date) => handleFilterChange('endDate', date)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </Grid>
            </Grid>
          )}
        </Box>

        <TableContainer sx={{ minHeight: 400 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Invoice</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Client</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>Amount</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.length > 0 ? (
                  payments.map((payment) => (
                    <TableRow key={payment._id} hover>
                      <TableCell>{payment.transactionReference || 'N/A'}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="500">
                          {payment.clientName || payment.clientId?.username || 'Guest User'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        {formatCurrency(payment.amount || payment.totalAmount || 0)}
                      </TableCell>
                      <TableCell>{new Date(payment.paymentDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip 
                          label={payment.paymentStatus} 
                          color={getStatusColor(payment.paymentStatus)} 
                          size="small" 
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => onEdit(payment)} color="primary">
                          <Edit fontSize="small" />
                        </IconButton>
                        {userRole === 'Admin' && (
                          <IconButton size="small" onClick={() => handleDelete(payment._id)} color="error">
                            <Delete fontSize="small" />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      No payment records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </Paper>
    </LocalizationProvider>
  );
};

export default PaymentList;