import { useCallback, useMemo, useRef, useState } from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes, FaExclamationTriangle } from 'react-icons/fa';
import { FeedbackContext } from './feedbackContext';
import Modal from './Modal';

const TOAST_ICONS = {
  success: FaCheckCircle,
  error: FaExclamationCircle,
  info: FaInfoCircle,
};

const TOAST_DURATION = 4500;

/**
 * Provedor global de feedback: toasts (notificações rápidas) e diálogo de confirmação.
 * Use com os hooks `useToast()` e `useConfirm()`.
 */
const FeedbackProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((type, message) => {
    idRef.current += 1;
    const id = idRef.current;
    setToasts((list) => [...list.slice(-3), { id, type, message }]);
    window.setTimeout(() => dismiss(id), TOAST_DURATION);
  }, [dismiss]);

  const confirm = useCallback((options) => new Promise((resolve) => {
    setDialog({ ...options, resolve });
  }), []);

  const closeDialog = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const value = useMemo(() => ({
    toast: {
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    },
    confirm,
  }), [push, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = TOAST_ICONS[t.type] || FaInfoCircle;
          return (
            <div key={t.id} className={`toast toast-${t.type}`}>
              <Icon aria-hidden="true" />
              <span className="toast-msg">{t.message}</span>
              <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Fechar aviso">
                <FaTimes size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {dialog && (
        <Modal
          size="sm"
          title={dialog.title || 'Confirmar ação'}
          icon={dialog.tone === 'danger' ? FaExclamationTriangle : FaInfoCircle}
          tone={dialog.tone === 'danger' ? 'danger' : undefined}
          onClose={() => closeDialog(false)}
          footer={(
            <>
              <button type="button" className="btn btn-secondary" onClick={() => closeDialog(false)}>
                {dialog.cancelLabel || 'Voltar'}
              </button>
              <button
                type="button"
                className={`btn ${dialog.tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => closeDialog(true)}
                autoFocus
              >
                {dialog.confirmLabel || 'Confirmar'}
              </button>
            </>
          )}
        >
          <p className="text-muted">{dialog.message}</p>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
};

export default FeedbackProvider;
