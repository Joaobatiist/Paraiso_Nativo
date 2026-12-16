import { useState } from 'react';
import { FaEdit, FaSpinner } from 'react-icons/fa';
import { supabaseService } from '@services/supabaseService';
import { Modal } from '@components/ui';
import AcomodacaoForm from './AcomodacaoForm';
import { acomodacaoParaForm } from './acomodacaoForm.utils';

const FORM_ID = 'form-editar-acomodacao';

const EditarAcomodacaoModal = ({ acomodacao, onClose, onSalvo }) => {
  const [salvando, setSalvando] = useState(false);

  const salvar = async (payload) => {
    await supabaseService.update('acomodacoes', acomodacao.id, payload);
    onSalvo?.(payload);
  };

  return (
    <Modal
      size="lg"
      title="Editar acomodação"
      subtitle={acomodacao.nome}
      icon={FaEdit}
      onClose={onClose}
      busy={salvando}
      closeOnBackdrop={false}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={salvando}>Cancelar</button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={salvando}>
            {salvando ? <><FaSpinner className="spin" /> Salvando…</> : 'Salvar alterações'}
          </button>
        </>
      )}
    >
      <AcomodacaoForm
        formId={FORM_ID}
        initial={acomodacaoParaForm(acomodacao)}
        onSubmit={salvar}
        onBusyChange={setSalvando}
      />
    </Modal>
  );
};

export default EditarAcomodacaoModal;
