import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import Layout from './components/Layout';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Profile from './pages/Profile';
import Upload from './pages/Upload';
import Auth from './pages/Auth';
import ContentDetail from './pages/ContentDetail';
import Search from './pages/Search';
import CreatorStudio from './pages/CreatorStudio';
import Collaborations from './pages/Collaborations';
import Settings from './pages/Settings';
import SettingsPage from './pages/SettingsPage';
import BrandDashboard from './pages/BrandDashboard';
import MonitoringDashboard from './pages/MonitoringDashboard';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Router>
          <div className="min-h-screen bg-black text-white">
            <Navbar />
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/" element={<Layout><Home /></Layout>} />
              <Route path="/upload" element={<Layout><Upload /></Layout>} />
              <Route path="/profile/:username?" element={<Layout><Profile /></Layout>} />
              <Route path="/profile/:username/content/:contentId" element={<Layout><ContentDetail /></Layout>} />
              <Route path="/search" element={<Layout><Search /></Layout>} />
              <Route path="/content/:contentId" element={<Layout><ContentDetail /></Layout>} />
              <Route path="/creator-studio" element={<Layout><CreatorStudio /></Layout>} />
              <Route path="/collaborations" element={<Layout><Collaborations /></Layout>} />
              <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
              <Route path="/ads" element={<Layout><BrandDashboard /></Layout>} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </div>
        </Router>
      </DataProvider>
    </AuthProvider>
  );
}

export default App;