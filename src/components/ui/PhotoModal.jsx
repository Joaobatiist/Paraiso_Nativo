import { useEffect, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';
import './photoModal.css';

/**
 * Visualizador de fotos em tela cheia.
 * Fecha com Esc, clique fora ou no X; navega com as setas do teclado.
 * `onIndexChange(i)` avisa qual foto está aberta (para sincronizar com a galeria de origem).
 */
const PhotoModal = ({ fotos, nome, initialIndex = 0, onClose, onIndexChange }) => {
  const [idx, setIdx] = useState(initialIndex);
  const onCloseRef = useRef(onClose);
  const onIndexChangeRef = useRef(onIndexChange);
  useEffect(() => {
    onCloseRef.current = onClose;
    onIndexChangeRef.current = onIndexChange;
  });

  const total = fotos.length;
  const prev = () => setIdx((i) => (i - 1 + total) % total);
  const next = () => setIdx((i) => (i + 1) % total);

  useEffect(() => { onIndexChangeRef.current?.(idx); }, [idx]);

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflowAnterior; };
  }, []);

  useEffect(() => {
    const handle = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + total) % total);
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % total);
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [total]);

  return (
    <div className="photo-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Fotos de ${nome}`}>
      <button type="button" className="photo-modal-close" onClick={onClose} aria-label="Fechar"><FaTimes /></button>
      <div className="photo-modal" onClick={(e) => e.stopPropagation()}>
        <img src={fotos[idx]} alt={`${nome} — foto ${idx + 1} de ${total}`} />
        {total > 1 && (
          <>
            <button type="button" className="photo-modal-nav left" onClick={prev} aria-label="Foto anterior"><FaChevronLeft /></button>
            <button type="button" className="photo-modal-nav right" onClick={next} aria-label="Próxima foto"><FaChevronRight /></button>
          </>
        )}
      </div>
      <div className="photo-modal-counter">{idx + 1} / {total}</div>
    </div>
  );
};

export default PhotoModal;
