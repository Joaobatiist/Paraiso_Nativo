/** Rótulos e tons visuais de todos os status exibidos no sistema. */
const STATUS_MAP = {
  reserva: {
    confirmada: { label: 'Confirmada', tone: 'success' },
    pendente:   { label: 'Pendente',   tone: 'warning' },
    cancelada:  { label: 'Cancelada',  tone: 'danger' },
    finalizada: { label: 'Finalizada', tone: 'neutral' },
  },
  pagamento: {
    aprovado:  { label: 'Aprovado',  tone: 'success' },
    pago:      { label: 'Pago',      tone: 'success' },
    pendente:  { label: 'Pendente',  tone: 'warning' },
    rejeitado: { label: 'Recusado',  tone: 'danger' },
    cancelado: { label: 'Cancelado', tone: 'danger' },
  },
  acomodacao: {
    disponivel:   { label: 'Disponível',   tone: 'success' },
    manutencao:   { label: 'Manutenção',   tone: 'warning' },
    indisponivel: { label: 'Indisponível', tone: 'danger' },
  },
  role: {
    admin:   { label: 'Administrador', tone: 'info' },
    cliente: { label: 'Cliente',       tone: 'neutral' },
  },
};

const DEFAULTS = {
  reserva: 'pendente',
  pagamento: 'pendente',
  acomodacao: 'disponivel',
  role: 'cliente',
};

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export const getStatusInfo = (status, kind = 'reserva') => {
  const key = String(status || DEFAULTS[kind] || '').toLowerCase();
  return STATUS_MAP[kind]?.[key] ?? { label: capitalize(key) || '—', tone: 'neutral' };
};

export const ACOMODACAO_STATUS_OPCOES = Object.entries(STATUS_MAP.acomodacao)
  .map(([value, { label, tone }]) => ({ value, label, tone }));

/** Normaliza texto para busca: minúsculas, sem acentos. */
export const normalizarBusca = (valor) =>
  String(valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Iniciais para avatar (ex.: "Maria Souza" → "MS"). */
export const iniciais = (nome) => {
  const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
};
