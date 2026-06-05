import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { PaginationMeta } from '@/shared/types/pagination';
import { Button } from '@/shared/ui/button';

import './pagination.css';

interface PaginationProps {
  meta?: PaginationMeta;
  loading?: boolean;
  onPageChange: (page: number) => void;
  page?: number;
  totalPages?: number;
  total?: number;
}

export function Pagination({
  meta,
  loading = false,
  onPageChange,
  page,
  totalPages,
  total
}: PaginationProps): React.JSX.Element | null {
  const resolvedMeta =
    meta ??
    (page !== undefined && totalPages !== undefined
      ? {
          page,
          totalPages,
          total: total ?? 0,
          limit: 0
        }
      : undefined);

  if (!resolvedMeta || resolvedMeta.totalPages <= 1) {
    return null;
  }

  const canPrev = resolvedMeta.page > 1;
  const canNext = resolvedMeta.page < resolvedMeta.totalPages;

  return (
    <div className="pagination-v2" role="navigation" aria-label="Paginacao">
      <p className="pagination-v2-info">
        {resolvedMeta.total.toLocaleString('pt-BR')} registros • Pagina {resolvedMeta.page} de {resolvedMeta.totalPages}
      </p>

      <div className="pagination-v2-controls">
        <Button variant="secondary" size="sm" disabled={!canPrev || loading} onClick={() => onPageChange(resolvedMeta.page - 1)}>
          <ChevronLeft size={14} />
          Anterior
        </Button>

        <span className="pagination-v2-current">{resolvedMeta.page}</span>

        <Button variant="secondary" size="sm" disabled={!canNext || loading} onClick={() => onPageChange(resolvedMeta.page + 1)}>
          Proxima
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
}
