import { useState } from 'react';
import { FaArrowLeft, FaSpinner, FaCheck } from 'react-icons/fa';
import { supabaseService } from '@services/supabaseService';
import { PageHeader } from '@components/ui';
import { useToast } from '@hooks/useFeedback';
import AcomodacaoForm from './AcomodacaoForm';
import './GerenciarAcomodacoes.css';

const FORM_ID = 'form-nova-acomodacao';

const CadastroAcomodacao = ({ onSalvo, onCancelar }) => {
  const toast = useToast();
  const [salvando, setSalvando] = useState(false);

  const salvar = async (payload) => {
    await supabaseService.create('acomodacoes', payload);
    toast.success(`Acomodação "${payload.nome}" cadastrada.`);
    onSalvo?.();
  };

  return (
    <div className="page page-narrow">
      <div>
        <button type="button" className="btn btn-ghost btn-sm back-link" onClick={onCancelar} disabled={salvando}>
          <FaArrowLeft /> Voltar para acomodações
        </button>
      </div>

      <PageHeader title="Nova acomodação" description="Cadastre um novo quarto, chalé ou suíte. As fotos podem ser adicionadas depois na Galeria." />

      <section className="card">
        <div className="card-body">
          <AcomodacaoForm formId={FORM_ID} onSubmit={salvar} onBusyChange={setSalvando} />
        </div>
        <div className="card-footer form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancelar} disabled={salvando}>Cancelar</button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={salvando}>
            {salvando ? <><FaSpinner className="spin" /> Salvando…</> : <><FaCheck /> Cadastrar acomodação</>}
          </button>
        </div>
      </section>
    </div>
  );
};

export default CadastroAcomodacao;
