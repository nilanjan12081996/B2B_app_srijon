// @ts-nocheck
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, FILE_PATH } from '@env';
import { Platform } from 'react-native';
import { store } from '../store';
import { logout } from '../slice/authSlice';
import { navigate } from './navigationRef';

// Environment sync: updated to live/local backend via .env (Updated: 2026-11-25)
console.log('Current API_URL from @env:', API_URL);
console.log('Current FILE_PATH from @env:', FILE_PATH);

let resolvedApiUrl = API_URL || 'http://10.0.2.2:3001/api/';
if (Platform.OS === 'android' && resolvedApiUrl.includes('localhost')) {
  resolvedApiUrl = resolvedApiUrl.replace('localhost', '10.0.2.2');
}
if (!resolvedApiUrl.endsWith('/')) {
  resolvedApiUrl += '/';
}

let resolvedFilePath = FILE_PATH || (resolvedApiUrl ? resolvedApiUrl.replace(/\/api\/?$/, '/images/') : 'http://10.0.2.2:3001/images/');
if (Platform.OS === 'android' && resolvedFilePath.includes('localhost')) {
  resolvedFilePath = resolvedFilePath.replace('localhost', '10.0.2.2');
}
if (!resolvedFilePath.endsWith('/')) {
  resolvedFilePath += '/';
}

const api = axios.create({
  baseURL: resolvedApiUrl,
  timeout: 60000,
});

api.FILE_PATH = resolvedFilePath;

export { resolvedFilePath as FILE_PATH };

// Request interceptor
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Use FormData if passing FormData (delete Content-Type so boundary is auto-generated), else default to application/json
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    } else {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Remove token, log user out, redirect to Login
      await AsyncStorage.removeItem('token');
      store.dispatch(logout());
      navigate('Login');
    }
    return Promise.reject(error);
  }
);

export const getProfilePicUrl = (filename?: string | null) => {
  if (!filename) return null;
  if (typeof filename === 'string' && (filename.startsWith('http://') || filename.startsWith('https://'))) {
    return filename;
  }
  let baseUrl = API_URL || 'http://10.0.2.2:3001/api/';
  if (Platform.OS === 'android' && baseUrl.includes('localhost')) {
    baseUrl = baseUrl.replace('localhost', '10.0.2.2');
  }
  if (!baseUrl.endsWith('/')) {
    baseUrl += '/';
  }
  return `${baseUrl}uploads/clientDocuments/${filename}`;
};

export default api;
