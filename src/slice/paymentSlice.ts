//@ts-nocheck
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

export const getCustomerTransactionsList = createAsyncThunk(
  'payment/getCustomerTransactionsList',
  async (queryParams, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/payments/transactions', {
        params: queryParams,
      });

      if (response && response.data && (response.data.status_code === 200 || response.data.success)) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || response.data?.message || 'Failed to fetch transactions');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchCustomerBankDetails = createAsyncThunk(
  'payment/fetchCustomerBankDetails',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/payments/get-bank-details');
      if (response.data?.status_code === 200 || response.data?.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to fetch bank details');
      }
    } catch (error) {
      if (error.response) {
        return rejectWithValue(error.response?.data?.msg || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateCustomerBankDetails = createAsyncThunk(
  'payment/updateCustomerBankDetails',
  async (bankData, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/payments/update-bank-details', bankData);
      if (response.data?.status_code === 200 || response.data?.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'Failed to update bank details');
      }
    } catch (error) {
      if (error.response) {
        return rejectWithValue(error.response?.data?.msg || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getCustomerRefundTransactions = createAsyncThunk(
  'payment/getCustomerRefundTransactions',
  async (queryParams, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/payments/get-refund-data', {
        params: queryParams,
      });
      if (response.data?.status_code === 200 || response.data?.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'Failed to fetch refund transactions');
      }
    } catch (error) {
      if (error.response) {
        return rejectWithValue(error.response.data || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchCustomerInvoices = createAsyncThunk(
  'payment/fetchCustomerInvoices',
  async (queryParams, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/payments/invoices', {
        params: queryParams,
      });
      if (response.data?.status_code === 200 || response.data?.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'Failed to fetch invoices');
      }
    } catch (error) {
      // Invoices might not have an active endpoint or return empty
      return rejectWithValue(error.message);
    }
  }
);

export const fetchCustomerProposals = createAsyncThunk(
  'payment/fetchCustomerProposals',
  async (queryParams, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/payments/get-proposal', {
        params: queryParams,
      });
      if (response?.data?.statusCode === 200 || response?.data?.status) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.message || 'No proposals found');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateProposalStatusB2B = createAsyncThunk(
  'payment/updateProposalStatusB2B',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.post(
        'customer-api/leads/update-status-proposal-B2B',
        payload
      );
      if (response?.data?.status || response?.data?.statusCode === 200) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || response.data?.message || 'Failed to update proposal status');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || 'An error occurred while updating status');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchB2BPdfData = createAsyncThunk(
  'payment/fetchB2BPdfData',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/payments/get-b2b-pdf-data/${id}`);
      if (response?.data?.status) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to fetch PDF details');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || 'An error occurred while fetching PDF data');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchB2BQuotations = createAsyncThunk(
  'payment/fetchB2BQuotations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/get-quotation');
      if (response?.data?.statusCode === 200 || response?.data?.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.message || 'No quotations found');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.msg || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateB2BQuotationStatus = createAsyncThunk(
  'payment/updateB2BQuotationStatus',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/leads/update-status-b2b', payload);
      if (response?.data?.statusCode === 200 || response?.data?.status === true) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to update status');
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || 'An error occurred');
      }
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  loading: false,
  error: null,
  transactionsList: [],
  bankDetails: {},
  refundList: [],
  isRefundLoading: false,
  refundError: null,
  invoicesList: [],
  proposalList: [],
  proposalStats: null,
  proposalPagination: null,
  isProposalsLoading: false,
  proposalsError: null,
  isStatusUpdating: false,
  statusUpdateSuccess: null,
  quotationList: [],
  quotationStats: null,
  isQuotationLoading: false,
  quotationError: null,
  isQuotationUpdating: false,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    clearPaymentError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Transactions List
      .addCase(getCustomerTransactionsList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getCustomerTransactionsList.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.transactionsList = payload;
        state.error = null;
      })
      .addCase(getCustomerTransactionsList.rejected, (state, { payload }) => {
        state.loading = false;
        state.transactionsList = [];
        state.error = payload;
      })
      // Bank Details
      .addCase(fetchCustomerBankDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomerBankDetails.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.bankDetails = payload;
        state.error = null;
      })
      .addCase(fetchCustomerBankDetails.rejected, (state, { payload }) => {
        state.loading = false;
        state.bankDetails = null;
        state.error = payload;
      })
      // Update Bank Details
      .addCase(updateCustomerBankDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCustomerBankDetails.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(updateCustomerBankDetails.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
      })
      // Refund List
      .addCase(getCustomerRefundTransactions.pending, (state) => {
        state.loading = true;
        state.isRefundLoading = true;
        state.refundError = null;
      })
      .addCase(getCustomerRefundTransactions.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.isRefundLoading = false;
        state.refundList = payload;
        state.refundError = null;
      })
      .addCase(getCustomerRefundTransactions.rejected, (state, { payload }) => {
        state.loading = false;
        state.isRefundLoading = false;
        state.refundList = [];
        state.refundError = payload;
      })
      // Invoices List
      .addCase(fetchCustomerInvoices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomerInvoices.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.invoicesList = payload;
        state.error = null;
      })
      .addCase(fetchCustomerInvoices.rejected, (state) => {
        state.loading = false;
        state.invoicesList = [];
      })
      // Proposals List
      .addCase(fetchCustomerProposals.pending, (state) => {
        state.isProposalsLoading = true;
        state.proposalsError = null;
      })
      .addCase(fetchCustomerProposals.fulfilled, (state, { payload }) => {
        state.isProposalsLoading = false;
        state.proposalList = payload?.data || [];
        state.proposalStats = payload?.stats || null;
        state.proposalPagination = payload?.pagination || null;
        state.proposalsError = null;
      })
      .addCase(fetchCustomerProposals.rejected, (state, { payload }) => {
        state.isProposalsLoading = false;
        state.proposalList = [];
        state.proposalStats = null;
        state.proposalPagination = null;
        state.proposalsError = payload;
      })
      // Update Proposal Status
      .addCase(updateProposalStatusB2B.pending, (state) => {
        state.isStatusUpdating = true;
      })
      .addCase(updateProposalStatusB2B.fulfilled, (state, { payload }) => {
        state.isStatusUpdating = false;
        state.statusUpdateSuccess = payload?.msg || 'Updated';
      })
      .addCase(updateProposalStatusB2B.rejected, (state, { payload }) => {
        state.isStatusUpdating = false;
        state.proposalsError = payload;
      })
      // Fetch B2B Quotations
      .addCase(fetchB2BQuotations.pending, (state) => {
        state.isQuotationLoading = true;
        state.quotationError = null;
      })
      .addCase(fetchB2BQuotations.fulfilled, (state, { payload }) => {
        state.isQuotationLoading = false;
        const list = Array.isArray(payload) ? payload : (payload?.data || []);
        state.quotationList = list;
        const total = list.length;
        const approved = list.filter((q: any) => q.isApproved === 'A').length;
        const rejected = list.filter((q: any) => q.isApproved === 'NA').length;
        const pending = list.filter((q: any) => q.isApproved !== 'A' && q.isApproved !== 'NA').length;
        state.quotationStats = {
          total,
          approved,
          rejected,
          pending,
        };
      })
      .addCase(fetchB2BQuotations.rejected, (state, { payload }) => {
        state.isQuotationLoading = false;
        state.quotationList = [];
        state.quotationStats = null;
        state.quotationError = payload;
      })
      // Update B2B Quotation Status
      .addCase(updateB2BQuotationStatus.pending, (state) => {
        state.isQuotationUpdating = true;
      })
      .addCase(updateB2BQuotationStatus.fulfilled, (state) => {
        state.isQuotationUpdating = false;
      })
      .addCase(updateB2BQuotationStatus.rejected, (state, { payload }) => {
        state.isQuotationUpdating = false;
        state.quotationError = payload;
      });
  },
});

export const { clearPaymentError } = paymentSlice.actions;
export default paymentSlice.reducer;

