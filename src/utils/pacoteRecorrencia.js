/**
 * Repetição de pacotes promocionais.
 * Cada repetição vira um registro próprio em `pacotes_promocionais`
 * (assim o cálculo da reserva continua igual e cada um pode ser excluído à parte).
 */

export const RECORRENCIAS = [
  { value: 'nenhuma', label: 'Não repetir' },
  { value: 'semanal', label: 'Toda semana' },
  { value: 'mensal',  label: 'Todo mês' },
  { value: 'anual',   label: 'Todo ano' },
];

const pad = (n) => String(n).padStart(2, '0');
const paraIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const paraData = (s) => {
  const [a, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
};

/** Soma meses mantendo o dia; se o mês for mais curto, usa o último dia dele (31/01 → 28/02). */
const somarMeses = (data, meses) => {
  const alvo = new Date(data.getFullYear(), data.getMonth() + meses, 1);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(data.getDate(), ultimo));
  return alvo;
};

const deslocar = (isoData, recorrencia, k) => {
  const d = paraData(isoData);
  if (recorrencia === 'semanal') return paraIso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * k));
  if (recorrencia === 'mensal') return paraIso(somarMeses(d, k));
  if (recorrencia === 'anual') return paraIso(somarMeses(d, 12 * k));
  return isoData;
};

const sobrepoe = (a, b) => a.data_inicial <= b.data_final && a.data_final >= b.data_inicial;

/**
 * Gera os períodos do pacote.
 * @returns {{ periodos: Array<{data_inicial, data_final, conflito}>, erro?: string, limitado: boolean }}
 *   `conflito`: já existe pacote da acomodação nesse período (será ignorado ao salvar).
 *   `limitado`: algumas repetições pedidas passariam da data máxima e foram cortadas.
 */
export const gerarPeriodos = ({ inicio, fim, recorrencia, repeticoes, dataMaxima, existentes = [] }) => {
  if (!inicio || !fim) return { periodos: [], limitado: false };
  const total = recorrencia === 'nenhuma' ? 1 : Math.max(1, Math.floor(Number(repeticoes) || 1));

  const periodos = [];
  let limitado = false;
  for (let k = 0; k < total; k++) {
    const p = { data_inicial: deslocar(inicio, recorrencia, k), data_final: deslocar(fim, recorrencia, k) };
    if (dataMaxima && p.data_inicial > dataMaxima) { limitado = true; break; }
    const anterior = periodos[periodos.length - 1];
    if (anterior && p.data_inicial <= anterior.data_final) {
      return {
        periodos: [],
        limitado: false,
        erro: 'O período é longo demais para essa repetição: as datas se sobrepõem. Escolha um período menor ou outra frequência.',
      };
    }
    periodos.push({ ...p, conflito: existentes.some((e) => sobrepoe(p, {
      data_inicial: String(e.data_inicial).slice(0, 10),
      data_final: String(e.data_final).slice(0, 10),
    })) });
  }
  return { periodos, limitado };
};
