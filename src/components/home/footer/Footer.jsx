import { FaWhatsapp, FaEnvelope, FaMapMarkerAlt, FaRoute, FaUmbrellaBeach } from 'react-icons/fa';
import { supabase } from '@lib/supabase';
import './Footer.css';

const whatsappContacts = [
  { label: 'WhatsApp reservas', phone: '5575998250840', display: '(75) 99825-0840' },
  { label: 'WhatsApp principal', phone: '5571999222524', display: '(71) 99922-2524' },
];
const EMAIL = 'paraisonativo@gmail.com';
const MENSAGEM_WHATSAPP = 'Olá! Vim pelo site do Paraíso Nativo e gostaria de fazer uma reserva.';
const linkWhatsapp = (phone) => `https://wa.me/${phone}?text=${encodeURIComponent(MENSAGEM_WHATSAPP)}`;

const navLinks = [
  { label: 'Início', href: '#home' },
  { label: 'Acomodações', href: '#accommodation' },
  { label: 'Nossa Essência', href: '#about' },
  { label: 'Reservas', href: '/reserva' },
];

const localizacao = [
  { icone: FaMapMarkerAlt,  texto: 'Praia de Subaúma, Entre Rios – BA' },
  { icone: FaUmbrellaBeach, texto: 'A 500 m do mar' },
  { icone: FaRoute,         texto: 'A 100 km de Salvador, pela Linha Verde' },
];

const navegar = async (e) => {
  const href = e.currentTarget.getAttribute('href');
  if (href === '/reserva') {
    e.preventDefault();
    const { data } = await supabase.auth.getSession();
    window.location.href = data?.session?.user ? '/dashboard?page=reservar' : '/login';
    return;
  }
  if (!href?.startsWith('#')) return;
  const alvo = document.getElementById(href.slice(1));
  if (!alvo) return;
  e.preventDefault();
  const top = href === '#home' ? 0 : alvo.getBoundingClientRect().top + window.scrollY - 76;
  window.scrollTo({ top, behavior: 'smooth' });
};

const Footer = () => (
  <footer id="contact" className="footer">
    {/* Ondas de transição da seção anterior para o "pôr do sol" */}
    <div className="footer-ondas" aria-hidden="true">
      <svg className="footer-onda is-tras" viewBox="0 0 2880 120" preserveAspectRatio="none">
        <path d="M0,34 C240,58 480,58 720,34 S1200,10 1440,34 S1920,58 2160,34 S2640,10 2880,34 L2880,120 L0,120 Z" />
      </svg>
      <svg className="footer-onda is-frente" viewBox="0 0 2880 120" preserveAspectRatio="none">
        <path d="M0,62 C240,40 480,40 720,62 S1200,84 1440,62 S1920,40 2160,62 S2640,84 2880,62 L2880,120 L0,120 Z" />
      </svg>
    </div>

    <div className="footer-por-do-sol">
      <div className="footer-inner">
        {/* ── Chamada principal ── */}
        <div className="footer-cta">
          <ul className="footer-contatos">
            {whatsappContacts.map((c) => (
              <li key={c.phone}>
                <span>{c.label}</span>
                <a href={linkWhatsapp(c.phone)} target="_blank" rel="noopener noreferrer">{c.display}</a>
              </li>
            ))}
            <li>
              <span>E-mail</span>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
          </ul>
          <a className="footer-cta-btn" href={linkWhatsapp(whatsappContacts[0].phone)} target="_blank" rel="noopener noreferrer">
            <FaWhatsapp aria-hidden="true" /> Reservar pelo WhatsApp
          </a>
        </div>

        {/* ── Informações ── */}
        <div className="footer-info">
          <div className="footer-marca">
            <div className="footer-marca-logo">
              <img src="/logo-simbolo.png" alt="" width="142" height="115" />
              <strong>Paraíso Nativo</strong>
            </div>
            <p>
              Um lar na praia de Subaúma para cada hóspede se sentir em casa.
              Natureza preservada, pet friendly e a 500 m do mar.
            </p>
          </div>

          <nav className="footer-col" aria-label="Links rápidos">
            <h3>Navegue</h3>
            <ul>
              {navLinks.map((link) => (
                <li key={link.href}><a href={link.href} onClick={navegar}>{link.label}</a></li>
              ))}
            </ul>
          </nav>

          <div className="footer-col">
            <h3>Onde estamos</h3>
            <ul className="footer-local">
              {localizacao.map((item) => {
                const Icone = item.icone;
                return <li key={item.texto}><Icone aria-hidden="true" /> {item.texto}</li>;
              })}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} Paraíso Nativo. Todos os direitos reservados.</p>
          <a href={`mailto:${EMAIL}`}><FaEnvelope aria-hidden="true" /> {EMAIL}</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
