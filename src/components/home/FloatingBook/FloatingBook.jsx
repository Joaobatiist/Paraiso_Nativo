import { useEffect, useState } from 'react';
import { FaCalendarAlt } from 'react-icons/fa';
import { supabase } from '../../../lib/supabase';
import './FloatingBook.css';

const FloatingBook = () => {
  // Some quando o rodapé aparece, para não cobrir o botão do WhatsApp e os contatos.
  const [rodapeVisivel, setRodapeVisivel] = useState(false);
  useEffect(() => {
    const rodape = document.getElementById('contact');
    if (!rodape) return undefined;
    const observer = new IntersectionObserver(([e]) => setRodapeVisivel(e.isIntersecting), { threshold: 0.05 });
    observer.observe(rodape);
    return () => observer.disconnect();
  }, []);

  const handleReservaClick = async (event) => {
    event.preventDefault();
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      window.location.href = '/dashboard?page=reservar';
      return;
    }
    window.location.href = '/login';
  };

  return (
    <a
      href="/login"
      className={`floating-book${rodapeVisivel ? ' is-hidden' : ''}`}
      aria-hidden={rodapeVisivel || undefined}
      tabIndex={rodapeVisivel ? -1 : undefined}
      aria-label="Reservar agora"
      onClick={handleReservaClick}
    >
      <FaCalendarAlt />
      <span>Reservar</span>
    </a>
  );
};

export default FloatingBook;
