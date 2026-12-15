import { useState } from 'react';
import {
  FaUserPlus, FaEye, FaEyeSlash, FaSpinner, FaLock, FaUser, FaEnvelope, FaIdCard, FaMapMarkerAlt,
} from 'react-icons/fa';
import { mascaraCPF, mascaraCEP, apenasLetras } from '@utils/masks';
import { forcaSenha } from '@utils/formatters';
import { perfilService } from '@services/perfilService';
import { supabase } from '@lib/supabase';
import { validarCadastroFuncionario } from '@utils/validators';
import { Modal, FormField, Alert } from '@components/ui';
import './CadastroFuncionario.css';

const FORM_ID = 'form-novo-admin';

const estadoInicial = {
  nome: '', email: '', documento: '',
  cidade: '', cep: '', senha: '', confirmarSenha: '',
};

const CadastroFuncionario = ({ onClose, onSuccess }) => {
  const [form, setForm] = useState(estadoInicial);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);

  const handleChange = (campo, valor) => {
    let v = valor;
    if (campo === 'documento') v = mascaraCPF(valor);
    if (campo === 'cep')       v = mascaraCEP(valor);
    if (campo === 'nome')      v = apenasLetras(valor);
    if (campo === 'cidade')    v = apenasLetras(valor);
    setForm((prev) => ({ ...prev, [campo]: v }));
    if (errors[campo] || errors.submit) setErrors((prev) => ({ ...prev, [campo]: '', submit: '' }));
  };

  const forca = forcaSenha(form.senha);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validacao = validarCadastroFuncionario(form);
    if (!validacao.valido) {
      setErrors(validacao.erros);
      return;
    }
    setIsLoading(true);
    setErrors({});
    try {
      // Preserva a sessão do admin antes de criar o novo usuário
      const { data: { session: sessaoAdmin } } = await supabase.auth.getSession();

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.senha,
      });
      if (authError) throw new Error(authError.message);

      // Restaura imediatamente a sessão do admin
      if (sessaoAdmin) {
        await supabase.auth.setSession({
          access_token: sessaoAdmin.access_token,
          refresh_token: sessaoAdmin.refresh_token,
        });
      }

      await perfilService.salvarPerfil({
        id: authData.user.id,
        nome: form.nome.trim(),
        email: form.email.trim(),
        documento: form.documento.trim(),
        role: 'admin',
        cidade: form.cidade.trim() || null,
        cep: form.cep.trim() || null,
      });

      onSuccess?.();
    } catch (err) {
      setErrors({ submit: err.message || 'Erro ao cadastrar administrador.' });
    } finally {
      setIsLoading(false);
    }
  };

  const bind = (campo) => ({
    id: `na-${campo}`,
    value: form[campo],
    onChange: (e) => handleChange(campo, e.target.value),
  });

  const olho = (visivel, toggle, label) => (
    <button type="button" className="btn btn-icon btn-sm" onClick={toggle} aria-label={visivel ? `Ocultar ${label}` : `Mostrar ${label}`}>
      {visivel ? <FaEyeSlash /> : <FaEye />}
    </button>
  );

  return (
    <Modal
      size="lg"
      title="Novo administrador"
      subtitle="Cria um acesso completo ao painel da pousada."
      icon={FaUserPlus}
      onClose={onClose}
      busy={isLoading}
      closeOnBackdrop={false}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isLoading}>Cancelar</button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={isLoading}>
            {isLoading ? <><FaSpinner className="spin" /> Cadastrando…</> : 'Cadastrar administrador'}
          </button>
        </>
      )}
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="form-stack">
        {errors.submit && <Alert tone="danger">{errors.submit}</Alert>}

        <div className="form-section">
          <p className="form-section-title">Dados pessoais</p>
          <div className="form-grid">
            <FormField label="Nome completo" required icon={FaUser} error={errors.nome} htmlFor="na-nome" className="form-span-all">
              <input className="input has-icon" placeholder="Nome do administrador" {...bind('nome')} />
            </FormField>
            <FormField label="CPF" required icon={FaIdCard} error={errors.documento} htmlFor="na-documento">
              <input className="input has-icon" placeholder="000.000.000-00" inputMode="numeric" {...bind('documento')} />
            </FormField>
            <FormField label="CEP" icon={FaMapMarkerAlt} error={errors.cep} htmlFor="na-cep">
              <input className="input has-icon" placeholder="00000-000" inputMode="numeric" {...bind('cep')} />
            </FormField>
            <FormField label="Cidade" icon={FaMapMarkerAlt} error={errors.cidade} htmlFor="na-cidade" className="form-span-all">
              <input className="input has-icon" placeholder="Cidade" {...bind('cidade')} />
            </FormField>
          </div>
        </div>

        <div className="form-section">
          <p className="form-section-title">Acesso ao painel</p>
          <div className="form-grid">
            <FormField label="E-mail" required icon={FaEnvelope} error={errors.email} htmlFor="na-email" className="form-span-all">
              <input className="input has-icon" type="email" placeholder="email@pousada.com" autoComplete="off" {...bind('email')} />
            </FormField>
            <FormField
              label="Senha" required icon={FaLock} error={errors.senha} htmlFor="na-senha"
              hint="Mínimo de 6 caracteres, com letras e números."
              end={olho(mostrarSenha, () => setMostrarSenha((v) => !v), 'senha')}
            >
              <input className="input has-icon has-end" type={mostrarSenha ? 'text' : 'password'} autoComplete="new-password" placeholder="••••••" {...bind('senha')} />
            </FormField>
            <FormField
              label="Confirmar senha" required icon={FaLock} error={errors.confirmarSenha} htmlFor="na-confirmarSenha"
              end={olho(mostrarConfirmar, () => setMostrarConfirmar((v) => !v), 'confirmação de senha')}
            >
              <input className="input has-icon has-end" type={mostrarConfirmar ? 'text' : 'password'} autoComplete="new-password" placeholder="Repita a senha" {...bind('confirmarSenha')} />
            </FormField>
          </div>

          {form.senha && (
            <div className="senha-forca" aria-live="polite">
              <div className="senha-forca-bar" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <span key={n} style={{ background: n <= forca.nivel ? forca.cor : undefined }} />
                ))}
              </div>
              <span style={{ color: forca.cor }}>Senha {forca.texto.toLowerCase()}</span>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default CadastroFuncionario;
