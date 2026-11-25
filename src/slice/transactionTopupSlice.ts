// @ts-nocheck
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

// 1. Fetch Wallet Balance
export const fetchWalletBalance = createAsyncThunk(
  'transactionTopup/fetchWalletBalance',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/transaction/balance');
      if (response.data && (response.data.success || response.data.status_code === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.message || response.data?.msg || 'Failed to fetch wallet balance');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'An error occurred while fetching balance');
      }
      return rejectWithValue(error.message);
    }
  }
);

// 2. Create Razorpay Order / Payment Link
export const createRazorpayOrder = createAsyncThunk(
  'transactionTopup/createOrder',
  async (amount: number | string, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/topup/create-order', { amount: Number(amount) });
      if (response.data && (response.data.success || response.data.status_code === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || response.data?.message || 'Failed to create payment link');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'Failed to initiate payment');
      }
      return rejectWithValue(error.message);
    }
  }
);

// 3. Verify Razorpay Payment
export const verifyRazorpayPayment = createAsyncThunk(
  'transactionTopup/verifyPayment',
  async (paymentData: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/topup/verify-payment', paymentData);
      if (response.data && (response.data.success || response.data.status_code === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || response.data?.message || 'Payment verification failed');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'Verification error');
      }
      return rejectWithValue(error.message);
    }
  }
);

// 4. Fetch Completed Transactions (Recharge History)
export const fetchMyTransactions = createAsyncThunk(
  'transactionTopup/fetchMyTransactions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/transaction/read-wallet');
      if (response.data && (response.data.success || response.data.status_code === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.message || response.data?.msg || 'Failed to fetch transactions');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.msg || 'An error occurred while fetching transactions');
      }
      return rejectWithValue(error.message);
    }
  }
);

// 5. Fetch Failed / Pending Transactions
export const fetchFailedPendingTransactions = createAsyncThunk(
  'transactionTopup/fetchFailedPendingTransactions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/transaction/failed-pending-list');
      if (response.data && (response.data.success || response.data.status_code === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.message || response.data?.msg || 'Failed to fetch failed/pending transactions');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'An error occurred while fetching transactions');
      }
      return rejectWithValue(error.message);
    }
  }
);

interface TransactionTopupState {
  walletBalance: any | null;
  isBalanceLoading: boolean;
  balanceError: string | null;

  isCreatingOrder: boolean;
  createOrderError: string | null;
  lastOrderRes: any | null;

  isVerifyingPayment: boolean;
  verifyPaymentError: string | null;

  myTransactions: { data: any[] };
  isTransactionsLoading: boolean;
  transactionsError: string | null;

  failedPendingTransactions: any[];
  isFailedPendingLoading: boolean;
  failedPendingError: string | null;
}

const initialState: TransactionTopupState = {
  walletBalance: null,
  isBalanceLoading: false,
  balanceError: null,

  isCreatingOrder: false,
  createOrderError: null,
  lastOrderRes: null,

  isVerifyingPayment: false,
  verifyPaymentError: null,

  myTransactions: { data: [] },
  isTransactionsLoading: false,
  transactionsError: null,

  failedPendingTransactions: [],
  isFailedPendingLoading: false,
  failedPendingError: null,
};

const transactionTopupSlice = createSlice({
  name: 'transactionTopup',
  initialState,
  reducers: {
    clearTopupErrors: (state) => {
      state.balanceError = null;
      state.createOrderError = null;
      state.verifyPaymentError = null;
      state.transactionsError = null;
      state.failedPendingError = null;
    },
    resetOrderState: (state) => {
      state.isCreatingOrder = false;
      state.createOrderError = null;
      state.lastOrderRes = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // 1. Wallet Balance
      .addCase(fetchWalletBalance.pending, (state) => {
        state.isBalanceLoading = true;
        state.balanceError = null;
      })
      .addCase(fetchWalletBalance.fulfilled, (state, { payload }) => {
        state.isBalanceLoading = false;
        state.walletBalance = payload?.data || payload;
        state.balanceError = null;
      })
      .addCase(fetchWalletBalance.rejected, (state, { payload }) => {
        state.isBalanceLoading = false;
        state.balanceError = (payload as string) || 'Failed to fetch balance';
      })

      // 2. Create Order
      .addCase(createRazorpayOrder.pending, (state) => {
        state.isCreatingOrder = true;
        state.createOrderError = null;
        state.lastOrderRes = null;
      })
      .addCase(createRazorpayOrder.fulfilled, (state, { payload }) => {
        state.isCreatingOrder = false;
        state.lastOrderRes = payload;
        state.createOrderError = null;
      })
      .addCase(createRazorpayOrder.rejected, (state, { payload }) => {
        state.isCreatingOrder = false;
        state.createOrderError = (payload as string) || 'Failed to create order';
      })

      // 3. Verify Payment
      .addCase(verifyRazorpayPayment.pending, (state) => {
        state.isVerifyingPayment = true;
        state.verifyPaymentError = null;
      })
      .addCase(verifyRazorpayPayment.fulfilled, (state) => {
        state.isVerifyingPayment = false;
        state.verifyPaymentError = null;
      })
      .addCase(verifyRazorpayPayment.rejected, (state, { payload }) => {
        state.isVerifyingPayment = false;
        state.verifyPaymentError = (payload as string) || 'Verification failed';
      })

      // 4. My Transactions (Recharge History)
      .addCase(fetchMyTransactions.pending, (state) => {
        state.isTransactionsLoading = true;
        state.transactionsError = null;
      })
      .addCase(fetchMyTransactions.fulfilled, (state, { payload }) => {
        state.isTransactionsLoading = false;
        state.myTransactions = payload;
        state.transactionsError = null;
      })
      .addCase(fetchMyTransactions.rejected, (state, { payload }) => {
        state.isTransactionsLoading = false;
        state.myTransactions = { data: [] };
        state.transactionsError = (payload as string) || 'Failed to fetch transactions';
      })

      // 5. Failed & Pending Transactions
      .addCase(fetchFailedPendingTransactions.pending, (state) => {
        state.isFailedPendingLoading = true;
        state.failedPendingError = null;
      })
      .addCase(fetchFailedPendingTransactions.fulfilled, (state, { payload }) => {
        state.isFailedPendingLoading = false;
        state.failedPendingTransactions = payload?.data || (Array.isArray(payload) ? payload : []);
        state.failedPendingError = null;
      })
      .addCase(fetchFailedPendingTransactions.rejected, (state, { payload }) => {
        state.isFailedPendingLoading = false;
        state.failedPendingTransactions = [];
        state.failedPendingError = (payload as string) || 'Failed to fetch failed/pending';
      });
  },
});

export const { clearTopupErrors, resetOrderState } = transactionTopupSlice.actions;
export default transactionTopupSlice.reducer;
