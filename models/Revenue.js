import { Schema, model } from 'mongoose';

const revenueSchema = new Schema({
  month: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  totalPayments: {
    type: Number,
    default: 0
  },
  pendingPayments: {
    type: Number,
    default: 0
  },
  overduePayments: {
    type: Number,
    default: 0
  },
  payments: [{
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment'
    },
    amount: Number,
    date: Date
  }],
  packageBreakdown: [{
    packageName: String,
    count: Number,
    totalAmount: Number
  }],
  paymentMethodBreakdown: [{
    method: String,
    count: Number,
    totalAmount: Number
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

revenueSchema.index({ month: 1, year: 1 }, { unique: true });

export default model('Revenue', revenueSchema);