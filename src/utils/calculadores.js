
/** Regra de preço por hóspede: a diária cobre HOSPEDES_INCLUSOS pessoas;
 *  cada pessoa a mais soma ACRESCIMO_POR_HOSPEDE por noite. Altere aqui para mudar no site todo. */
export const HOSPEDES_INCLUSOS = 2;
export const ACRESCIMO_POR_HOSPEDE = 50;

/** Quantas pessoas pagam acréscimo. */
export const hospedesExtras = (hospedes) => Math.max(0, (Number(hospedes) || 1) - HOSPEDES_INCLUSOS);

export const calcularDiariaPorHospedes = (hospedes, precoDiaria) => {
  // Converter para números
  hospedes = Number(hospedes) || 1;
  precoDiaria = Number(precoDiaria) || 0;
  
  // Proteção
  if (!hospedes || !precoDiaria) return 0;
  
  return precoDiaria + hospedesExtras(hospedes) * ACRESCIMO_POR_HOSPEDE;
};

export const calcularNoites = (checkin, checkout) => {
  if (!checkin || !checkout) return 0;
  const inicio = new Date(checkin);
  const fim = new Date(checkout);
  const diff = fim.getTime() - inicio.getTime();
  return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
};