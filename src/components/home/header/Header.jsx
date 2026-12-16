import { useEffect, useState } from 'react';
import { FaBars, FaTimes, FaUserCircle, FaCalendarAlt } from 'react-icons/fa';
import { supabase } from '@lib/supabase';
import './Header.css';

const LINKS = [
  { id: 'home',          label: 'Início' },
  { id: 'accommodation', label: 'Acomodações' },
  { id: 'about',         label: 'Nossa Essência' },
  { id: 'contact',       label: 'Contato' },
];

/** Altura do header fixo, para a rolagem até a seção não ficar escondida atrás dele. */
const ALTURA_HEADER = 76;

const Header = () => {
  const [rolou, setRolou] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [secaoAtiva, setSecaoAtiva] = useState('home');
  const [logado, setLogado] = useState(false);

  // Transparente sobre a foto do topo; sólido depois de rolar.
  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Marca no menu a seção que está na tela.
  useEffect(() => {
    const secoes = LINKS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!secoes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setSecaoAtiva(e.target.id); });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    secoes.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // "Entrar" vira "Minha conta" quando há sessão.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLogado(Boolean(data?.session?.user)));
    const { data } = supabase.auth.onAuthStateChange((_evento, session) => setLogado(Boolean(session?.user)));
    return () => data?.subscription?.unsubscribe();
  }, []);

  // Fecha o menu ao voltar para desktop e trava a rolagem enquanto ele está aberto.
  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 900) setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [menuOpen]);

  const irPara = (id) => (e) => {
    e.preventDefault();
    setMenuOpen(false);
    const alvo = document.getElementById(id);
    if (!alvo) return;
    const top = id === 'home' ? 0 : alvo.getBoundingClientRect().top + window.scrollY - ALTURA_HEADER;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const irParaReserva = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    window.location.href = logado ? '/dashboard?page=reservar' : '/login';
  };

  const contaHref = logado ? '/dashboard' : '/login';
  const contaLabel = logado ? 'Minha conta' : 'Entrar';
  const solido = rolou || menuOpen;

  return (
    <header className={`site-header${solido ? ' is-solid' : ''}`}>
      <div className="site-header-inner">
        <a href="#home" className="site-brand" onClick={irPara('home')} aria-label="Paraíso Nativo — início">
          <img src="/logo-simbolo.png" alt="" className="site-brand-logo" width="142" height="115" />
          <span className="site-brand-text">
            <strong>Paraíso Nativo</strong>
            <small>Pousada · Subaúma</small>
          </span>
        </a>

        <nav className="site-nav" aria-label="Principal">
          {LINKS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={irPara(id)}
              className={secaoAtiva === id ? 'is-active' : undefined}
              aria-current={secaoAtiva === id ? 'location' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="site-actions">
          <a href={contaHref} className="site-account">
            <FaUserCircle aria-hidden="true" />
            <span>{contaLabel}</span>
          </a>
          <a href="/login" className="site-cta" onClick={irParaReserva}>
            <FaCalendarAlt aria-hidden="true" />
            <span>Reservar</span>
          </a>
          <button
            type="button"
            className="site-menu-toggle"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            aria-controls="site-drawer"
          >
            {menuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      <div className={`site-drawer-backdrop${menuOpen ? ' is-open' : ''}`} onClick={() => setMenuOpen(false)} aria-hidden="true" />
      <div id="site-drawer" className={`site-drawer${menuOpen ? ' is-open' : ''}`} aria-hidden={!menuOpen}>
        <nav className="site-drawer-links" aria-label="Menu">
          {LINKS.map(({ id, label }) => (
            <a key={id} href={`#${id}`} onClick={irPara(id)} className={secaoAtiva === id ? 'is-active' : undefined} tabIndex={menuOpen ? 0 : -1}>
              {label}
            </a>
          ))}
        </nav>
        <div className="site-drawer-actions">
          <a href="/login" className="site-cta" onClick={irParaReserva} tabIndex={menuOpen ? 0 : -1}>
            <FaCalendarAlt aria-hidden="true" /> Reservar agora
          </a>
          <a href={contaHref} className="site-account" tabIndex={menuOpen ? 0 : -1}>
            <FaUserCircle aria-hidden="true" /> {contaLabel}
          </a>
        </div>
      </div>
    </header>
  );
};

export default Header;
