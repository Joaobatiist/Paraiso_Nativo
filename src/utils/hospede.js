/**
 * Dados do hóspede de uma reserva.
 * Usa o perfil da conta vinculada (id_usuario) e, se não houver,
 * os dados gravados na própria reserva (colunas hospede_*), usados nas reservas manuais.
 */
export const hospedeDaReserva = (reserva) => {
  const p = reserva?.perfis || {};
  return {
    nome:      p.nome      || reserva?.hospede_nome      || '',
    email:     p.email     || reserva?.hospede_email     || '',
    documento: p.documento || reserva?.hospede_documento || '',
    telefone:  p.telefone  || reserva?.hospede_telefone  || '',
    temConta:  Boolean(reserva?.id_usuario),
  };
};
