// @ts-nocheck
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

export interface DocumentTypeOption {
  value: string;
  label: string;
}

export interface ClientDocumentItem {
  documentType: string;
  documentNo?: string;
  fileName?: string;
  isApprove?: 'Y' | 'N';
}

interface CustomerDocumentState {
  documentTypes: DocumentTypeOption[];
  myDocuments: any;
  isLoading: boolean;
  uploadingDoc: boolean;
  error: string | null;
  successMsg: string | null;
}

const initialState: CustomerDocumentState = {
  documentTypes: [],
  myDocuments: null,
  isLoading: false,
  uploadingDoc: false,
  error: null,
  successMsg: null,
};

// 1. Fetch Document Types
export const fetchDocumentTypes = createAsyncThunk(
  'customerDocument/fetchDocumentTypes',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/doc/document-types');
      if (response.data.status_code === 200 || response.data.status) {
        return response.data.data || [];
      } else {
        return rejectWithValue(response.data.msg || 'Failed to fetch document types');
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

// 2. Fetch My Documents
export const fetchMyDocuments = createAsyncThunk(
  'customerDocument/fetchMyDocuments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/doc/my-documents');
      if (response.data.status_code === 200 || response.data.status) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.msg || 'Failed to fetch your documents');
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

// 3. Upload Multiple Documents
export const uploadMyDocuments = createAsyncThunk(
  'customerDocument/uploadMyDocuments',
  async (formData: FormData, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/doc/upload-docs', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.status_code === 200 || response.data.status) {
        return response.data;
      } else {
        return rejectWithValue(response.data.msg || 'Document upload failed');
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

// 4. Remove Single Document
export const removeMyDocument = createAsyncThunk(
  'customerDocument/removeMyDocument',
  async (documentType: string, { rejectWithValue }) => {
    try {
      const response = await api.delete('customer-api/doc/remove-doc', {
        data: { documentType },
      });

      if (response.data.status_code === 200 || response.data.status) {
        return response.data;
      } else {
        return rejectWithValue(response.data.msg || 'Failed to remove document');
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

// 5. Upload Signed Agreement
export const uploadSignedAgreement = createAsyncThunk(
  'customerDocument/uploadSignedAgreement',
  async (formData: FormData, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/doc/upload-signed-agreement', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success || response.data.status_code === 200) {
        return response.data;
      } else {
        return rejectWithValue(response.data.msg || 'Agreement upload failed');
      }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

const customerDocumentSlice = createSlice({
  name: 'customerDocument',
  initialState,
  reducers: {
    clearDocumentMessages: (state) => {
      state.error = null;
      state.successMsg = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // 1. Fetch Document Types
      .addCase(fetchDocumentTypes.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchDocumentTypes.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.documentTypes = Array.isArray(payload) ? payload : [];
      })
      .addCase(fetchDocumentTypes.rejected, (state, { payload }) => {
        state.isLoading = false;
        state.error = payload as string;
      })

      // 2. Fetch My Documents
      .addCase(fetchMyDocuments.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchMyDocuments.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.myDocuments = payload;
      })
      .addCase(fetchMyDocuments.rejected, (state, { payload }) => {
        state.isLoading = false;
        state.error = payload as string;
      })

      // 3. Upload Documents
      .addCase(uploadMyDocuments.pending, (state) => {
        state.uploadingDoc = true;
        state.error = null;
        state.successMsg = null;
      })
      .addCase(uploadMyDocuments.fulfilled, (state, { payload }) => {
        state.uploadingDoc = false;
        state.successMsg = payload?.msg || 'Documents saved successfully';
        state.myDocuments = payload?.data;
      })
      .addCase(uploadMyDocuments.rejected, (state, { payload }) => {
        state.uploadingDoc = false;
        state.error = payload as string;
      })

      // 4. Remove Document
      .addCase(removeMyDocument.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.successMsg = null;
      })
      .addCase(removeMyDocument.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.successMsg = payload?.msg || 'Document removed successfully';
        state.myDocuments = payload?.data;
      })
      .addCase(removeMyDocument.rejected, (state, { payload }) => {
        state.isLoading = false;
        state.error = payload as string;
      })

      // 5. Upload Signed Agreement
      .addCase(uploadSignedAgreement.pending, (state) => {
        state.uploadingDoc = true;
        state.error = null;
        state.successMsg = null;
      })
      .addCase(uploadSignedAgreement.fulfilled, (state, { payload }) => {
        state.uploadingDoc = false;
        state.successMsg = payload?.msg || 'Agreement uploaded successfully';
      })
      .addCase(uploadSignedAgreement.rejected, (state, { payload }) => {
        state.uploadingDoc = false;
        state.error = payload as string;
      });
  },
});

export const { clearDocumentMessages } = customerDocumentSlice.actions;
export default customerDocumentSlice.reducer;
