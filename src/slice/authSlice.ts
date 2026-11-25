//@ts-nocheck
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const loginVendor = createAsyncThunk(
  'auth/loginVendor',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/login', credentials);
      if (response.data.token) {
        await AsyncStorage.setItem('token', response.data.token);
      }
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Login failed');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const registerVendor = createAsyncThunk(
  'auth/registerVendor',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/registration', payload);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Registration failed');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getVendorProfile = createAsyncThunk(
  'auth/getVendorProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/profile');
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch profile');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getVendorAddress = createAsyncThunk(
  'auth/getVendorAddress',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/info/get-address');
      return response.data.data || response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message || error.response.data.error || 'Failed to fetch address');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/change-password', payload);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'Failed to change password'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const checkAuth = createAsyncThunk(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        return token;
      }
      return rejectWithValue('No token found');
    } catch (error) {
      return rejectWithValue('Error fetching token');
    }
  }
);

export const getVendorDocuments = createAsyncThunk(
  'auth/getVendorDocuments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/doc/my-documents');
      return response.data?.data || null;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'Failed to fetch documents');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const uploadProfilePicture = createAsyncThunk(
  'auth/uploadProfilePicture',
  async (fileAsset: any, { rejectWithValue, dispatch }) => {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: fileAsset.uri,
        name: fileAsset.fileName || 'profile.jpg',
        type: fileAsset.type || 'image/jpeg',
      });

      const response = await api.post('customer-api/doc/upload-profile-pic', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.data?.status_code === 200 || response.data?.data) {
        dispatch(getVendorDocuments());
      }
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.msg || error.response.data.message || 'Failed to upload profile picture');
      }
      return rejectWithValue(error.message);
    }
  }
);

export const performLogout = createAsyncThunk(
  'auth/performLogout',
  async (_, { dispatch }) => {
    await AsyncStorage.removeItem('token');
    dispatch(logout());
  }
);

const initialState = {
  user: null,
  address: null,
  token: null,
  profilePicture: null,
  loading: false,
  uploadingProfilePic: false,
  error: null,
  isAuthChecked: false,
  isLoggedOut: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.profilePicture = null;
      state.isLoggedOut = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginVendor.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.resData;
        state.token = action.payload.token;
        state.isLoggedOut = false;
      })
      .addCase(loginVendor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerVendor.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerVendor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.token = action.payload;
        state.isAuthChecked = true;
        state.isLoggedOut = false;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.token = null;
        state.isAuthChecked = true;
      })
      .addCase(getVendorProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getVendorProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.data || action.payload;
      })
      .addCase(getVendorProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(getVendorAddress.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getVendorAddress.fulfilled, (state, action) => {
        state.loading = false;
        state.address = action.payload;
      })
      .addCase(getVendorAddress.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(getVendorDocuments.fulfilled, (state, action) => {
        if (action.payload && action.payload.profilePicture) {
          state.profilePicture = action.payload.profilePicture;
        }
      })
      .addCase(uploadProfilePicture.pending, (state) => {
        state.uploadingProfilePic = true;
      })
      .addCase(uploadProfilePicture.fulfilled, (state, action) => {
        state.uploadingProfilePic = false;
        if (action.payload?.data?.profilePicture) {
          state.profilePicture = action.payload.data.profilePicture;
        }
      })
      .addCase(uploadProfilePicture.rejected, (state, action) => {
        state.uploadingProfilePic = false;
        state.error = action.payload;
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
