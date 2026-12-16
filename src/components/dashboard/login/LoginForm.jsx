import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaUser, FaEye, FaEyeSlash, FaSpinner, FaArrowLeft } from 'react-icons/fa';
import { supabase } from '@lib/supabase';
import { useAuth } from '@hooks/useAuth';
import { loginControlado } from '@services/authService';
import { FormField, Alert } from '@components/ui';
import AuthLayout from './AuthLayout';

const BLOQUEIO_KEY = 'paraiso_login_bloqueio';

const TEXTOS = {
  login:    { title: 'Bem-vindo de volta', subtitle: 'Entre para acompanhar e fazer suas reservas.', cta: 'Entrar' },
  cadastro: { title: 'Crie sua conta', subtitle: 'Leva menos de um minuto para reservar sua estadia.', cta: 'Criar conta' },
  esqueci:  { title: 'Redefinir senha', subtitle: 'Informe seu e-mail e enviaremos um link para criar uma nova senha.', cta: 'Enviar link' },
};

const LoginForm = () => {
  const [authModo, setAuthModo] = useState('login'); // 'login' | 'cadastro' | 'esqueci'
  const [authLoading, setAuthLoading] = useState(false);
  const [authErro, setAuthErro] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [bloqueioTempo, setBloqueioTempo] = useState(() => {
    const expira = parseInt(localStorage.getItem(BLOQUEIO_KEY) || '0', 10);
    const restante = Math.ceil((expira - Date.now()) / 1000);
    return restante > 0 ? restante : 0;
  });
  const [authForm, setAuthForm] = useState({ nome: '', email: '', senha: '', confirmarSenha: '' });
  const navigate = useNavigate();
  const { user } = useAuth();

  // Se veio do botão "Reservar" da home, volta direto para a reserva escolhida após entrar.
  const destinoPosLogin = (() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('acomodacao')) return '/dashboard';
    const repassar = new URLSearchParams({ page: 'reservar' });
    ['acomodacao', 'checkin', 'checkout', 'hospedes'].forEach((k) => {
      const v = params.get(k);
      if (v) repassar.set(k, v);
    });
    return `/dashboard?${repassar}`;
  })();

  useEffect(() => {
    if (user) navigate(destinoPosLogin);
  }, [user, navigate, destinoPosLogin]);

  useEffect(() => {
    if (bloqueioTempo <= 0) {
      localStorage.removeItem(BLOQUEIO_KEY);
      return undefined;
    }
    const interval = setInterval(() => {
      setBloqueioTempo((prev) => {
        const novo = prev - 1;
        if (novo <= 0) {
          setAuthErro('');
          setAuthMsg('Você já pode tentar novamente.');
          localStorage.removeItem(BLOQUEIO_KEY);
        }
        return novo;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [bloqueioTempo]);

  const handleAuthChange = (campo, valor) => {
    setAuthForm((prev) => ({ ...prev, [campo]: valor }));
    setAuthErro('');
    setAuthMsg('');
  };

  const trocarModo = (modo) => {
    setAuthModo(modo);
    setAuthErro('');
    setAuthMsg('');
    setMostrarSenha(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthErro('');
    setAuthMsg('');

    if (bloqueioTempo > 0) {
      setAuthErro(`Aguarde ${bloqueioTempo}s antes de tentar novamente.`);
      return;
    }

    if (authModo === 'esqueci') {
      if (!authForm.email.trim()) {
        setAuthErro('Informe seu e-mail.');
        return;
      }
      setAuthLoading(true);
      try {
        const base = import.meta.env.VITE_SITE_URL || window.location.origin;
        const { error } = await supabase.auth.resetPasswordForEmail(
          authForm.email.trim(),
          { redirectTo: `${base}/reset-senha` },
        );
        if (error) throw new Error(error.message);
        setAuthMsg('Link enviado! Verifique sua caixa de entrada e também o spam.');
      } catch (err) {
        setAuthErro(err.message || 'Erro ao enviar o link. Tente novamente.');
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (!authForm.email.trim() || !authForm.senha.trim()) {
      setAuthErro('Informe e-mail e senha.');
      return;
    }

    if (authModo === 'cadastro') {
      if (!authForm.nome.trim()) {
        setAuthErro('Informe seu nome para criar a conta.');
        return;
      }
      if (authForm.senha.length < 6) {
        setAuthErro('A senha precisa ter pelo menos 6 caracteres.');
        return;
      }
      if (authForm.senha !== authForm.confirmarSenha) {
        setAuthErro('As senhas não coincidem.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      if (authModo === 'login') {
        const email = authForm.email.trim();
        const senha = authForm.senha;
        await loginControlado(email, senha);
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw new Error(error.message);
        setAuthForm((prev) => ({ ...prev, senha: '', confirmarSenha: '' }));
        navigate(destinoPosLogin);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: authForm.email.trim(),
        password: authForm.senha,
        options: { data: { nome: authForm.nome.trim() } },
      });
      if (error) throw new Error(error.message);

      if (!data.session) {
        trocarModo('login');
        setAuthMsg('Conta criada! Confirme seu e-mail pelo link que enviamos e depois faça login.');
        setAuthForm((prev) => ({ ...prev, senha: '', confirmarSenha: '' }));
        return;
      }
      navigate(destinoPosLogin);
    } catch (err) {
      const mensagem = err.message || 'E-mail ou senha incorretos.';
      if (mensagem.includes('Muitas tentativas')) {
        const match = mensagem.match(/(\d+)s/);
        const segundos = match ? parseInt(match[1], 10) : 60;
        localStorage.setItem(BLOQUEIO_KEY, (Date.now() + segundos * 1000).toString());
        setBloqueioTempo(segundos);
        setAuthErro('Muitas tentativas de acesso.');
      } else {
        setAuthErro(mensagem);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const texto = TEXTOS[authModo];
  const bloqueado = bloqueioTempo > 0;

  const olho = (
    <button
      type="button"
      className="btn btn-icon btn-sm"
      onClick={() => setMostrarSenha((v) => !v)}
      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
    >
      {mostrarSenha ? <FaEyeSlash /> : <FaEye />}
    </button>
  );

  return (
    <AuthLayout title={texto.title} subtitle={texto.subtitle}>
      {authModo !== 'esqueci' && (
        <div className="segmented auth-tabs" role="group" aria-label="Acesso">
          <button type="button" aria-pressed={authModo === 'login'} onClick={() => trocarModo('login')}>
            Entrar
          </button>
          <button type="button" aria-pressed={authModo === 'cadastro'} onClick={() => trocarModo('cadastro')}>
            Criar conta
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        {authModo === 'cadastro' && (
          <FormField label="Nome completo" icon={FaUser} htmlFor="auth-nome">
            <input
              id="auth-nome"
              className="input has-icon"
              value={authForm.nome}
              onChange={(e) => handleAuthChange('nome', e.target.value)}
              placeholder="Como devemos te chamar?"
              autoComplete="name"
            />
          </FormField>
        )}

        <FormField label="E-mail" icon={FaEnvelope} htmlFor="auth-email">
          <input
            id="auth-email"
            className="input has-icon"
            type="email"
            value={authForm.email}
            onChange={(e) => handleAuthChange('email', e.target.value)}
            placeholder="seu@email.com"
            autoComplete="email"
          />
        </FormField>

        {authModo !== 'esqueci' && (
          <div className="field">
            <FormField label="Senha" icon={FaLock} htmlFor="auth-senha" end={olho}
              hint={authModo === 'cadastro' ? 'Mínimo de 6 caracteres.' : undefined}>
              <input
                id="auth-senha"
                className="input has-icon has-end"
                type={mostrarSenha ? 'text' : 'password'}
                value={authForm.senha}
                onChange={(e) => handleAuthChange('senha', e.target.value)}
                placeholder="••••••"
                autoComplete={authModo === 'login' ? 'current-password' : 'new-password'}
              />
            </FormField>
            {authModo === 'login' && (
              <button type="button" className="btn-link auth-forgot" onClick={() => trocarModo('esqueci')}>
                Esqueceu a senha?
              </button>
            )}
          </div>
        )}

        {authModo === 'cadastro' && (
          <FormField label="Confirmar senha" icon={FaLock} htmlFor="auth-confirmar">
            <input
              id="auth-confirmar"
              className="input has-icon"
              type={mostrarSenha ? 'text' : 'password'}
              value={authForm.confirmarSenha}
              onChange={(e) => handleAuthChange('confirmarSenha', e.target.value)}
              placeholder="Repita a senha"
              autoComplete="new-password"
            />
          </FormField>
        )}

        {authErro && (
          <Alert tone="danger" title={bloqueado ? authErro : undefined}>
            {bloqueado ? `Por segurança, aguarde ${bloqueioTempo}s para tentar de novo.` : authErro}
          </Alert>
        )}
        {authMsg && <Alert tone="success">{authMsg}</Alert>}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={authLoading || bloqueado}>
          {bloqueado
            ? `Aguarde ${bloqueioTempo}s`
            : authLoading
              ? <><FaSpinner className="spin" /> Aguarde…</>
              : texto.cta}
        </button>

        {authModo === 'esqueci' && (
          <button type="button" className="btn btn-ghost btn-block" onClick={() => trocarModo('login')}>
            <FaArrowLeft /> Voltar para o login
          </button>
        )}
      </form>
    </AuthLayout>
  );
};

export default LoginForm;
