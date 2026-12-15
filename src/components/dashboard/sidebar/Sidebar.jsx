import { FaSignOutAlt, FaGlobeAmericas, FaTimes } from 'react-icons/fa';
import { getPages } from '../pages';
import { iniciais } from '@utils/status';
import './Sidebar.css';

const Sidebar = ({
  user,
  perfil,
  isAdmin,
  currentPage,
  onNavigate,
  isSidebarOpen,
  setIsSidebarOpen,
  handleLogout,
}) => {
  const menuItems = getPages(isAdmin);
  const nome = perfil?.nome || user?.email || 'Usuário';

  const fecharNoMobile = () => {
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const handleItemClick = (id) => {
    onNavigate(id);
    fecharNoMobile();
  };

  return (
    <aside className={`sidebar${isSidebarOpen ? ' open' : ' collapsed'}`} aria-label="Menu do painel">
      <div className="sidebar-header">
        <a className="sidebar-brand" href="/">
          <img src="/logoPa.png" alt="" className="sidebar-logo" />
          <span className="sidebar-brand-text">
            <strong>Paraíso Nativo</strong>
            <small>{isAdmin ? 'Painel administrativo' : 'Área do hóspede'}</small>
          </span>
        </a>
        <button
          type="button"
          className="btn btn-icon sidebar-close"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Fechar menu"
        >
          <FaTimes />
        </button>
      </div>

      <nav className="sidebar-nav">
        <p className="sidebar-section-label">Menu</p>
        {menuItems.map(({ id, label, ...item }) => {
          const Icon = item.icon;
          return (
          <button
            key={id}
            type="button"
            className={`sidebar-item${currentPage === id ? ' active' : ''}`}
            aria-current={currentPage === id ? 'page' : undefined}
            onClick={() => handleItemClick(id)}
          >
            <Icon className="sidebar-icon" aria-hidden="true" />
            <span>{label}</span>
          </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <a className="sidebar-item" href="/">
          <FaGlobeAmericas className="sidebar-icon" aria-hidden="true" />
          <span>Ver site</span>
        </a>

        <div className="sidebar-user">
          <span className={`avatar${isAdmin ? '' : ' is-accent'}`} aria-hidden="true">{iniciais(nome)}</span>
          <div className="sidebar-user-info">
            <p className="sidebar-user-name" title={nome}>{nome}</p>
            <p className="sidebar-user-email" title={user?.email}>{user?.email}</p>
          </div>
          <button
            type="button"
            className="btn btn-icon is-danger"
            onClick={handleLogout}
            title="Sair"
            aria-label="Sair da conta"
          >
            <FaSignOutAlt />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
