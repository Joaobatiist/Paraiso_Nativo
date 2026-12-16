import { useState } from 'react';
import { FormField, Alert } from '@components/ui';
import { ComodidadesSeletor } from '@components/ui/Comodidades';
import { ACOMODACAO_STATUS_OPCOES } from '@utils/status';
import { ACOMODACAO_VAZIA, formParaPayload } from './acomodacaoForm.utils';

const validar = (form) => {
  const erros = {};
  if (!form.nome.trim()) erros.nome = 'Informe o nome da acomodação.';
  if (!form.preco_diaria || Number(form.preco_diaria) <= 0) erros.preco_diaria = 'Informe um valor de diária maior que zero.';
  if (Number(form.capacidade_pessoas) < 1) erros.capacidade_pessoas = 'Mínimo de 1 pessoa.';
  if (Number(form.quantidade) < 1) erros.quantidade = 'Mínimo de 1 unidade.';
  if (form.url_capa.trim() && !/^https?:\/\//i.test(form.url_capa.trim())) erros.url_capa = 'Use um endereço que comece com http:// ou https://';
  return erros;
};

/**
 * Formulário de acomodação (usado no cadastro e na edição).
 * `onSubmit(payload)` deve lançar erro em caso de falha.
 */
const AcomodacaoForm = ({ formId, initial = ACOMODACAO_VAZIA, onSubmit, onBusyChange }) => {
  const [form, setForm] = useState(initial);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');

  const set = (campo) => (e) => {
    setForm((prev) => ({ ...prev, [campo]: e.target.value }));
    if (erros[campo]) setErros((prev) => ({ ...prev, [campo]: '' }));
    setErroGeral('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validar(form);
    if (Object.keys(v).length) {
      setErros(v);
      return;
    }
    onBusyChange?.(true);
    try {
      await onSubmit(formParaPayload(form));
    } catch (err) {
      setErroGeral(err.message || 'Não foi possível salvar.');
    } finally {
      onBusyChange?.(false);
    }
  };

  const capaValida = /^https?:\/\//i.test(form.url_capa.trim());

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="form-stack">
      {erroGeral && <Alert tone="danger">{erroGeral}</Alert>}

      <div className="form-section">
        <p className="form-section-title">Informações</p>
        <div className="form-stack">
          <FormField label="Nome da acomodação" required error={erros.nome} htmlFor={`${formId}-nome`}>
            <input id={`${formId}-nome`} className="input" value={form.nome} onChange={set('nome')} placeholder="Ex.: Chalé Ipê Amarelo" />
          </FormField>
          <FormField label="Descrição" htmlFor={`${formId}-descricao`} hint="Aparece no site para os hóspedes.">
            <textarea id={`${formId}-descricao`} className="textarea" rows={3} value={form.descricao} onChange={set('descricao')} placeholder="Descreva o ambiente e os diferenciais…" />
          </FormField>
        </div>
      </div>

      <div className="form-section">
        <p className="form-section-title">Comodidades</p>
        <p className="form-section-hint">Marque o que a acomodação oferece. Aparece no site como ícones para o hóspede.</p>
        <ComodidadesSeletor
          idPrefix={`${formId}-comod`}
          value={form.comodidades}
          onChange={(comodidades) => { setForm((prev) => ({ ...prev, comodidades })); setErroGeral(''); }}
        />
      </div>

      <div className="form-section">
        <p className="form-section-title">Preço e capacidade</p>
        <div className="form-grid form-grid-3">
          <FormField label="Diária (R$)" required error={erros.preco_diaria} htmlFor={`${formId}-preco`}>
            <input id={`${formId}-preco`} className="input" type="number" min={0} step={0.01} inputMode="decimal" value={form.preco_diaria} onChange={set('preco_diaria')} placeholder="350,00" />
          </FormField>
          <FormField label="Capacidade" error={erros.capacidade_pessoas} htmlFor={`${formId}-cap`} hint="Pessoas por unidade">
            <input id={`${formId}-cap`} className="input" type="number" min={1} max={20} value={form.capacidade_pessoas} onChange={set('capacidade_pessoas')} />
          </FormField>
          <FormField label="Unidades" error={erros.quantidade} htmlFor={`${formId}-qtd`} hint="Quartos idênticos">
            <input id={`${formId}-qtd`} className="input" type="number" min={1} max={100} value={form.quantidade} onChange={set('quantidade')} />
          </FormField>
        </div>
      </div>

      <div className="form-section">
        <p className="form-section-title">Exibição</p>
        <div className="form-grid">
          <FormField label="Status" htmlFor={`${formId}-status`}>
            <select id={`${formId}-status`} className="select" value={form.status} onChange={set('status')}>
              {ACOMODACAO_STATUS_OPCOES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="URL da foto de capa" error={erros.url_capa} htmlFor={`${formId}-capa`} hint="Opcional. Sem capa, usamos a 1ª foto da galeria.">
            <input id={`${formId}-capa`} className="input" value={form.url_capa} onChange={set('url_capa')} placeholder="https://…" inputMode="url" />
          </FormField>
        </div>
        {capaValida && (
          <img className="acom-capa-preview" src={form.url_capa.trim()} alt="Pré-visualização da capa" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        )}
      </div>
    </form>
  );
};

export default AcomodacaoForm;
