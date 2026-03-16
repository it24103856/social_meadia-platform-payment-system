import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Grid, Paper, Typography, Box, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, LinearProgress, Alert, Chip
} from '@mui/material';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const RevenueReports = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState({
    paymentMethods: [],
    monthlySummary: []
  });

  const PAYMENT_COLORS = {
    'Cash': '#4caf50',
    'Bank Transfer': '#1976d2',
    'Credit Card': '#ff9800',
    'Cheque': '#f44336',
    'Other': '#9e9e9e'
  };

  const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  useEffect(() => {
    const fetchAndProcessData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/payments/get', {
          headers: { Authorization: token ? `Bearer ${token}` : '' }
        });

        const allPayments = response.data.payments || response.data.data || [];
        
        // Filter ONLY Paid payments
        const paidPayments = allPayments.filter(p => p.paymentStatus?.toLowerCase() === 'paid');

        if (paidPayments.length > 0) {
          // 1. Payment Method Distribution (Pie Chart)
          const methodMap = {};
          paidPayments.forEach(p => {
            const method = p.paymentMethod || 'Other';
            methodMap[method] = (methodMap[method] || 0) + 1; // Calculating count of transactions for pie chart
            // If you want revenue by method, change to: + (Number(p.amount) || 0);
          });

          const methodData = Object.keys(methodMap).map(name => ({
            name,
            value: methodMap[name]
          }));

          // 2. Monthly Summary Table
          const monthlyData = {};
          
          // Sort payments by date descending
          const sortedPayments = [...paidPayments].sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

          sortedPayments.forEach(p => {
            const date = new Date(p.paymentDate);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' });

            if (!monthlyData[monthKey]) {
              monthlyData[monthKey] = {
                monthName,
                monthKey, // for sorting
                totalRevenue: 0,
                transactions: 0,
                average: 0
              };
            }

            monthlyData[monthKey].totalRevenue += (Number(p.amount) || 0);
            monthlyData[monthKey].transactions += 1;
          });

          // Calculate Average and Growth
          const monthlyArray = Object.values(monthlyData).sort((a, b) => b.monthKey.localeCompare(a.monthKey)); // Descending order
          
          const finalMonthlySummary = monthlyArray.map((month, index) => {
            month.average = month.totalRevenue / month.transactions;
            
            // Calculate Growth (compared to next item in array which is previous month due to desc sort)
            const prevMonth = monthlyArray[index + 1];
            if (prevMonth && prevMonth.totalRevenue > 0) {
              const growth = ((month.totalRevenue - prevMonth.totalRevenue) / prevMonth.totalRevenue) * 100;
              month.growth = growth;
            } else {
              month.growth = null; // No previous data or 0 revenue
            }
            return month;
          });

          setReportData({
            paymentMethods: methodData,
            monthlySummary: finalMonthlySummary
          });
        }
      } catch (err) {
        console.error("Fetch Error:", err);
        setError('An error occurred while fetching data.');
      } finally {
        setLoading(false);
      }
    };

    fetchAndProcessData();
  }, []);

  if (loading) return <LinearProgress sx={{ mt: 5 }} />;

  return (
    <Box sx={{ p: 2, width: '100%' }}>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Payment Methods Pie Chart */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 4, borderRadius: 4, height: '100%', border: '1px solid #e0e0e0' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }} align="center">Payment Methods</Typography>
            <Box sx={{ height: 350, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              {reportData.paymentMethods.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reportData.paymentMethods}
                      cx="50%"
                      cy="50%"
                      innerRadius={0}
                      outerRadius="80%"
                      dataKey="value"
                    >
                      {reportData.paymentMethods.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PAYMENT_COLORS[entry.name] || PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Typography color="text.secondary">No data</Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Monthly Summary Table */}
        <Grid item xs={12} md={8}>
           <Paper sx={{ p: 4, borderRadius: 4, border: '1px solid #e0e0e0', height: '100%' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold', mb: 3 }}>Monthly Summary</Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: 'text.secondary' }}>Month</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Total Revenue</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Transactions</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Average</TableCell>
                    <TableCell sx={{ color: 'text.secondary', textAlign: 'right' }}>Growth</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reportData.monthlySummary.map((row) => (
                    <TableRow key={row.monthKey} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{row.monthName}</TableCell>
                      <TableCell>{formatCurrency(row.totalRevenue)}</TableCell>
                      <TableCell>{row.transactions}</TableCell>
                      <TableCell>{formatCurrency(row.average)}</TableCell>
                      <TableCell align="right">
                        {row.growth !== null ? (
                          <Chip 
                            label={`${row.growth > 0 ? '+' : ''}${row.growth.toFixed(1)}%`} 
                            color={row.growth >= 0 ? 'success' : 'error'} 
                            variant="outlined"
                            size="small"
                            sx={{ fontWeight: 'bold', border: 'none', bgcolor: row.growth >= 0 ? '#e8f5e9' : '#ffebee', color: row.growth >= 0 ? '#2e7d32' : '#c62828' }}
                          />
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {reportData.monthlySummary.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">No data</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RevenueReports;
