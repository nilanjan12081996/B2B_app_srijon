//@ts-nocheck
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

export const fetchCountries = createAsyncThunk(
  'location/fetchCountries',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/location/countries');
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || 'Failed to fetch countries');
    }
  }
);

export const fetchStates = createAsyncThunk(
  'location/fetchStates',
  async (countryId: string | number, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/location/states/${countryId}`);
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || 'Failed to fetch states');
    }
  }
);

export const fetchCities = createAsyncThunk(
  'location/fetchCities',
  async (stateId: string | number, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/location/cities/${stateId}`);
      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || 'Failed to fetch cities');
    }
  }
);

const initialState = {
  countries: [],
  states: [],
  cities: [],
  loadingCountries: false,
  loadingStates: false,
  loadingCities: false,
  error: null,
};

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    clearStates: (state) => {
      state.states = [];
    },
    clearCities: (state) => {
      state.cities = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Countries
      .addCase(fetchCountries.pending, (state) => {
        state.loadingCountries = true;
      })
      .addCase(fetchCountries.fulfilled, (state, action) => {
        state.loadingCountries = false;
        state.countries = action.payload || [];
      })
      .addCase(fetchCountries.rejected, (state, action) => {
        state.loadingCountries = false;
        state.error = action.payload;
      })
      // States
      .addCase(fetchStates.pending, (state) => {
        state.loadingStates = true;
      })
      .addCase(fetchStates.fulfilled, (state, action) => {
        state.loadingStates = false;
        state.states = action.payload || [];
      })
      .addCase(fetchStates.rejected, (state, action) => {
        state.loadingStates = false;
        state.error = action.payload;
      })
      // Cities
      .addCase(fetchCities.pending, (state) => {
        state.loadingCities = true;
      })
      .addCase(fetchCities.fulfilled, (state, action) => {
        state.loadingCities = false;
        state.cities = action.payload || [];
      })
      .addCase(fetchCities.rejected, (state, action) => {
        state.loadingCities = false;
        state.error = action.payload;
      });
  },
});

export const { clearStates, clearCities } = locationSlice.actions;
export default locationSlice.reducer;
