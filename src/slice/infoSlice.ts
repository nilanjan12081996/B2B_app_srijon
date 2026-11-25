import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

interface StatementParams {
  startDate?: string;
  endDate?: string;
}

export const getVendorStatementReport = createAsyncThunk(
  'info/getVendorStatementReport',
  async (params: StatementParams | undefined, { rejectWithValue }) => {
    try {
      let query = '';
      if (params?.startDate && params?.endDate) {
        query = `?startDate=${params.startDate}&endDate=${params.endDate}`;
      }
      const response = await api.get(`customer-api/info/statement${query}`);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message ||
          error.response.data.error ||
          'Failed to fetch statement report'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getCustomerStatement = getVendorStatementReport;

export const updateVendorAddress = createAsyncThunk(
  'info/updateVendorAddress',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/info/update-address', payload);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message ||
          error.response.data.error ||
          'Failed to update address'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getVendorComments = createAsyncThunk(
  'info/getVendorComments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/comments');
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message ||
          error.response.data.error ||
          'Failed to fetch comments'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getVendorGstDetails = createAsyncThunk(
  'info/getVendorGstDetails',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-gst-data');
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch GST details');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateVendorGstDetails = createAsyncThunk(
  'info/updateVendorGstDetails',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/info/update-gst-data', payload);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to update GST details');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const vendorGstTreatmentList = createAsyncThunk(
  'info/vendorGstTreatmentList',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-all-gst-treatment');
      return response.data.data || [];
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch GST treatments');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const vendorGstStateCodeList = createAsyncThunk(
  'info/vendorGstStateCodeList',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-gst-state-code');
      return response.data.data || [];
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch GST state codes');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getVendorContactPerson = createAsyncThunk(
  'info/getVendorContactPerson',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-contact-person');
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch contact person');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateVendorContactPerson = createAsyncThunk(
  'info/updateVendorContactPerson',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/info/update-contact-person', payload);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to update contact person');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getCustomerContact = createAsyncThunk(
  'info/getCustomerContact',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-contact');
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message || error.response.data.error || 'Failed to fetch contact'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updateCustomerContact = createAsyncThunk(
  'info/updateCustomerContact',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/info/update-contact', payload);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message || error.response.data.error || 'Failed to update contact'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

interface InfoState {
  statementReport: any;
  statementLoading: boolean;
  statementError: string | null;
  comments: any[];
  commentsLoading: boolean;
  commentsError: string | null;
  gstDetails: any;
  gstLoading: boolean;
  gstTreatments: any[];
  gstStateCodes: any[];
  contactPersonData: any;
  contactPersonLoading: boolean;
}

const initialState: InfoState = {
  statementReport: null,
  statementLoading: false,
  statementError: null,
  comments: [],
  commentsLoading: false,
  commentsError: null,
  gstDetails: null,
  gstLoading: false,
  gstTreatments: [],
  gstStateCodes: [],
  contactPersonData: null,
  contactPersonLoading: false,
};

const infoSlice = createSlice({
  name: 'info',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getVendorStatementReport.pending, (state) => {
        state.statementLoading = true;
        state.statementError = null;
      })
      .addCase(getVendorStatementReport.fulfilled, (state, action) => {
        state.statementLoading = false;
        state.statementReport = action.payload;
      })
      .addCase(getVendorStatementReport.rejected, (state, action) => {
        state.statementLoading = false;
        state.statementError = action.payload as string;
      })
      .addCase(getVendorComments.pending, (state) => {
        state.commentsLoading = true;
        state.commentsError = null;
      })
      .addCase(getVendorComments.fulfilled, (state, action) => {
        state.commentsLoading = false;
        state.comments = action.payload.data || [];
      })
      .addCase(getVendorComments.rejected, (state, action) => {
        state.commentsLoading = false;
        state.commentsError = action.payload as string;
      })
      .addCase(getVendorGstDetails.pending, (state) => {
        state.gstLoading = true;
      })
      .addCase(getVendorGstDetails.fulfilled, (state, action) => {
        state.gstLoading = false;
        state.gstDetails = action.payload.data || action.payload;
      })
      .addCase(getVendorGstDetails.rejected, (state) => {
        state.gstLoading = false;
      })
      .addCase(vendorGstTreatmentList.fulfilled, (state, action) => {
        state.gstTreatments = action.payload;
      })
      .addCase(vendorGstStateCodeList.fulfilled, (state, action) => {
        state.gstStateCodes = action.payload;
      })
      .addCase(getVendorContactPerson.pending, (state) => {
        state.contactPersonLoading = true;
      })
      .addCase(getVendorContactPerson.fulfilled, (state, action) => {
        state.contactPersonLoading = false;
        state.contactPersonData = action.payload.data || action.payload;
      })
      .addCase(getVendorContactPerson.rejected, (state) => {
        state.contactPersonLoading = false;
      });
  },
});

export default infoSlice.reducer;
