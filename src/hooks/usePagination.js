import { useMemo, useState } from 'react';

export const PAGE_SIZE = 10;

/**
 * Paginação no cliente.
 * - `items`: lista completa (já filtrada).
 * - `resetKey`: quando muda (ex.: termo de busca ou filtro), volta para a página 1.
 * A página nunca passa do total, mesmo quando a lista diminui.
 */
export function usePagination(items = [], { pageSize = PAGE_SIZE, resetKey = '' } = {}) {
  const [state, setState] = useState({ key: resetKey, page: 1 });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requested = state.key === resetKey ? state.page : 1;
  const page = Math.min(Math.max(requested, 1), totalPages);

  const start = (page - 1) * pageSize;
  const pageItems = useMemo(
    () => items.slice(start, start + pageSize),
    [items, start, pageSize],
  );

  const setPage = (next) => setState({ key: resetKey, page: next });

  return {
    page,
    setPage,
    pageSize,
    total,
    totalPages,
    pageItems,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
    isPaginated: total > pageSize,
  };
}
