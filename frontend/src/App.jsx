import React, { useState, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

// Context Providers
import { AuthProvider, AuthContext } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Components & Modals
import Sidebar from './components/common/Sidebar';
import RightSidebar from './components/common/RightSidebar';
import Modal from './components/common/Modal';
import TweetComposer from './components/tweets/TweetComposer';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Notifications from './pages/Notifications';
import Bookmarks from './pages/Bookmarks';
import Profile from './pages/Profile';
import Messages from './pages/Messages';
import TweetDetail from './pages/TweetDetail';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';

const queryClient = new QueryClient();

// Route Protection wrapper
const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 font-bold tracking-widest animate-pulse select-none uppercase">
        Verifying Session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

// Core 3-Column Layout Shell
const Layout = () => {
  const [showComposeModal, setShowComposeModal] = useState(false);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex justify-center w-full">
      <div className="flex w-full max-w-7xl">
        {/* Navigation Sidebar (Left) */}
        <Sidebar onOpenCompose={() => setShowComposeModal(true)} />
        
        {/* Middle Main Content */}
        <main className="flex-1 flex flex-col min-w-0 max-w-2xl md:max-w-3xl">
          <Outlet />
        </main>
        
        {/* Quick widgets (Right) */}
        <RightSidebar />
      </div>

      {/* Floating compose modal trigger overlay */}
      <Modal isOpen={showComposeModal} onClose={() => setShowComposeModal(false)} title="Compose Post">
        <TweetComposer placeholder="What's happening?!" onFinish={() => setShowComposeModal(false)} />
      </Modal>
    </div>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected Workspace Layout */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/home" element={<Home />} />
                  <Route path="/explore" element={<Explore />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/bookmarks" element={<Bookmarks />} />
                  <Route path="/messages" element={<Messages />} />
                  <Route path="/profile/:username" element={<Profile />} />
                  <Route path="/tweet/:id" element={<TweetDetail />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                </Route>
              </Route>

              {/* 404 Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            
            {/* Real-time event notifications toast notifier */}
            <Toaster position="top-center" />
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
