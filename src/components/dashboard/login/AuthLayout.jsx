import { useEffect, useState } from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import { FOTOS_LOGIN, INTERVALO_FOTOS_MS } from './fotosLogin';
import './LoginForm.css';

const LEGENDA_PADRAO = 'Seu refúgio de tranquilidade, a 500 metros do mar.';

const prefereMenosMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Carrossel de fotos da pousada (troca automática com transição suave). */
const AuthCarrossel = () => {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = FOTOS_LOGIN.length;

  useEffect(() => {
    if (total <= 1 || pausado || prefereMenosMovimento()) return undefined;
    const id = window.setInterval(() => setAtual((i) => (i + 1) % total), INTERVALO_FOTOS_MS);
    return () => window.clearInterval(id);
  }, [total, pausado]);

  // Pausa quando a aba não está visível
  useEffect(() => {
    const onVis = () => setPausado(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const legenda = FOTOS_LOGIN[atual]?.legenda || LEGENDA_PADRAO;

  return (
    <aside className="auth-visual">
      {FOTOS_LOGIN.map((foto, i) => (
        <img
          key={foto.src}
          src={foto.src}
          alt=""
          aria-hidden="true"
          className={`auth-slide${i === atual ? ' is-active' : ''}`}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
        />
      ))}
      <div className="auth-visual-shade" aria-hidden="true" />

      <div className="auth-visual-content">
        <span className="auth-visual-eyebrow">Praia de Subaúma · Bahia</span>
        <p key={atual} className="auth-visual-quote" aria-live="polite">{legenda}</p>

        {total > 1 && (
          <div className="auth-dots" role="group" aria-label="Fotos da pousada">
            {FOTOS_LOGIN.map((foto, i) => (
              <button
                key={foto.src}
                type="button"
                className={`auth-dot${i === atual ? ' is-active' : ''}`}
                onClick={() => setAtual(i)}
                aria-label={`Mostrar foto ${i + 1} de ${total}`}
                aria-current={i === atual ? 'true' : undefined}
              >
                {i === atual && !pausado && (
                  <span className="auth-dot-progress" style={{ animationDuration: `${INTERVALO_FOTOS_MS}ms` }} />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};

/** Moldura das telas de autenticação: carrossel de fotos + cartão com o formulário. */
const AuthLayout = ({ title, subtitle, children, showBack = true }) => (
  <div className="auth-page">
    <AuthCarrossel />

    <main className="auth-panel">
      <div className="auth-card">
        {showBack && (
          <a href="/" className="btn btn-ghost btn-sm auth-back">
            <FaArrowLeft /> Voltar ao site
          </a>
        )}

        <header className="auth-header">
          <img src="/logoPa.png" alt="Paraíso Nativo" className="auth-logo" />
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>

        {children}
      </div>
    </main>
  </div>
);

export default AuthLayout;
