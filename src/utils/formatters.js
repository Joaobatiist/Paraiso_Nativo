/**
 * Formatação de moeda, datas e utilidades de exibição.
 */

export const formatarMoeda = (valor) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor) || 0);
};

/** Data de hoje no fuso local, no formato "YYYY-MM-DD". */
export const hoje = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

/** Até quantos meses à frente o hóspede pode reservar (1 ano e meio). Altere aqui para mudar no site todo. */
export const MESES_ANTECEDENCIA_MAXIMA = 18;

/** Última data reservável ("YYYY-MM-DD"): hoje + MESES_ANTECEDENCIA_MAXIMA. */
export const dataMaximaReserva = () => {
  const d = new Date();
  const alvo = new Date(d.getFullYear(), d.getMonth() + MESES_ANTECEDENCIA_MAXIMA, 1);
  // Mantém o mesmo dia; se o mês alvo for mais curto (ex.: 31 → 30), usa o último dia dele.
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(d.getDate(), ultimoDia));
  const mm = String(alvo.getMonth() + 1).padStart(2, '0');
  const dd = String(alvo.getDate()).padStart(2, '0');
  return `${alvo.getFullYear()}-${mm}-${dd}`;
};

/** true se a data "YYYY-MM-DD" estiver entre hoje e a data máxima de reserva. */
export const dataDentroDoLimite = (iso) => Boolean(iso) && iso >= hoje() && iso <= dataMaximaReserva();

export const forcaSenha = (senha) => {
  if (!senha) return { nivel: 0, texto: '', cor: '' };
  let pontos = 0;
  if (senha.length >= 6)  pontos++;
  if (senha.length >= 10) pontos++;
  if (/[A-Z]/.test(senha)) pontos++;
  if (/[0-9]/.test(senha)) pontos++;
  if (/[^A-Za-z0-9]/.test(senha)) pontos++;
  if (pontos <= 1) return { nivel: 1, texto: 'Fraca',  cor: '#d32f2f' };
  if (pontos <= 3) return { nivel: 2, texto: 'Média',  cor: '#b45309' };
  return               { nivel: 3, texto: 'Forte',  cor: '#16803c' };
};

/** "2026-12-15" ou ISO completo → "15/12/2026". Valores vazios/inválidos → "—". */
export const formatarData = (d) => {
  if (!d || typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(d)) return '—';
  const [ano, mes, dia] = d.split('T')[0].split('-');
  return `${dia}/${mes}/${ano}`;
};

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "2026-12-15" → "15 dez" (ano incluído se diferente do atual). */
export const formatarDataCurta = (d) => {
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(String(d))) return '—';
  const [ano, mes, dia] = String(d).split('T')[0].split('-');
  const anoAtual = String(new Date().getFullYear());
  return `${Number(dia)} ${MESES_CURTOS[Number(mes) - 1]}${ano !== anoAtual ? ` ${ano}` : ''}`;
};

/** Noites entre duas datas "YYYY-MM-DD". */
export const contarNoites = (checkin, checkout) => {
  if (!checkin || !checkout) return 0;
  const a = new Date(`${String(checkin).split('T')[0]}T00:00:00`);
  const b = new Date(`${String(checkout).split('T')[0]}T00:00:00`);
  const n = Math.round((b - a) / 86_400_000);
  return n > 0 ? n : 0;
};

export const pluralizar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;
