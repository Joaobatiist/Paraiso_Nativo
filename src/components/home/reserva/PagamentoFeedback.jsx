import { useLocation, useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaWhatsapp } from 'react-icons/fa';
import './PagamentoFeedback.css';

const CONFIGS = {
  sucesso: {
    icon: FaCheckCircle,
    tone: 'success',
    titulo: 'Pagamento aprovado!',
    mensagem: 'Sua reserva está confirmada. Em instantes você receberá um e-mail com todos os detalhes do check-in.',
  },
  falha: {
    icon: FaTimesCircle,
    tone: 'danger',
    titulo: 'Pagamento não aprovado',
    mensagem: 'Não conseguimos concluir o pagamento. Você pode tentar novamente em "Minhas reservas" ou falar com a gente.',
  },
  pendente: {
    icon: FaHourglassHalf,
    tone: 'warning',
    titulo: 'Pagamento em análise',
    mensagem: 'Seu pagamento está sendo processado. Avisaremos por e-mail assim que for confirmado.',
  },
};

const PagamentoFeedback = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const tipo = location.pathname.split('/').pop();
  const config = CONFIGS[tipo] || CONFIGS.pendente;
  const Icon = config.icon;

  return (
    <main className="pgto-page">
      <div className="card pgto-card">
        <span className={`pgto-icon tone-${config.tone}`} aria-hidden="true"><Icon /></span>
        <h1>{config.titulo}</h1>
        <p>{config.mensagem}</p>
        <div className="pgto-actions">
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => navigate('/dashboard?page=reservas')}>
            Ver minhas reservas
          </button>
          {tipo === 'falha' ? (
            <a className="btn btn-secondary btn-lg btn-block" href="https://wa.me/5575998250840" target="_blank" rel="noopener noreferrer">
              <FaWhatsapp /> Falar com a pousada
            </a>
          ) : (
            <a className="btn btn-ghost btn-block" href="/">Voltar ao site</a>
          )}
        </div>
      </div>
    </main>
  );
};

export default PagamentoFeedback;
