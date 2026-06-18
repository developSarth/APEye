import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Pages
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AssetsPage from './pages/AssetsPage';
import RisksPage from './pages/RisksPage';
import SimulationsPage from './pages/SimulationsPage';
import SettingsPage from './pages/SettingsPage';
import ZombieScanPage from './pages/ZombieScanPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/assets" element={<AssetsPage />} />
        <Route path="/risks" element={<RisksPage />} />
        <Route path="/zombie-scan" element={<ZombieScanPage />} />
        <Route path="/simulations" element={<SimulationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

