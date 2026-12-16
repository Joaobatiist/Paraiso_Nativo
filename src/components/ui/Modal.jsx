import { useEffect, useId, useRef, useState } from 'react';
import { FaTimes } from 'react-icons/fa';

/**
 * Modal acessível: fecha com Esc e clique fora, trava o scroll da página,
 * move o foco para dentro e devolve ao elemento anterior ao fechar.
 */
const Modal = ({
  onClose,
  title,
  subtitle,
  icon: Icon,
  tone,
  size,
  footer,
  children,
  closeOnBackdrop = true,
  busy = false,
}) => {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  // Capturado no render, antes de qualquer autoFocus interno.
  const [previouslyFocused] = useState(() => document.activeElement);

  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const firstField = dialogRef.current?.querySelector(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    );
    if (!dialogRef.current?.contains(document.activeElement)) {
      (firstField || dialogRef.current)?.focus();
    }

    const onKey = (e) => {
      if (e.key === 'Escape' && !busyRef.current) onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [previouslyFocused]);

  const handleBackdrop = (e) => {
    if (closeOnBackdrop && !busy && e.target === e.currentTarget) onClose?.();
  };

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <div
        ref={dialogRef}
        className={`modal${size ? ` modal-${size}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="modal-header">
          {Icon && (
            <span className={`modal-header-icon${tone ? ` tone-${tone}` : ''}`} aria-hidden="true">
              <Icon />
            </span>
          )}
          <div className="modal-title-wrap">
            <h2 id={titleId} className="modal-title">{title}</h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="btn btn-icon modal-close"
            onClick={onClose}
            disabled={busy}
            aria-label="Fechar"
          >
            <FaTimes />
          </button>
        </header>

        <div className="modal-body">{children}</div>

        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>
  );
};

export default Modal;
