import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MoviesPage from './pages/MoviesPage';
import SearchPage from './pages/SearchPage';
import DetailsPage from './pages/DetailsPage';
import PlayerPage from './pages/PlayerPage';
import DashboardPage from './pages/DashboardPage';
import NotFoundPage from './pages/NotFoundPage';

function Protected({ children, organizer = false }: { children: React.ReactNode; organizer?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen grid place-items-center bg-[#08090b]">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (organizer && user.role !== 'ORGANIZER') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#08090b] text-white">
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Protected><HomePage /></Protected>} />
        <Route path="/movies" element={<Protected><MoviesPage /></Protected>} />
        <Route path="/recent" element={<Protected><MoviesPage recent /></Protected>} />
        <Route path="/my-list" element={<Protected><MoviesPage myList /></Protected>} />
        <Route path="/search" element={<Protected><SearchPage /></Protected>} />
        <Route path="/movie/:id" element={<Protected><DetailsPage /></Protected>} />
        <Route path="/watch/:id" element={<Protected><PlayerPage /></Protected>} />
        <Route path="/dashboard/*" element={<Protected organizer><DashboardPage /></Protected>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}
