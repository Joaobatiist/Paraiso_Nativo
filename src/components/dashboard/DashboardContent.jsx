import { useEffect, useState } from 'react';
import {
  FaCalendarCheck, FaBed, FaSignInAlt, FaHourglassHalf, FaArrowRight, FaPlus, FaCalendarAlt,
} from 'react-icons/fa';
import { reservaService } from '@services/reservaService';
import { acomodacaoService } from '@services/acomodacaoService';
import { StatusBadge, EmptyState, Alert } from '@components/ui';
import { hospedeDaReserva } from '@utils/hospede';
import { hoje, formatarMoeda, contarNoites, pluralizar } from '@utils/formatters';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const PROXIMAS_LIMITE = 5;

const StatTile = ({ tone, label, value, hint, onClick, loading, ...props }) => {
  const Icon = props.icon;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className="stat-tile" onClick={onClick}>
      <span className="stat-tile-top">
        {label}
        <span className={`stat-tile-icon${tone ? ` tone-${tone}` : ''}`} aria-hidden="true"><Icon /></span>
      </span>
      {loading
        ? <span className="skeleton" style={{ height: 30, width: 56 }} />
        : <span className="stat-tile-value">{value}</span>}
      {hint && <span className="stat-tile-hint">{hint}</span>}
    </Tag>
  );
};

const AgendaItem = ({ r, modoCliente }) => {
  const [, mes, dia] = String(r.data_checkin).split('T')[0].split('-');
  const noites = contarNoites(r.data_checkin, r.data_checkout);
  return (
    <div className="agenda-item">
      <div className="agenda-date" aria-hidden="true">
        <strong>{Number(dia)}</strong>
        <span>{MESES[Number(mes) - 1]}</span>
      </div>
      <div className="agenda-info">
        <span className="cell-primary">
          {modoCliente ? (r.acomodacoes?.nome || 'Acomodação') : (hospedeDaReserva(r).nome || 'Hóspede sem cadastro')}
        </span>
        <span className="cell-secondary">
          {modoCliente ? '' : `${r.acomodacoes?.nome || 'Acomodação'} · `}
          {pluralizar(noites, 'noite', 'noites')} · {formatarMoeda(r.valor_total)}
        </span>
      </div>
      <StatusBadge status={r.status_reserva} />
    </div>
  );
};

const DashboardContent = ({ onNavigate, modoCliente = false, userId = null, perfil }) => {
  const [reservas, setReservas] = useState([]);
  const [acomodacoes, setAcomodacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let cancelado = false;
    Promise.all([
      modoCliente && userId ? reservaService.listarPorUsuario(userId) : reservaService.listarTodas(),
      acomodacaoService.listarTodasComFotos(),
    ])
      .then(([r, a]) => {
        if (cancelado) return;
        setReservas(r || []);
        setAcomodacoes(a || []);
      })
      .catch(() => { if (!cancelado) setErro('Não foi possível carregar os indicadores.'); })
      .finally(() => { if (!cancelado) setLoading(false); });
    return () => { cancelado = true; };
  }, [modoCliente, userId]);

  const dataHoje = hoje();
  const confirmadas = reservas.filter((r) => r.status_reserva === 'confirmada');
  const pendentes = reservas.filter((r) => r.status_reserva === 'pendente');
  const checkinsHoje = confirmadas.filter((r) => String(r.data_checkin).startsWith(dataHoje));
  const disponiveis = acomodacoes.filter((a) => (a.status || 'disponivel') === 'disponivel');

  const proximas = reservas
    .filter((r) => r.status_reserva !== 'cancelada' && String(r.data_checkin).split('T')[0] >= dataHoje)
    .sort((a, b) => String(a.data_checkin).localeCompare(String(b.data_checkin)))
    .slice(0, PROXIMAS_LIMITE);

  const primeiroNome = (perfil?.nome || '').trim().split(/\s+/)[0];

  const tiles = modoCliente
    ? [
        { icon: FaCalendarAlt, label: 'Minhas reservas', value: reservas.length, page: 'reservas' },
        { icon: FaCalendarCheck, tone: 'success', label: 'Confirmadas', value: confirmadas.length, page: 'reservas' },
        { icon: FaHourglassHalf, tone: 'warning', label: 'Aguardando pagamento', value: pendentes.length, page: 'reservas',
          hint: pendentes.length ? 'Conclua o pagamento para garantir' : undefined },
      ]
    : [
        { icon: FaCalendarCheck, tone: 'success', label: 'Reservas confirmadas', value: confirmadas.length, page: 'reservas' },
        { icon: FaHourglassHalf, tone: 'warning', label: 'Pendentes de pagamento', value: pendentes.length, page: 'reservas' },
        { icon: FaSignInAlt, label: 'Check-ins hoje', value: checkinsHoje.length, page: 'reservas' },
        { icon: FaBed, tone: 'accent', label: 'Acomodações disponíveis', value: disponiveis.length,
          hint: `de ${acomodacoes.length} cadastradas`, page: 'acomodacoes' },
      ];

  return (
    <div className="page">
      <section className="overview-hero">
        <p className="overview-hero-eyebrow">{modoCliente ? 'Área do hóspede' : 'Painel da pousada'}</p>
        <h2>{primeiroNome ? `Olá, ${primeiroNome}!` : 'Bem-vindo(a)!'}</h2>
        <p>
          {modoCliente
            ? 'Acompanhe suas reservas, conclua pagamentos pendentes e planeje sua próxima estadia.'
            : 'Acompanhe as reservas, a ocupação e mantenha as acomodações sempre atualizadas.'}
        </p>
        <div className="overview-hero-actions">
          {modoCliente ? (
            <>
              <button type="button" className="btn btn-accent" onClick={() => onNavigate('reservar')}>
                <FaPlus /> Fazer reserva
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('reservas')}>
                Minhas reservas
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-accent" onClick={() => onNavigate('reservas')}>
                Ver reservas <FaArrowRight />
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('acomodacoes')}>
                Gerenciar acomodações
              </button>
            </>
          )}
        </div>
      </section>

      {erro && <Alert tone="danger">{erro}</Alert>}

      <div className="stats-grid">
        {tiles.map((t) => (
          <StatTile key={t.label} {...t} loading={loading} onClick={() => onNavigate(t.page)} />
        ))}
      </div>

      <div className="overview-grid">
        <section className="card" aria-labelledby="proximas-titulo">
          <div className="card-header">
            <div>
              <h3 id="proximas-titulo">{modoCliente ? 'Próximas estadias' : 'Próximas chegadas'}</h3>
              <p>{modoCliente ? 'Suas reservas a partir de hoje' : `As ${PROXIMAS_LIMITE} próximas reservas a partir de hoje`}</p>
            </div>
            <button type="button" className="btn-link" onClick={() => onNavigate('reservas')}>
              Ver todas <FaArrowRight size={11} />
            </button>
          </div>

          {loading ? (
            <div className="loading-block">Carregando…</div>
          ) : proximas.length === 0 ? (
            <EmptyState
              icon={FaCalendarAlt}
              title="Nenhuma reserva futura"
              description={modoCliente
                ? 'Que tal planejar sua próxima visita ao Paraíso Nativo?'
                : 'Assim que novas reservas chegarem, elas aparecerão aqui.'}
              action={modoCliente && (
                <button type="button" className="btn btn-primary" onClick={() => onNavigate('reservar')}>
                  <FaPlus /> Fazer reserva
                </button>
              )}
            />
          ) : (
            proximas.map((r) => <AgendaItem key={r.id} r={r} modoCliente={modoCliente} />)
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardContent;
