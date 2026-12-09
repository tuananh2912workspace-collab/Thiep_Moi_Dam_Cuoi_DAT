import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WeddingDataProvider } from './context/WeddingDataContext';
import { AdminPage } from './pages/AdminPage';
import { CustomerIntakePage } from './pages/CustomerIntakePage';
import { InvitationPage } from './pages/InvitationPage';
import { LocationStandalonePage } from './pages/LocationStandalonePage';
import { RsvpDashboardPage } from './pages/RsvpDashboardPage';

export function App() {
  return (
    <WeddingDataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<InvitationPage />} />
          <Route path="/dia-diem" element={<LocationStandalonePage />} />
          <Route path="/nhap-thong-tin" element={<CustomerIntakePage />} />
          <Route path="/thong-ke" element={<RsvpDashboardPage />} />
          <Route path="/rsvp" element={<RsvpDashboardPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/master-data" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </WeddingDataProvider>
  );
}

export default App;
