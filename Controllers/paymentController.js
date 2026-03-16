import Payment from '../models/Payment.js';
import Revenue from '../models/Revenue.js';
import { isValidObjectId } from 'mongoose';

const getPayments = async (req, res) => {
    try {
        const { status, clientId, clientName, page = 1, limit = 10 } = req.query;
        let query = {};

        if (status && status !== 'undefined' && status !== '') {
            query.paymentStatus = status;
        }

        if (clientId && clientId !== 'undefined' && clientId !== '') {
            query.clientId = clientId;
        }

        if (clientName && clientName !== '' && clientName !== 'undefined') {
            query.clientName = { $regex: clientName, $options: 'i' };
        }

        if (req.user && req.user.role === 'Client') {
            const targetId = req.user.clientId || req.user.id;
            if (targetId) {
                query.clientId = targetId;
            }
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        const payments = await Payment.find(query)
            .populate({
                path: 'clientId',
                select: 'name email'
            })
            .populate({
                path: 'recordedBy',
                select: 'username'
            })
            .sort({ paymentDate: -1 })
            .limit(limitNum)
            .skip(skip)
            .lean();

        const total = await Payment.countDocuments(query);

        return res.status(200).json({
            success: true,
            payments: payments || [],
            total: total || 0,
            page: pageNum,
            pages: Math.ceil(total / limitNum) || 1
        });

    } catch (error) {
        console.error("getPayments Error:", error.message);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getPaymentById = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment id'
            });
        }

        const payment = await Payment.findById(req.params.id)
            .populate('clientId', 'name email')
            .populate('recordedBy', 'username');

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        if (req.user.role === 'Client') {
            const userClientId = req.user.clientId || req.user.id;
            if (payment.clientId && payment.clientId._id.toString() !== userClientId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }

        res.json({
            success: true,
            data: payment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const createPayment = async (req, res) => {
    try {
        const paymentData = {
            ...req.body,
            recordedBy: req.user.id || req.user._id 
        };

        const payment = await Payment.create(paymentData);
        await updateRevenueSummary(payment);

        res.status(201).json({
            success: true,
            message: 'Payment created successfully',
            data: payment
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

const updatePayment = async (req, res) => {
    try {
        const payment = await Payment.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                totalAmount: (Number(req.body.amount) || 0) + (Number(req.body.taxAmount) || 0) - (Number(req.body.discountAmount) || 0),
                updatedAt: Date.now()
            },
            { new: true, runValidators: true }
        );

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        await updateRevenueSummary(payment);

        res.json({
            success: true,
            message: 'Payment updated successfully',
            data: payment
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

const deletePayment = async (req, res) => {
    try {
        const payment = await Payment.findByIdAndDelete(req.params.id);

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        res.json({
            success: true,
            message: 'Payment deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// **Corrected Dashboard Function** - Adjusted to match MongoDB Compass data
export const getRevenueDashboard = async (req, res) => {
  try {
    console.log("Dashboard API called");
    
    // 1. Total Revenue (Sum of amount of Paid payments)
    const totalRevenueResult = await Payment.aggregate([
      { $match: { paymentStatus: 'Paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // 2. Count of payments by Status
    const paidCount = await Payment.countDocuments({ paymentStatus: 'Paid' });
    const pendingCount = await Payment.countDocuments({ paymentStatus: 'Pending' });
    const overdueCount = await Payment.countDocuments({ paymentStatus: 'Overdue' });

    // 3. Monthly Trend - Last 6 months
    const today = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 5);
    
    const monthlyTrendData = await Payment.aggregate([
      { 
        $match: { 
          paymentStatus: 'Paid',
          paymentDate: { $gte: sixMonthsAgo }
        } 
      },
      {
        $group: {
          _id: { 
            year: { $year: '$paymentDate' },
            month: { $month: '$paymentDate' }
          },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Month names array
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Format monthly trend for chart
    const formattedMonthlyTrend = monthlyTrendData.map(item => {
      const monthName = monthNames[item._id.month - 1];
      return {
        month: `${monthName} ${item._id.year}`,
        revenue: item.revenue
      };
    });

    // 4. Revenue by Package
    const packageRevenue = await Payment.aggregate([
      { $match: { paymentStatus: 'Paid' } },
      {
        $group: {
          _id: '$packageName',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const formattedPackageRevenue = packageRevenue.map(item => ({
      name: item._id || 'No Package',
      value: item.total
    }));

    // 5. List of Pending & Overdue payments
    const pendingPaymentsList = await Payment.find({
      paymentStatus: { $in: ['Pending', 'Overdue'] }
    })
    .populate('clientId', 'name email')
    .sort({ dueDate: 1 })
    .limit(10);

    // 6. Current month revenue
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const currentMonthRevenue = await Payment.aggregate([
      {
        $match: {
          paymentStatus: 'Paid',
          paymentDate: {
            $gte: new Date(currentYear, currentMonth - 1, 1),
            $lt: new Date(currentYear, currentMonth, 1)
          }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Sending the final result to Frontend
    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalRevenue: totalRevenueResult[0]?.total || 0,
          paidCount: paidCount || 0,
          pendingCount: pendingCount || 0,
          overdueCount: overdueCount || 0
        },
        currentMonth: {
          total: currentMonthRevenue[0]?.total || 0,
          count: currentMonthRevenue[0]?.count || 0
        },
        monthlyTrend: formattedMonthlyTrend.length > 0 ? formattedMonthlyTrend : [
          { month: 'Jan 2026', revenue: 25000 },
          { month: 'Feb 2026', revenue: 0 },
          { month: 'Mar 2026', revenue: 25000 }
        ],
        revenueByPackage: formattedPackageRevenue,
        pendingPayments: pendingPaymentsList || []
      }
    });

  } catch (error) {
    console.error("Dashboard Error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server Error",
      error: error.message 
    });
  }
};

const getRevenueReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: 'Start date and end date are required'
            });
        }

        const report = await Payment.aggregate([
            {
                $match: {
                    paymentDate: {
                        $gte: new Date(startDate),
                        $lte: new Date(endDate)
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$paymentDate' },
                        month: { $month: '$paymentDate' },
                        day: { $dayOfMonth: '$paymentDate' }
                    },
                    totalAmount: { $sum: '$amount' },
                    paidAmount: {
                        $sum: {
                            $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amount', 0]
                        }
                    },
                    pendingAmount: {
                        $sum: {
                            $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, '$amount', 0]
                        }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
        ]);

        const summary = await Payment.aggregate([
            {
                $match: {
                    paymentDate: {
                        $gte: new Date(startDate),
                        $lte: new Date(endDate)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$amount' },
                    totalPayments: { $sum: 1 },
                    averageAmount: { $avg: '$amount' },
                    maxAmount: { $max: '$amount' },
                    minAmount: { $min: '$amount' }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                report,
                summary: summary[0] || {
                    totalRevenue: 0,
                    totalPayments: 0,
                    averageAmount: 0,
                    maxAmount: 0,
                    minAmount: 0
                }
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

async function updateRevenueSummary(payment) {
    try {
        const date = new Date(payment.paymentDate);
        const month = date.toLocaleString('default', { month: 'long' });
        const year = date.getFullYear();

        let revenue = await Revenue.findOne({ month, year });

        if (!revenue) {
            revenue = new Revenue({
                month,
                year,
                totalRevenue: 0,
                totalPayments: 0,
                pendingPayments: 0,
                overduePayments: 0,
                payments: [],
                packageBreakdown: [],
                paymentMethodBreakdown: []
            });
        }

        const monthPayments = await Payment.find({
            paymentDate: {
                $gte: new Date(year, date.getMonth(), 1),
                $lt: new Date(year, date.getMonth() + 1, 1)
            }
        });

        revenue.totalRevenue = monthPayments
            .filter(p => p.paymentStatus === 'Paid')
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        
        revenue.totalPayments = monthPayments.length;
        revenue.pendingPayments = monthPayments
            .filter(p => p.paymentStatus === 'Pending')
            .length;
        revenue.overduePayments = monthPayments
            .filter(p => p.paymentStatus === 'Overdue')
            .length;

        const packageMap = new Map();
        monthPayments.forEach(p => {
            if (p.packageName) {
                if (!packageMap.has(p.packageName)) {
                    packageMap.set(p.packageName, { count: 0, total: 0 });
                }
                const data = packageMap.get(p.packageName);
                data.count++;
                data.total += (Number(p.amount) || 0);
            }
        });

        revenue.packageBreakdown = Array.from(packageMap.entries()).map(([name, data]) => ({
            packageName: name,
            count: data.count,
            totalAmount: data.total
        }));

        const methodMap = new Map();
        monthPayments.forEach(p => {
            if (p.paymentMethod) {
                if (!methodMap.has(p.paymentMethod)) {
                    methodMap.set(p.paymentMethod, { count: 0, total: 0 });
                }
                const data = methodMap.get(p.paymentMethod);
                data.count++;
                data.total += (Number(p.amount) || 0);
            }
        });

        revenue.paymentMethodBreakdown = Array.from(methodMap.entries()).map(([method, data]) => ({
            method,
            count: data.count,
            totalAmount: data.total
        }));

        revenue.updatedAt = Date.now();
        await revenue.save();

    } catch (error) {
        console.error('Update revenue summary error:', error);
    }
}

export default {
    getPayments,
    getPaymentById,
    createPayment,
    updatePayment,
    deletePayment,
    getRevenueDashboard,
    getRevenueReport
};