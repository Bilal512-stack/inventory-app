import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProduitsPage from './pages/ProduitsPage';
import CategoriesPage from './pages/CategoriesPage';
import MouvementsPage from './pages/MouvementsPage';
import CommandesPage from './pages/CommandesPage';
import UtilisateursPage from './pages/UtilisateursPage';
import FournisseursPage from './pages/FournisseursPage';
import Layout from './components/Layout';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {currentPage === 'dashboard' && <DashboardPage />}
      {currentPage === 'produits' && <ProduitsPage />}
      {currentPage === 'categories' && <CategoriesPage />}
      {currentPage === 'mouvements' && <MouvementsPage />}
      {currentPage === 'commandes' && <CommandesPage />}
      {currentPage === 'utilisateurs' && <UtilisateursPage />}
      {currentPage === 'fournisseurs' && <FournisseursPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
