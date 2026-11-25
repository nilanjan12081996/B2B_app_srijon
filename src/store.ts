import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slice/authSlice';
import locationReducer from './slice/locationSlice';
import infoReducer from './slice/infoSlice';
import tourReducer from './slice/tourSlice';
import paymentReducer from './slice/paymentSlice';
import transactionTopupReducer from './slice/transactionTopupSlice';
import customerDocumentReducer from './slice/customerDocumentSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    location: locationReducer,
    info: infoReducer,
    tour: tourReducer,
    payment: paymentReducer,
    transactionTopup: transactionTopupReducer,
    customerDocument: customerDocumentReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
