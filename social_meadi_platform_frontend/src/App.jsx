import React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import PaymentsPage from './index';

function App() {
  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <PaymentsPage />
    </LocalizationProvider>
  )
}

export default App;
