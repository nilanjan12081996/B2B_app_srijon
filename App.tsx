import React from 'react';
import "./global.css";
import RootLayout from './src/app/_layout';
import { Provider } from 'react-redux';
import { store } from './src/store';

export default function App() {
  return (
    <Provider store={store}>
      <RootLayout />
    </Provider>
  );
}