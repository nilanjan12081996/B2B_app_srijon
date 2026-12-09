// @ts-nocheck
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../utils/axiosConfig';

export const fetchAllCities = createAsyncThunk(
  'tour/fetchAllCities',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/location/get-all-city');
      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to fetch cities');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const searchPackageByCityName = createAsyncThunk(
  'tour/searchPackageByCityName',
  async (searchQuery: string = '', { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/tour/search-package-by-city-name', {
        params: { q: searchQuery },
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No packages found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchHotels = createAsyncThunk(
  'tour/fetchHotels',
  async (queryParams: { q?: string } = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/tour/hotels/search-hotel-by-city-name', {
        params: queryParams,
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No hotels found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchHomeStays = createAsyncThunk(
  'tour/fetchHomeStays',
  async (queryParams: { q?: string } = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/tour/hotels/search-homestay-by-city-name', {
        params: queryParams,
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No Home Stays found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTransports = createAsyncThunk(
  'tour/fetchTransports',
  async (
    queryParams: { from?: string; to?: string; q?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/tour/transport/search-by-name', {
        params: queryParams,
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No transports found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchBuses = createAsyncThunk(
  'tour/fetchBuses',
  async (
    queryParams: { from?: string; to?: string; q?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/tour/transport/search-bus', {
        params: queryParams,
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No buses found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchActivities = createAsyncThunk(
  'tour/fetchActivities',
  async (
    queryParams: { q?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/tour/activity/search-by-city-name', {
        params: queryParams,
      });

      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.msg || 'No activities found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchActivityDetailsById = createAsyncThunk(
  'tour/fetchActivityDetailsById',
  async (id: string | number, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/tour/activity/details/${id}`);
      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(
          response.data?.msg || 'Failed to fetch activity details'
        );
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg ||
            error.response.data.message ||
            'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchPackageDetails = createAsyncThunk(
  'tour/fetchPackageDetails',
  async (packageId: string | number, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/tour/package-details/${packageId}`);

      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Package details not found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTransportDetailsById = createAsyncThunk(
  'tour/fetchTransportDetailsById',
  async (
    { id, routeId }: { id: string | number; routeId?: string | number },
    { rejectWithValue }
  ) => {
    try {
      const queryParams = routeId ? `?routeId=${routeId}` : '';
      const response = await api.get(
        `customer-api/tour/transport/get-transport-by-id/${id}${queryParams}`
      );
      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(
          response.data?.msg || 'Failed to fetch transport details'
        );
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg ||
            error.response.data.message ||
            'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchReviewsByProperty = createAsyncThunk(
  'tour/fetchReviewsByProperty',
  async (
    {
      property_id,
      property_type,
      page = 1,
      limit = 10,
    }: {
      property_id: string | number;
      property_type: string;
      page?: number;
      limit?: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/review/list', {
        params: { property_id, property_type, page, limit },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

export const fetchPropertyRatingSummary = createAsyncThunk(
  'tour/fetchPropertyRatingSummary',
  async (
    {
      property_id,
      property_type,
    }: { property_id: string | number; property_type: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/review/summary', {
        params: { property_id, property_type },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

export const checkReviewEligibility = createAsyncThunk(
  'tour/checkReviewEligibility',
  async (
    {
      property_id,
      property_type,
    }: { property_id: string | number; property_type: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/review/eligibility', {
        params: { property_id, property_type },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

export const submitReview = createAsyncThunk(
  'tour/submitReview',
  async (reviewData: any, { rejectWithValue }) => {
    try {
      const response = await api.post('customer-api/review/submit', reviewData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.msg || error.message);
    }
  }
);

export const fetchHotelDetailsWithRooms = createAsyncThunk(
  'tour/fetchHotelDetailsWithRooms',
  async (hotelId: string | number, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `customer-api/tour/hotels/details-with-rooms/${hotelId}`
      );

      if (
        response.data &&
        (response.data.success || response.data.statusCode === 200)
      ) {
        return response.data.data;
      } else {
        return rejectWithValue(
          response.data?.msg || 'Failed to fetch hotel details'
        );
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg ||
            error.response.data.message ||
            'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const searchTransports = createAsyncThunk(
  'tour/searchTransports',
  async (
    queryParams: { from?: string; to?: string; acFilter?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get('customer-api/tour/transport/search-transports', {
        params: queryParams,
      });

      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'No transports found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data || 'An error occurred while fetching transports'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const searchActivities = createAsyncThunk(
  'tour/searchActivities',
  async (
    queryParams: { from?: string; to?: string } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get(
        'customer-api/tour/activity/search-activities-by-route',
        {
          params: queryParams,
        }
      );

      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'No activities found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data || 'An error occurred while fetching activities'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const searchHotels = createAsyncThunk(
  'tour/searchHotels',
  async (
    queryParams: {
      from?: string;
      to?: string;
      acFilter?: string;
      mpFilter?: string;
    } = {},
    { rejectWithValue }
  ) => {
    try {
      const response = await api.get(
        'customer-api/tour/hotels/search-hotels-by-route',
        {
          params: queryParams,
        }
      );

      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data;
      } else {
        return rejectWithValue(response.data || 'No hotels found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data || 'An error occurred while fetching hotels'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const submitServiceLead = createAsyncThunk(
  'lead/submitServiceLead',
  async (leadData: any, { rejectWithValue }) => {
    try {
      const response = await api.post(
        'customer-api/leads/save-service-lead',
        leadData
      );

      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to create lead');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data?.msg || error.response.data?.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const createPortalLead = createAsyncThunk(
  'tour/createPortalLead',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await api.post(
        'customer-api/leads/create_lead_customer',
        payload
      );
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred while creating lead'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const saveQuotationB2B = createAsyncThunk(
  'tour/saveQuotationB2B',
  async (quotationData: any, { rejectWithValue }) => {
    try {
      const response = await api.post(
        'customer-api/leads/save-quotation',
        quotationData
      );
      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data.msg || 'Failed to save quotation');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const getMyLeads = createAsyncThunk(
  'tour/getMyLeads',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/get-my-leads');
      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data.data || [];
      }
      return [];
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'Failed to fetch trips'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchMyLeads = createAsyncThunk(
  'tour/fetchMyLeads',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/get-my-leads');
      if (response.data && (response.data.success || response.data.statusCode === 200)) {
        return response.data.data || [];
      } else {
        return rejectWithValue(response.data?.msg || 'No leads found');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred while fetching leads'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchLeadCounts = createAsyncThunk(
  'tour/fetchLeadCounts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/get-count-lead');
      if (response.data && response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data?.message || 'Failed to fetch lead counts');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message || error.response.data.msg || 'An error occurred while fetching lead counts'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchB2BPotentials = createAsyncThunk(
  'potential/fetchB2BPotentials',
  async (leadId: number | string, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/leads/get-potentials-by-lead/${leadId}`);
      if (response?.data?.statusCode === 200 || response?.data?.success) {
        return response.data.data || [];
      } else {
        return rejectWithValue(response.data?.message || 'No potentials found');
      }
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.message || error.response.data.msg || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updatePotentialStatus = createAsyncThunk(
  'potential/updatePotentialStatus',
  async (
    payload: {
      pId: number | string;
      status: number;
      comment: string;
      updatedBy: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('customer-api/leads/update-status-potential', payload);
      if (response?.data?.statusCode === 200 || response?.data?.success || response?.data?.status === true) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || response.data?.message || 'Failed to update status');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const updatePaxDetails = createAsyncThunk(
  'tour/updatePaxDetails',
  async (
    { leadId, payload }: { leadId: number | string; payload: any },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.patch(`customer-api/leads/update-pax/${leadId}`, payload);
      if (response.data && response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data?.msg || 'Failed to update pax details');
      }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'An error occurred'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchGalleryDocuments = createAsyncThunk(
  'tour/fetchGalleryDocuments',
  async (
    { folder, searchString }: { folder: string; searchString?: string },
    { rejectWithValue }
  ) => {
    try {
      const cleanFolder = (folder || 'crm-lead').replace(/^\/+|\/+$/g, '') || 'crm-lead';
      const response = await api.post(
        `customer-api/paxdoc/view-gallery?folder=${encodeURIComponent(cleanFolder)}`,
        { string: searchString || '' }
      );
      return response.data?.files || [];
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'Failed to fetch gallery'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const uploadPaxDocuments = createAsyncThunk(
  'tour/uploadPaxDocuments',
  async (
    {
      folder,
      fName,
      lName,
      dob,
      type,
      formData,
    }: {
      folder: string;
      fName: string;
      lName: string;
      dob: string;
      type: string;
      formData: FormData;
    },
    { rejectWithValue }
  ) => {
    try {
      const cleanFolder = (folder || 'crm-lead').replace(/^\/+|\/+$/g, '') || 'crm-lead';
      const url = `customer-api/paxdoc/upload-multi-document/${encodeURIComponent(
        cleanFolder
      )}?fName=${encodeURIComponent(fName || '')}&lName=${encodeURIComponent(
        lName || ''
      )}&dob=${encodeURIComponent(dob || '')}&type=${encodeURIComponent(type || '')}`;

      const response = await api.post(url, formData);
      return response.data; // { success: true, filenames: [...] }
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'Failed to upload document'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const deletePaxDocument = createAsyncThunk(
  'tour/deletePaxDocument',
  async (
    { folder, files }: { folder: string; files: string[] },
    { rejectWithValue }
  ) => {
    try {
      const cleanFolder = (folder || 'crm-lead').replace(/^\/+|\/+$/g, '') || 'crm-lead';
      const response = await api.post(
        `customer-api/paxdoc/delete-document?folder=${encodeURIComponent(cleanFolder)}`,
        { files }
      );
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.data) {
        return rejectWithValue(
          error.response.data.msg || error.response.data.message || 'Failed to delete document'
        );
      }
      return rejectWithValue(error.message);
    }
  }
);

export const fetchPaymentTypes = createAsyncThunk(
  'tour/fetchPaymentTypes',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/get-payment-types');
      if (response.data?.status || response.data?.success) {
        return response.data.data || [];
      }
      return rejectWithValue(response.data?.message || 'Failed to fetch payment types');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchPaymentNegotiationList = createAsyncThunk(
  'tour/fetchPaymentNegotiationList',
  async (potentialId: number | string, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/leads/list-payment-negotiation/${potentialId}`);
      if (response.data?.status || response.data?.success) {
        return response.data.data || [];
      }
      return rejectWithValue(response.data?.message || 'Failed to fetch negotiation list');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const savePaymentNegotiation = createAsyncThunk(
  'tour/savePaymentNegotiation',
  async (
    payload: {
      paymentType: number;
      crmLeadId: string;
      potentialId: number | string;
      totalAmount: number;
      totalJson: Array<{ installmentNumber: number; amount: number; tentativeDate: string }>;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('customer-api/leads/save-payment-negotiation', payload);
      if (response.data?.status || response.data?.success) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to save negotiation');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const updateNegotiationStatus = createAsyncThunk(
  'tour/updateNegotiationStatus',
  async (
    arg:
      | { id: number | string; payload: { type: string; status: number; cause?: string } }
      | { id: number | string; type?: string; status: number; cause?: string },
    { rejectWithValue }
  ) => {
    try {
      const id = arg.id;
      const body =
        'payload' in arg && arg.payload
          ? arg.payload
          : {
              type: arg.type || 'user',
              status: arg.status,
              ...(arg.cause !== undefined ? { cause: arg.cause } : {}),
            };
      const response = await api.post(`customer-api/leads/update-negotiation-status/${id}`, body);
      if (response.data?.status || response.data?.success) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to update negotiation status');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const deletePaymentNegotiation = createAsyncThunk(
  'tour/deletePaymentNegotiation',
  async (id: number | string, { rejectWithValue }) => {
    try {
      const response = await api.delete(`customer-api/leads/delete-payment-negotiation/${id}`);
      if (response.data?.status || response.data?.success) {
        return { id, data: response.data };
      }
      return rejectWithValue(response.data?.message || 'Failed to delete negotiation');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchNegotiationChat = createAsyncThunk(
  'tour/fetchNegotiationChat',
  async (negotiationId: number | string, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/leads/get-negotiation-chat/${negotiationId}`);
      if (response.data?.status || response.data?.success) {
        return response.data.data || [];
      }
      return rejectWithValue(response.data?.message || 'Failed to load chat');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const sendNegotiationChat = createAsyncThunk(
  'tour/sendNegotiationChat',
  async (
    payload: {
      crmLeadPaymentNegotiationsId: number | string;
      chatJson: { chat?: string; comment?: string; sender?: string; senderName?: string; message?: string };
      status?: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('customer-api/leads/send-negotiation-chat', payload);
      if (response.data?.status || response.data?.success) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to send message');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchPaymentCaptures = createAsyncThunk(
  'tour/fetchPaymentCaptures',
  async (negotiationId: number | string, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/leads/list-payment-capture/${negotiationId}`);
      if (response.data?.success || response.data?.status) {
        return response.data.data || [];
      }
      return rejectWithValue(response.data?.message || 'Failed to fetch captures');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const createPaymentQr = createAsyncThunk(
  'tour/createPaymentQr',
  async (
    payload: { nogatiationId: number | string; instalment_id: number | string },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('customer-api/leads/create-payment-qr', payload);
      if (response.data?.success || response.data?.status) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to create Razorpay QR code');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const checkPaymentQrStatus = createAsyncThunk(
  'tour/checkPaymentQrStatus',
  async (qrId: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`customer-api/leads/check-payment-qr/${qrId}`);
      if (response.data?.success || response.data?.status) {
        return response.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to check QR payment status');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const closePaymentQr = createAsyncThunk(
  'tour/closePaymentQr',
  async (qrId: string, { rejectWithValue }) => {
    try {
      const response = await api.post(`customer-api/leads/close-payment-qr/${qrId}`);
      if (response.data?.success || response.data?.status) {
        return response.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to close QR code');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchB2BWalletPaymentSources = createAsyncThunk(
  'tour/fetchB2BWalletPaymentSources',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('customer-api/leads/wallet-payment-sources');
      if (response.data?.success || response.data?.status) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to fetch wallet payment sources');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const payInstallmentFromWallet = createAsyncThunk(
  'tour/payInstallmentFromWallet',
  async (
    payload: {
      nogatiationId: number | string;
      instalment_id: number | string;
      wallet_credit_id: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('customer-api/leads/pay-from-wallet', payload);
      if (response.data?.success || response.data?.status) {
        return response.data.data;
      }
      return rejectWithValue(response.data?.message || 'Failed to pay from wallet');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

interface TourState {
  transportDetails: any | null;
  isTransportDetailsLoading: boolean;
  transportDetailsError: string | null;
  reviewsData: any | null;
  isReviewsLoading: boolean;
  ratingSummary: any | null;
  isRatingSummaryLoading: boolean;
  eligibilityData: any | null;
  isSubmittingReview: boolean;
  allCity: Array<{ id: number; cityName: string }>;
  isCitiesLoading: boolean;
  searchedPackages: any[];
  isSearching: boolean;
  searchError: string | null;
  hotelsList: any[];
  isHotelsLoading: boolean;
  hotelsError: string | null;
  homeStaysList: any[];
  isHomeStaysLoading: boolean;
  homeStaysError: string | null;
  transportsList: any[];
  isTransportsLoading: boolean;
  transportsError: string | null;
  busesList: any[];
  isBusesLoading: boolean;
  busesError: string | null;
  activitiesList: any[];
  isActivitiesLoading: boolean;
  activitiesError: string | null;
  activityDetails: any | null;
  isActivityDetailsLoading: boolean;
  activityDetailsError: string | null;
  itineraryData: any | null;
  isPackageDetailsLoading: boolean;
  packageDetailsError: string | null;
  hotelDetailsData: any | null;
  isHotelDetailsLoading: boolean;
  hotelDetailsError: string | null;
  searchedTransportsList: { data?: any[]; [key: string]: any } | null;
  isRouteTransportsLoading: boolean;
  searchedActivitiesList: { data?: any[]; [key: string]: any } | null;
  isRouteActivitiesLoading: boolean;
  searchedHotelsList: { data?: any[]; [key: string]: any } | null;
  isRouteHotelsLoading: boolean;
  myTrips: any[];
  isTripsLoading: boolean;
  tripsError: string | null;
  myLeads: any[];
  isMyLeadsLoading: boolean;
  myLeadsError: string | null;
  leadCounts: {
    totalLead?: number;
    unassign?: number;
    assign?: number;
    followUp?: number;
    potential?: number;
    confirmation?: number;
    invoice?: number;
    closed?: number;
    [key: string]: any;
  } | null;
  isLeadCountsLoading: boolean;
  b2bPotentials: any[];
  isPotentialsLoading: boolean;
  isUpdatingPotentialStatus: boolean;
  paymentTypes: any[];
  negotiationList: any[];
  isNegotiationListLoading: boolean;
  isSavingNegotiation: boolean;
  isUpdatingNegotiationStatus: boolean;
  searchCriteria: {
    destination: string;
    dateIn: string;
    dateOut: string;
    guests: number;
    rooms: number;
  };
}

const initialState: TourState = {
  transportDetails: null,
  isTransportDetailsLoading: false,
  transportDetailsError: null,
  reviewsData: null,
  isReviewsLoading: false,
  ratingSummary: null,
  isRatingSummaryLoading: false,
  eligibilityData: null,
  isSubmittingReview: false,
  allCity: [],
  isCitiesLoading: false,
  searchedPackages: [],
  isSearching: false,
  searchError: null,
  hotelsList: [],
  isHotelsLoading: false,
  hotelsError: null,
  homeStaysList: [],
  isHomeStaysLoading: false,
  homeStaysError: null,
  transportsList: [],
  isTransportsLoading: false,
  transportsError: null,
  busesList: [],
  isBusesLoading: false,
  busesError: null,
  activitiesList: [],
  isActivitiesLoading: false,
  activitiesError: null,
  activityDetails: null,
  isActivityDetailsLoading: false,
  activityDetailsError: null,
  itineraryData: null,
  isPackageDetailsLoading: false,
  packageDetailsError: null,
  hotelDetailsData: null,
  isHotelDetailsLoading: false,
  hotelDetailsError: null,
  searchedTransportsList: null,
  isRouteTransportsLoading: false,
  searchedActivitiesList: null,
  isRouteActivitiesLoading: false,
  searchedHotelsList: null,
  isRouteHotelsLoading: false,
  myTrips: [],
  isTripsLoading: false,
  tripsError: null,
  myLeads: [],
  isMyLeadsLoading: false,
  myLeadsError: null,
  leadCounts: null,
  isLeadCountsLoading: false,
  b2bPotentials: [],
  isPotentialsLoading: false,
  isUpdatingPotentialStatus: false,
  paymentTypes: [],
  negotiationList: [],
  isNegotiationListLoading: false,
  isSavingNegotiation: false,
  isUpdatingNegotiationStatus: false,
  searchCriteria: {
    destination: '',
    dateIn: '',
    dateOut: '',
    guests: 2,
    rooms: 1,
  },
};

const tourSlice = createSlice({
  name: 'tour',
  initialState,
  reducers: {
    clearTransportDetails: (state) => {
      state.transportDetails = null;
      state.transportDetailsError = null;
    },
    updateSearchCriteria: (state, action) => {
      state.searchCriteria = { ...state.searchCriteria, ...action.payload };
    },
    clearSearchedPackages: (state) => {
      state.searchedPackages = [];
      state.searchError = null;
    },
    clearHotelsList: (state) => {
      state.hotelsList = [];
      state.hotelsError = null;
    },
    clearHomeStaysList: (state) => {
      state.homeStaysList = [];
      state.homeStaysError = null;
    },
    clearTransportsList: (state) => {
      state.transportsList = [];
      state.transportsError = null;
    },
    clearBusesList: (state) => {
      state.busesList = [];
      state.busesError = null;
    },
    clearActivitiesList: (state) => {
      state.activitiesList = [];
      state.activitiesError = null;
    },
    clearPackageDetails: (state) => {
      state.itineraryData = null;
      state.packageDetailsError = null;
    },
    clearHotelDetails: (state) => {
      state.hotelDetailsData = null;
      state.hotelDetailsError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchAllCities
      .addCase(fetchAllCities.pending, (state) => {
        state.isCitiesLoading = true;
      })
      .addCase(fetchAllCities.fulfilled, (state, action) => {
        state.isCitiesLoading = false;
        state.allCity = action.payload || [];
      })
      .addCase(fetchAllCities.rejected, (state) => {
        state.isCitiesLoading = false;
      })
      // searchPackageByCityName
      .addCase(searchPackageByCityName.pending, (state) => {
        state.isSearching = true;
        state.searchError = null;
      })
      .addCase(searchPackageByCityName.fulfilled, (state, action) => {
        state.isSearching = false;
        state.searchedPackages = action.payload || [];
        state.searchError = null;
      })
      .addCase(searchPackageByCityName.rejected, (state, action) => {
        state.isSearching = false;
        state.searchedPackages = [];
        state.searchError = (action.payload as string) || 'No packages found';
      })
      // fetchHotels
      .addCase(fetchHotels.pending, (state) => {
        state.isHotelsLoading = true;
        state.hotelsError = null;
      })
      .addCase(fetchHotels.fulfilled, (state, action) => {
        state.isHotelsLoading = false;
        state.hotelsList = action.payload || [];
        state.hotelsError = null;
      })
      .addCase(fetchHotels.rejected, (state, action) => {
        state.isHotelsLoading = false;
        state.hotelsList = [];
        state.hotelsError = (action.payload as string) || 'No hotels found';
      })
      // fetchHomeStays
      .addCase(fetchHomeStays.pending, (state) => {
        state.isHomeStaysLoading = true;
        state.homeStaysError = null;
      })
      .addCase(fetchHomeStays.fulfilled, (state, action) => {
        state.isHomeStaysLoading = false;
        state.homeStaysList = action.payload || [];
        state.homeStaysError = null;
      })
      .addCase(fetchHomeStays.rejected, (state, action) => {
        state.isHomeStaysLoading = false;
        state.homeStaysList = [];
        state.homeStaysError = (action.payload as string) || 'No Home Stays found';
      })
      // fetchTransports
      .addCase(fetchTransports.pending, (state) => {
        state.isTransportsLoading = true;
        state.transportsError = null;
      })
      .addCase(fetchTransports.fulfilled, (state, action) => {
        state.isTransportsLoading = false;
        state.transportsList = action.payload || [];
        state.transportsError = null;
      })
      .addCase(fetchTransports.rejected, (state, action) => {
        state.isTransportsLoading = false;
        state.transportsList = [];
        state.transportsError = (action.payload as string) || 'No transports found';
      })
      // fetchBuses
      .addCase(fetchBuses.pending, (state) => {
        state.isBusesLoading = true;
        state.busesError = null;
      })
      .addCase(fetchBuses.fulfilled, (state, action) => {
        state.isBusesLoading = false;
        state.busesList = action.payload || [];
        state.busesError = null;
      })
      .addCase(fetchBuses.rejected, (state, action) => {
        state.isBusesLoading = false;
        state.busesList = [];
        state.busesError = (action.payload as string) || 'No buses found';
      })
      // fetchActivities
      .addCase(fetchActivities.pending, (state) => {
        state.isActivitiesLoading = true;
        state.activitiesError = null;
      })
      .addCase(fetchActivities.fulfilled, (state, action) => {
        state.isActivitiesLoading = false;
        state.activitiesList = action.payload || [];
        state.activitiesError = null;
      })
      .addCase(fetchActivities.rejected, (state, action) => {
        state.isActivitiesLoading = false;
        state.activitiesList = [];
        state.activitiesError = (action.payload as string) || 'No activities found';
      })
      // fetchPackageDetails
      .addCase(fetchPackageDetails.pending, (state) => {
        state.isPackageDetailsLoading = true;
        state.packageDetailsError = null;
      })
      .addCase(fetchPackageDetails.fulfilled, (state, action) => {
        state.isPackageDetailsLoading = false;
        state.itineraryData = action.payload?.data ?? action.payload ?? null;
        state.packageDetailsError = null;
      })
      .addCase(fetchPackageDetails.rejected, (state, action) => {
        state.isPackageDetailsLoading = false;
        state.itineraryData = null;
        state.packageDetailsError =
          (action.payload as string) || 'Package details not found';
      })
      // searchTransports (itinerary route search)
      .addCase(searchTransports.pending, (state) => {
        state.isRouteTransportsLoading = true;
      })
      .addCase(searchTransports.fulfilled, (state, action) => {
        state.isRouteTransportsLoading = false;
        state.searchedTransportsList = action.payload || { data: [] };
      })
      .addCase(searchTransports.rejected, (state) => {
        state.isRouteTransportsLoading = false;
        state.searchedTransportsList = { data: [] };
      })
      // searchActivities (itinerary route search)
      .addCase(searchActivities.pending, (state) => {
        state.isRouteActivitiesLoading = true;
      })
      .addCase(searchActivities.fulfilled, (state, action) => {
        state.isRouteActivitiesLoading = false;
        state.searchedActivitiesList = action.payload || { data: [] };
      })
      .addCase(searchActivities.rejected, (state) => {
        state.isRouteActivitiesLoading = false;
        state.searchedActivitiesList = { data: [] };
      })
      // searchHotels (itinerary route search)
      .addCase(searchHotels.pending, (state) => {
        state.isRouteHotelsLoading = true;
      })
      .addCase(searchHotels.fulfilled, (state, action) => {
        state.isRouteHotelsLoading = false;
        state.searchedHotelsList = action.payload || { data: [] };
      })
      .addCase(searchHotels.rejected, (state) => {
        state.isRouteHotelsLoading = false;
        state.searchedHotelsList = { data: [] };
      })
      // fetchHotelDetailsWithRooms
      .addCase(fetchHotelDetailsWithRooms.pending, (state) => {
        state.isHotelDetailsLoading = true;
        state.hotelDetailsError = null;
      })
      .addCase(fetchHotelDetailsWithRooms.fulfilled, (state, action) => {
        state.isHotelDetailsLoading = false;
        state.hotelDetailsData = action.payload || null;
        state.hotelDetailsError = null;
      })
      .addCase(fetchHotelDetailsWithRooms.rejected, (state, action) => {
        state.isHotelDetailsLoading = false;
        state.hotelDetailsData = null;
        state.hotelDetailsError =
          (action.payload as string) || 'Failed to fetch hotel details';
      })
      // getMyLeads
      .addCase(getMyLeads.pending, (state) => {
        state.isTripsLoading = true;
        state.tripsError = null;
      })
      .addCase(getMyLeads.fulfilled, (state, action) => {
        state.isTripsLoading = false;
        state.myTrips = action.payload || [];
        state.myLeads = action.payload || [];
        state.tripsError = null;
      })
      .addCase(getMyLeads.rejected, (state, action) => {
        state.isTripsLoading = false;
        state.tripsError =
          (action.payload as string) || 'Failed to fetch trips';
      })
      // fetchMyLeads
      .addCase(fetchMyLeads.pending, (state) => {
        state.isMyLeadsLoading = true;
        state.myLeadsError = null;
      })
      .addCase(fetchMyLeads.fulfilled, (state, action) => {
        state.isMyLeadsLoading = false;
        state.myLeads = action.payload || [];
        state.myTrips = action.payload || [];
        state.myLeadsError = null;
      })
      .addCase(fetchMyLeads.rejected, (state, action) => {
        state.isMyLeadsLoading = false;
        state.myLeadsError =
          (action.payload as string) || 'Failed to fetch leads';
      })
      // fetchLeadCounts
      .addCase(fetchLeadCounts.pending, (state) => {
        state.isLeadCountsLoading = true;
      })
      .addCase(fetchLeadCounts.fulfilled, (state, action) => {
        state.isLeadCountsLoading = false;
        state.leadCounts = action.payload || null;
      })
      .addCase(fetchLeadCounts.rejected, (state) => {
        state.isLeadCountsLoading = false;
      })
      // fetchB2BPotentials
      .addCase(fetchB2BPotentials.pending, (state) => {
        state.isPotentialsLoading = true;
        state.b2bPotentials = [];
      })
      .addCase(fetchB2BPotentials.fulfilled, (state, action) => {
        state.isPotentialsLoading = false;
        state.b2bPotentials = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchB2BPotentials.rejected, (state) => {
        state.isPotentialsLoading = false;
        state.b2bPotentials = [];
      })
      // updatePotentialStatus
      .addCase(updatePotentialStatus.pending, (state) => {
        state.isUpdatingPotentialStatus = true;
      })
      .addCase(updatePotentialStatus.fulfilled, (state) => {
        state.isUpdatingPotentialStatus = false;
      })
      .addCase(updatePotentialStatus.rejected, (state) => {
        state.isUpdatingPotentialStatus = false;
      })
      // fetchPaymentTypes
      .addCase(fetchPaymentTypes.fulfilled, (state, action) => {
        state.paymentTypes = Array.isArray(action.payload) ? action.payload : [];
      })
      // fetchPaymentNegotiationList
      .addCase(fetchPaymentNegotiationList.pending, (state) => {
        state.isNegotiationListLoading = true;
      })
      .addCase(fetchPaymentNegotiationList.fulfilled, (state, action) => {
        state.isNegotiationListLoading = false;
        state.negotiationList = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPaymentNegotiationList.rejected, (state) => {
        state.isNegotiationListLoading = false;
        state.negotiationList = [];
      })
      // savePaymentNegotiation
      .addCase(savePaymentNegotiation.pending, (state) => {
        state.isSavingNegotiation = true;
      })
      .addCase(savePaymentNegotiation.fulfilled, (state) => {
        state.isSavingNegotiation = false;
      })
      .addCase(savePaymentNegotiation.rejected, (state) => {
        state.isSavingNegotiation = false;
      })
      // updateNegotiationStatus
      .addCase(updateNegotiationStatus.pending, (state) => {
        state.isUpdatingNegotiationStatus = true;
      })
      .addCase(updateNegotiationStatus.fulfilled, (state) => {
        state.isUpdatingNegotiationStatus = false;
      })
      .addCase(updateNegotiationStatus.rejected, (state) => {
        state.isUpdatingNegotiationStatus = false;
      })
      // fetchTransportDetailsById
      .addCase(fetchTransportDetailsById.pending, (state) => {
        state.isTransportDetailsLoading = true;
        state.transportDetailsError = null;
      })
      .addCase(fetchTransportDetailsById.fulfilled, (state, action) => {
        state.isTransportDetailsLoading = false;
        state.transportDetails = action.payload;
      })
      .addCase(fetchTransportDetailsById.rejected, (state, action) => {
        state.isTransportDetailsLoading = false;
        state.transportDetailsError =
          (action.payload as string) || 'Failed to fetch transport details';
      })
      // fetchActivityDetailsById
      .addCase(fetchActivityDetailsById.pending, (state) => {
        state.isActivityDetailsLoading = true;
        state.activityDetailsError = null;
      })
      .addCase(fetchActivityDetailsById.fulfilled, (state, action) => {
        state.isActivityDetailsLoading = false;
        state.activityDetails = action.payload;
        state.activityDetailsError = null;
      })
      .addCase(fetchActivityDetailsById.rejected, (state, action) => {
        state.isActivityDetailsLoading = false;
        state.activityDetails = null;
        state.activityDetailsError =
          (action.payload as string) || 'Failed to fetch activity details';
      })
      // Reviews
      .addCase(fetchReviewsByProperty.pending, (state) => {
        state.isReviewsLoading = true;
      })
      .addCase(fetchReviewsByProperty.fulfilled, (state, action) => {
        state.isReviewsLoading = false;
        state.reviewsData = action.payload?.data || action.payload;
      })
      .addCase(fetchReviewsByProperty.rejected, (state) => {
        state.isReviewsLoading = false;
      })
      .addCase(fetchPropertyRatingSummary.fulfilled, (state, action) => {
        state.ratingSummary = action.payload?.data || action.payload;
      })
      .addCase(checkReviewEligibility.fulfilled, (state, action) => {
        state.eligibilityData = action.payload?.data || action.payload;
      })
      .addCase(submitReview.pending, (state) => {
        state.isSubmittingReview = true;
      })
      .addCase(submitReview.fulfilled, (state) => {
        state.isSubmittingReview = false;
      })
      .addCase(submitReview.rejected, (state) => {
        state.isSubmittingReview = false;
      });
  },
});

export const {
  updateSearchCriteria,
  clearSearchedPackages,
  clearHotelsList,
  clearHomeStaysList,
  clearTransportsList,
  clearBusesList,
  clearActivitiesList,
  clearPackageDetails,
  clearHotelDetails,
  clearTransportDetails,
} = tourSlice.actions;
export default tourSlice.reducer;
