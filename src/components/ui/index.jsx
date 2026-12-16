import { FaSearch, FaTimes, FaExclamationCircle, FaCheckCircle, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';
import { getStatusInfo } from '@utils/status';

export { default as Pagination } from './Pagination';
export { default as Modal } from './Modal';

/* ── Cabeçalho de página: título, descrição e ações ── */
export const PageHeader = ({ title, description, children }) => (
  <div className="page-header">
    <div className="page-header-text">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {children && <div className="page-header-actions">{children}</div>}
  </div>
);

/* ── Badge de status (reserva, pagamento, acomodação, cargo) ── */
export const StatusBadge = ({ status, kind = 'reserva' }) => {
  const { label, tone } = getStatusInfo(status, kind);
  return <span className={`badge badge-${tone}`}>{label}</span>;
};

/* ── Estado vazio ── */
export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="empty">
    {Icon && <span className="empty-icon" aria-hidden="true"><Icon /></span>}
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {action}
  </div>
);

/* ── Alerta em linha ── */
const ALERT_ICONS = {
  danger: FaExclamationCircle,
  success: FaCheckCircle,
  warning: FaExclamationTriangle,
  info: FaInfoCircle,
};
export const Alert = ({ tone = 'info', title, children }) => {
  const Icon = ALERT_ICONS[tone];
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon aria-hidden="true" />
      <div>
        {title && <strong>{title}</strong>}
        {children && (title ? <p>{children}</p> : children)}
      </div>
    </div>
  );
};

/* ── Campo de busca ── */
export const SearchInput = ({ value, onChange, placeholder = 'Buscar…', label = 'Buscar' }) => (
  <div className="search">
    <FaSearch aria-hidden="true" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
    />
    {value && (
      <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Limpar busca">
        <FaTimes size={11} />
      </button>
    )}
  </div>
);

/* ── Filtro segmentado com contadores ── */
export const FilterTabs = ({ options, value, onChange, label = 'Filtrar' }) => (
  <div className="segmented" role="group" aria-label={label}>
    {options.map((opt) => (
      <button
        key={opt.value}
        type="button"
        aria-pressed={value === opt.value}
        onClick={() => onChange(opt.value)}
      >
        {opt.label}
        {opt.count != null && <span className="count">{opt.count}</span>}
      </button>
    ))}
  </div>
);

/* ── Linhas-esqueleto para tabelas durante o carregamento ── */
export const TableSkeleton = ({ rows = 5, cols = 5 }) => (
  <div className="table-wrap" aria-busy="true" aria-label="Carregando">
    <table className="table">
      <tbody>
        {Array.from({ length: rows }).map((_, r) => (
          <tr key={r}>
            {Array.from({ length: cols }).map((__, c) => (
              <td key={c}>
                <span className="skeleton" style={{ height: 12, width: c === 0 ? '70%' : '50%' }} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/* ── Campo de formulário com label, ícone, dica e erro ── */
export const FormField = ({ label, required, hint, error, icon: Icon, end, className = '', children, htmlFor }) => (
  <div className={`field${error ? ' is-invalid' : ''} ${className}`.trim()}>
    {label && (
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="req" aria-hidden="true">*</span>}
      </label>
    )}
    <div className="input-wrap">
      {Icon && <Icon className="input-icon" aria-hidden="true" />}
      {children}
      {end && <span className="input-end">{end}</span>}
    </div>
    {error ? (
      <span className="field-error" role="alert"><FaExclamationCircle aria-hidden="true" />{error}</span>
    ) : hint ? (
      <span className="field-hint">{hint}</span>
    ) : null}
  </div>
);

/* ── Lista de detalhes (rótulo / valor) ── */
export const DetailList = ({ items }) => (
  <dl className="detail-list">
    {items.filter(Boolean).map(({ label, value, full }) => (
      <div key={label} className={full ? 'span-all' : undefined}>
        <dt>{label}</dt>
        <dd>{value ?? '—'}</dd>
      </div>
    ))}
  </dl>
);
