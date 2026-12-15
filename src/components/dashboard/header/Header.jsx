import { FaBars } from 'react-icons/fa';

const saudacao = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
};

const Header = ({ title, isSidebarOpen, setIsSidebarOpen, perfil, user }) => {
  const primeiroNome = (perfil?.nome || user?.user_metadata?.nome || '').trim().split(/\s+/)[0];

  return (
    <header className="dashboard-header">
      <button
        type="button"
        className="btn btn-icon dashboard-menu-toggle"
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        aria-label={isSidebarOpen ? 'Recolher menu' : 'Abrir menu'}
        aria-expanded={isSidebarOpen}
      >
        <FaBars />
      </button>
      <h1 className="dashboard-header-title">{title}</h1>
      <p className="dashboard-header-greeting">
        {saudacao()}{primeiroNome ? <>, <strong>{primeiroNome}</strong></> : ''}
      </p>
    </header>
  );
};

export default Header;
