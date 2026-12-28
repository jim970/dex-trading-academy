import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, GuestRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import Dashboard from './pages/Dashboard';
import Markets from './pages/Markets';
import Trade from './pages/Trade';
import Portfolio from './pages/Portfolio';
import Academy from './pages/Academy';
import PropLab from './pages/PropLab';
import Competitions from './pages/Competitions';
import Profile from './pages/Profile';
import TokenDetail from './pages/TokenDetail';

function AppWithAuth() {
  const { user, signOut, isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/signup" element={<GuestRoute><SignUp /></GuestRoute>} />

      {/* Protected app routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout user={user} onLogout={signOut} />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="markets" element={<Markets />} />
        <Route path="trade/:address?" element={<Trade />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="academy" element={<Academy />} />
        <Route path="prop-lab" element={<PropLab />} />
        <Route path="competitions" element={<Competitions />} />
        <Route path="profile" element={<Profile />} />
        <Route path="tokens/:address" element={<TokenDetail />} />
      </Route>

      {/* Redirect root to dashboard or login */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppWithAuth />
    </AuthProvider>
  );
}
