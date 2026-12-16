/** Conversões entre o registro da acomodação e o formulário. */

export const ACOMODACAO_VAZIA = {
  nome: '',
  descricao: '',
  comodidades: [],
  preco_diaria: '',
  capacidade_pessoas: 2,
  quantidade: 1,
  url_capa: '',
  status: 'disponivel',
};

export const acomodacaoParaForm = (a) => ({
  nome: a?.nome || '',
  descricao: a?.descricao || '',
  comodidades: Array.isArray(a?.comodidades) ? a.comodidades : [],
  preco_diaria: a?.preco_diaria ?? '',
  capacidade_pessoas: a?.capacidade_pessoas || 2,
  quantidade: a?.quantidade || 1,
  url_capa: a?.url_capa || '',
  status: a?.status || 'disponivel',
});

export const formParaPayload = (form) => ({
  nome: form.nome.trim(),
  descricao: form.descricao.trim() || null,
  comodidades: form.comodidades || [],
  preco_diaria: Number(form.preco_diaria),
  capacidade_pessoas: Number(form.capacidade_pessoas) || 1,
  quantidade: Number(form.quantidade) || 1,
  url_capa: form.url_capa.trim() || null,
  status: form.status,
});
