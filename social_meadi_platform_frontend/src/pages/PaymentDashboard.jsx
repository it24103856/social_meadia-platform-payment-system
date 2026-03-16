import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Grid, Paper, Typography, Box, Card, CardContent, IconButton, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  LinearProgress, Alert
} from '@mui/material';
import {
  AttachMoney, Edit, Visibility
} from '@mui/icons-material';
import {
  LineChart, Line, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const PaymentDashboard = ({ onEditPayment }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [dashboardData, setDashboardData] = useState({
    summary: { totalRevenue: 0, paidCount: 0, pendingCount: 0, overdueCount: 0 },
    revenueByPackage: [],
    monthlyTrend: [],
    pendingPayments: []
  });

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return 'success';
      case 'pending': return 'warning';
      case 'overdue': return 'error';
      default: return 'default';
    }
  };

  useEffect(() => {
    const fetchAndProcessData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        // Using the existing main API link
        const response = await axios.get('http://localhost:5000/api/payments/get', {
          headers: { Authorization: token ? `Bearer ${token}` : '' }
        });

        // Getting the data array
        const allPayments = response.data.payments || response.data.data || [];

        if (allPayments.length > 0) {
          // 1. Payment Classification
          const paidPayments = allPayments.filter(p => p.paymentStatus?.toLowerCase() === 'paid');
          const pendingPayments = allPayments.filter(p => p.paymentStatus?.toLowerCase() === 'pending');
          const overduePayments = allPayments.filter(p => p.paymentStatus?.toLowerCase() === 'overdue');

          // 2. Total Revenue
          const totalRev = paidPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

          // 3. Revenue by Package (For Pie/Bar Chart)
          const packageMap = {};
          paidPayments.forEach(p => {
            const pkgName = p.packageName || 'General Tour';
            packageMap[pkgName] = (packageMap[pkgName] || 0) + (Number(p.amount) || 0);
          });
          const revenueByPkg = Object.keys(packageMap).map(name => ({
            name,
            value: packageMap[name]
          }));

          // 4. Monthly Trend (For Line Chart)
          const trendMap = {};
          paidPayments.forEach(p => {
            const date = new Date(p.paymentDate);
            // Use sortable key YYYY-MM for correct chronological sorting
            const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            trendMap[sortKey] = (trendMap[sortKey] || 0) + (Number(p.amount) || 0);
          });
          
          // Sorting monthly data - Sort by date ascending (Oldest -> Newest)
          const trendData = Object.keys(trendMap).sort().map(key => {
            const [year, month] = key.split('-');
            const dateObj = new Date(Number(year), Number(month) - 1);
            return {
              month: dateObj.toLocaleString('default', { month: 'short', year: '2-digit' }),
              revenue: trendMap[key]
            };
          });

          setDashboardData({
            summary: {
              totalRevenue: totalRev,
              paidCount: paidPayments.length,
              pendingCount: pendingPayments.length,
              overdueCount: overduePayments.length
            },
            revenueByPackage: revenueByPkg,
            monthlyTrend: trendData,
            pendingPayments: [...pendingPayments, ...overduePayments]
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

  const { summary } = dashboardData;

  // Status Distribution Chart Data
  const statusPieData = [
    { name: 'Paid', value: summary.paidCount },
    { name: 'Pending', value: summary.pendingCount },
    { name: 'Overdue', value: summary.overdueCount },
  ].filter(item => item.value > 0);

  const STATUS_COLORS = { Paid: '#4caf50', Pending: '#ff9800', Overdue: '#f44336' };
  const PACKAGE_COLORS = ['#1976d2', '#2196f3', '#64b5f6', '#42a5f5', '#90caf9'];

  if (loading) return <LinearProgress sx={{ mt: 5 }} />;

  return (
    <Box sx={{ p: 2, width: '100%' }}>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #1565c0 0%, #1e88e5 100%)', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>Total Revenue</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{formatCurrency(summary.totalRevenue)}</Typography>
                </Box>
                <AttachMoney sx={{ fontSize: 40, opacity: 0.5 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Paid Payments</Typography>
              <Typography variant="h5" sx={{ color: 'success.main', fontWeight: 'bold' }}>{summary.paidCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Pending</Typography>
              <Typography variant="h5" sx={{ color: 'warning.main', fontWeight: 'bold' }}>{summary.pendingCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary">Overdue</Typography>
              <Typography variant="h5" sx={{ color: 'error.main', fontWeight: 'bold' }}>{summary.overdueCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }} justifyContent="center">
        {/* Monthly Trend Chart */}
        <Grid item xs={12} md={12}>
          <Paper sx={{ p: 3, borderRadius: 10, height: '100%',border: '1px solid #e0e0e0' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }} align="center">Monthly Revenue Trend</Typography>
            <Box sx={{ height: 400 }}>
              {dashboardData.monthlyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dashboardData.monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(val) => `${val/1000}k`} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Line type="monotone" dataKey="revenue" stroke="#1976d2" strokeWidth={3} dot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <Typography align="center" sx={{ mt: 10 }}>Insufficient data</Typography>}
            </Box>
          </Paper>
        </Grid>

        {/* Package-wise Distribution (New Pie Chart) */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 10, height: '100%', border: '1px solid #e0e0e0' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }} align="center">Revenue by Package</Typography>
            <Box sx={{ height: 400 }}>
              {dashboardData.revenueByPackage.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie 
                      data={dashboardData.revenueByPackage} 
                      innerRadius={50} 
                      outerRadius={80} 
                      dataKey="value" 
                      paddingAngle={5}
                      label={({percent}) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {dashboardData.revenueByPackage.map((entry, index) => (
                        <Cell key={index} fill={PACKAGE_COLORS[index % PACKAGE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              ) : <Typography align="center" sx={{ mt: 10 }}>No data</Typography>}
            </Box>
          </Paper>
        </Grid>

        {/* Status Distribution Pie Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 10, height: '100%', border: '1px solid #e0e0e0' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }} align="center">Status Overview</Typography>
            <Box sx={{ height: 400 }}>
              {statusPieData.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={statusPieData} innerRadius={60} outerRadius={80} dataKey="value" paddingAngle={5}>
                      {statusPieData.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <Typography align="center" sx={{ mt: 10 }}>No data</Typography>}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Pending Payments Table */}
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>Immediate Action Required (Pending/Overdue)</Typography>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: '#f8f9fa' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Client Name</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Package</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Amount</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 'bold' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {dashboardData.pendingPayments.map((p) => (
                <TableRow key={p._id} hover>
                  <TableCell>{p.clientName || p.clientId?.name || 'N/A'}</TableCell>
                  <TableCell>{p.packageName || 'General'}</TableCell>
                  <TableCell>{formatCurrency(p.amount)}</TableCell>
                  <TableCell>
                    <Chip label={p.paymentStatus} color={getStatusColor(p.paymentStatus)} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => onEditPayment(p)} color="primary" size="small"><Edit fontSize="small" /></IconButton>
                    <IconButton size="small"><Visibility fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {dashboardData.pendingPayments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3 }}>All bills are settled.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default PaymentDashboard;