import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaLock, FaSpinner, FaArrowLeft } from 'react-icons/fa';
import { supabase } from '@lib/supabase';
import { FormField, Alert } from '@components/ui';
import AuthLayout from './AuthLayout';

const RedefinirSenha = () => {
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [sessaoOk, setSessaoOk] = useState(false);
  const navigate = useNavigate();

  // O Supabase injeta a sessão de recuperação via hash na URL automaticamente
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setSessaoOk(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
    if (senha !== confirmar) return setErro('As senhas não coincidem.');

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: senha });
      if (error) throw new Error(error.message);
      setSucesso(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setErro(err.message || 'Erro ao redefinir senha. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Nova senha"
      subtitle={sessaoOk ? 'Escolha uma nova senha para sua conta.' : 'Validando o link enviado ao seu e-mail…'}
      showBack={false}
    >
      {sucesso ? (
        <Alert tone="success" title="Senha redefinida!">Redirecionando para o login…</Alert>
      ) : (
        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {!sessaoOk && (
            <Alert tone="info">
              Se esta mensagem não sumir, abra novamente o link do e-mail ou solicite um novo na tela de login.
            </Alert>
          )}

          <FormField label="Nova senha" icon={FaLock} htmlFor="rs-senha" hint="Mínimo de 6 caracteres.">
            <input id="rs-senha" className="input has-icon" type="password" value={senha}
              onChange={(e) => { setSenha(e.target.value); setErro(''); }}
              autoComplete="new-password" disabled={!sessaoOk} placeholder="••••••" />
          </FormField>

          <FormField label="Confirmar nova senha" icon={FaLock} htmlFor="rs-confirmar">
            <input id="rs-confirmar" className="input has-icon" type="password" value={confirmar}
              onChange={(e) => { setConfirmar(e.target.value); setErro(''); }}
              autoComplete="new-password" disabled={!sessaoOk} placeholder="Repita a nova senha" />
          </FormField>

          {erro && <Alert tone="danger">{erro}</Alert>}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading || !sessaoOk}>
            {loading ? <><FaSpinner className="spin" /> Salvando…</> : 'Salvar nova senha'}
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/login')}>
            <FaArrowLeft /> Voltar para o login
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default RedefinirSenha;
