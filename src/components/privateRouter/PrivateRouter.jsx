import { Navigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import './PrivateRouter.css';

export const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="private-route-loading" role="status" aria-live="polite">
        <img src="/logoPa.png" alt="" className="private-route-logo" />
        <span className="private-route-bar" aria-hidden="true" />
        <p>Carregando seu painel…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return children;
};
