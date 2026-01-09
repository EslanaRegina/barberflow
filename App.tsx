
import React, { useState, useEffect } from 'react';
import { storage } from './services/storage';
import { User, UserRole } from './types';
import { NotificationService } from './services/NotificationService';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardBarber from './pages/DashboardBarber';
import ConfigBarber from './pages/ConfigBarber';
import ManageServices from './pages/ManageServices';
import DashboardClient from './pages/DashboardClient';
import FinancialBarber from './pages/FinancialBarber';
import ManageTeam from './pages/ManageTeam';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentHash, setCurrentHash] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => setCurrentHash(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);
    
    // Check if logged in
    const loggedUser = localStorage.getItem('bf_logged_user');
    if (loggedUser) {
      const parsedUser = JSON.parse(loggedUser);
      setUser(parsedUser);
      
      // Request notifications and check reminders
      NotificationService.requestPermission();
      NotificationService.checkReminders(parsedUser);
    }

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('bf_logged_user');
    setUser(null);
    window.location.hash = '#/';
  };

  const renderContent = () => {
    const route = currentHash.split('?')[0];

    // Auth Public Routes
    if (route === '#/login') return <Login onLogin={u => { setUser(u); localStorage.setItem('bf_logged_user', JSON.stringify(u)); NotificationService.checkReminders(u); window.location.hash = (u.role === UserRole.BARBER ? '#/dashboard' : '#/'); }} />;
    if (route === '#/register') return <Register />;

    // Role-based Views
    if (user?.role === UserRole.BARBER) {
      if (route === '#/config') return <ConfigBarber user={user} />;
      if (route === '#/services') return <ManageServices user={user} />;
      if (route === '#/financeiro') return <FinancialBarber user={user} />;
      if (route === '#/team') return <ManageTeam user={user} />;
      return <DashboardBarber user={user} />;
    }

    // Client Authenticated Views
    if (user?.role === UserRole.CLIENT) {
      if (route === '#/history') return <DashboardClient user={user} />;
    }

    // Default view for Guests and Clients is the Booking Flow (Home)
    return <Home user={user} />;
  };

  return (
    <Layout user={user} onLogout={handleLogout}>
      {renderContent()}
    </Layout>
  );
};

export default App;
