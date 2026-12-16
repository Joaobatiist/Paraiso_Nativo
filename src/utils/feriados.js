/**
 * Feriados nacionais e datas comemorativas do Brasil, calculados localmente
 * (sem API externa). Os móveis são derivados da Páscoa.
 *
 * tipo: 'feriado'      → feriado nacional / ponto facultativo nacional
 *       'comemorativa' → data festiva que costuma aumentar a procura
 */

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const somarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
const pascoa = (ano) => {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
};

/** N-ésimo domingo do mês (mes: 0–11). */
const nesimoDomingo = (ano, mes, n) => {
  const primeiro = new Date(ano, mes, 1);
  const offset = (7 - primeiro.getDay()) % 7;
  return new Date(ano, mes, 1 + offset + (n - 1) * 7);
};

const cache = new Map();

/** Lista de datas especiais do ano, ordenada por data. */
export const datasEspeciaisDoAno = (ano) => {
  if (cache.has(ano)) return cache.get(ano);
  const p = pascoa(ano);
  const fixa = (mes, dia) => new Date(ano, mes - 1, dia);
  const F = (data, nome) => ({ data: iso(data), nome, tipo: 'feriado' });
  const C = (data, nome) => ({ data: iso(data), nome, tipo: 'comemorativa' });

  const lista = [
    F(fixa(1, 1), 'Confraternização Universal'),
    F(somarDias(p, -48), 'Carnaval'),
    F(somarDias(p, -47), 'Carnaval'),
    F(somarDias(p, -2), 'Sexta-feira Santa'),
    C(p, 'Páscoa'),
    F(fixa(4, 21), 'Tiradentes'),
    F(fixa(5, 1), 'Dia do Trabalho'),
    C(nesimoDomingo(ano, 4, 2), 'Dia das Mães'),
    F(somarDias(p, 60), 'Corpus Christi'),
    C(fixa(6, 12), 'Dia dos Namorados'),
    C(fixa(6, 24), 'São João'),
    C(nesimoDomingo(ano, 7, 2), 'Dia dos Pais'),
    F(fixa(9, 7), 'Independência do Brasil'),
    F(fixa(10, 12), 'Nossa Senhora Aparecida · Dia das Crianças'),
    F(fixa(11, 2), 'Finados'),
    F(fixa(11, 15), 'Proclamação da República'),
    F(fixa(11, 20), 'Dia da Consciência Negra'),
    C(fixa(12, 24), 'Véspera de Natal'),
    F(fixa(12, 25), 'Natal'),
    C(fixa(12, 31), 'Réveillon'),
  ].sort((a, b) => a.data.localeCompare(b.data));

  cache.set(ano, lista);
  return lista;
};

/** Datas especiais entre dois "YYYY-MM-DD" (inclusive). */
export const datasEspeciaisNoPeriodo = (inicio, fim) => {
  if (!inicio || !fim || fim < inicio) return [];
  const anoIni = Number(inicio.slice(0, 4));
  const anoFim = Number(fim.slice(0, 4));
  const todas = [];
  for (let ano = anoIni; ano <= anoFim; ano++) todas.push(...datasEspeciaisDoAno(ano));
  return todas.filter((d) => d.data >= inicio && d.data <= fim);
};

/** Mapa "YYYY-MM-DD" → [datas especiais] para consulta rápida ao desenhar calendários. */
export const mapaDatasEspeciais = (inicio, fim) => {
  const mapa = new Map();
  datasEspeciaisNoPeriodo(inicio, fim).forEach((d) => {
    mapa.set(d.data, [...(mapa.get(d.data) || []), d]);
  });
  return mapa;
};
