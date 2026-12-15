import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

/** Gera a sequência de páginas com reticências: 1 … 4 5 6 … 12 */
const buildPages = (page, totalPages) => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
};

/**
 * Controle de paginação. Só aparece quando há mais itens que o tamanho da página.
 * Recebe o objeto retornado por `usePagination` em `pagination`.
 */
const Pagination = ({ pagination, label = 'itens', standalone = false, onPageChange }) => {
  const { page, totalPages, total, from, to, isPaginated, setPage } = pagination;
  if (!isPaginated) return null;

  const goTo = (p) => {
    const next = Math.min(Math.max(p, 1), totalPages);
    if (next === page) return;
    setPage(next);
    onPageChange?.(next);
  };

  return (
    <nav className={`pagination${standalone ? ' is-standalone' : ''}`} aria-label="Paginação">
      <p className="pagination-info" aria-live="polite">
        Mostrando <strong>{from}–{to}</strong> de <strong>{total}</strong> {label}
      </p>
      <div className="pagination-pages">
        <button
          type="button"
          className="nav"
          onClick={() => goTo(page - 1)}
          disabled={page === 1}
          aria-label="Página anterior"
        >
          <FaChevronLeft /> <span className="nav-label">Anterior</span>
        </button>

        {buildPages(page, totalPages).map((p) =>
          typeof p === 'string' ? (
            <span key={p} className="pagination-ellipsis" aria-hidden="true">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className="page-num"
              onClick={() => goTo(p)}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Página ${p}`}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          className="nav"
          onClick={() => goTo(page + 1)}
          disabled={page === totalPages}
          aria-label="Próxima página"
        >
          <span className="nav-label">Próxima</span> <FaChevronRight />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
