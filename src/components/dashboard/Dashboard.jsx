import { useState } from 'react';
import { supabase } from '@lib/supabase';
import './dashboard.css';
import Sidebar from './sidebar/Sidebar';
import Header from './header/Header';
import DashboardContent from './DashboardContent';
import GerenciarReservas from './reserva/GerenciarReservas';
import GerenciarAcomodacoes from './acomodacao/GerenciarAcomodacoes';
import CadastroAcomodacao from './acomodacao/CadastroAcomodacao';
import GerenciarGaleria from './galeria/GerenciarGaleria';
import GerenciarClientes from './cadastroPerfil/GerenciarClientes';
import Calendario from './calendario/Calendario';
import Reserva from '../home/reserva/Reserva';
import { useAuth } from '@hooks/useAuth';
import { useResponsiveSidebar } from '@hooks/useResponsiveSidebar';
import { PrivateRoute } from '@components/privateRouter/PrivateRouter';
import { getPages, resolvePage } from './pages';

const lerPaginaDaUrl = () => new URLSearchParams(window.location.search).get('page');

/** Mantém ?page= na URL para que recarregar a página preserve a tela atual. */
const gravarPaginaNaUrl = (page) => {
  const params = new URLSearchParams(window.location.search);
  params.set('page', page);
  if (page !== 'reservar') params.delete('acomodacao');
  window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
};

const Dashboard = () => {
  const { session, perfil, loading } = useAuth();
  const [paginaPedida, setPaginaPedida] = useState(lerPaginaDaUrl);
  const [subAcom, setSubAcom] = useState('lista');
  const [isSidebarOpen, setIsSidebarOpen] = useResponsiveSidebar();

  if (loading) return <PrivateRoute />;

  const isAdmin = String(perfil?.role || '').toLowerCase() === 'admin';
  const userId = session?.user?.id;
  const currentPage = resolvePage(paginaPedida, isAdmin);
  const pageInfo = getPages(isAdmin).find((p) => p.id === currentPage);

  const navegar = (page) => {
    setPaginaPedida(page);
    setSubAcom('lista');
    gravarPaginaNaUrl(page);
    window.scrollTo({ top: 0 });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'reservas':
        return <GerenciarReservas modoCliente={!isAdmin} userId={userId} onNavigate={navegar} />;
      case 'reservar':
        return <Reserva />;
      case 'acomodacoes':
        return subAcom === 'cadastro'
          ? <CadastroAcomodacao onSalvo={() => setSubAcom('lista')} onCancelar={() => setSubAcom('lista')} />
          : <GerenciarAcomodacoes onNovaCadastro={() => setSubAcom('cadastro')} />;
      case 'galeria':
        return <GerenciarGaleria />;
      case 'clientes':
        return <GerenciarClientes />;
      case 'calendario':
        return <Calendario />;
      default:
        return <DashboardContent onNavigate={navegar} modoCliente={!isAdmin} userId={userId} perfil={perfil} />;
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;

  return (
    <div className="dashboard-app">
      {isSidebarOpen && isMobile && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} aria-hidden="true" />
      )}

      <Sidebar
        user={session?.user}
        perfil={perfil}
        isAdmin={isAdmin}
        currentPage={currentPage}
        onNavigate={navegar}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        handleLogout={handleLogout}
      />

      <div className={`dashboard-main${isSidebarOpen ? '' : ' expanded'}`}>
        <Header
          title={pageInfo?.title || 'Painel'}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          perfil={perfil}
          user={session?.user}
        />

        <main className="main-content" id="conteudo">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
