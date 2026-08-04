export function Pagination({
  page, size, total, onPageChange,
}: { page: number; size: number; total: number; onPageChange: (n: number) => void }) {
  const totalPages = Math.max(1, Math.ceil(total / size));
  const start = total === 0 ? 0 : page * size + 1;
  const end = Math.min(total, (page + 1) * size);
  return (
    <div className="p-3 border-t border-border-subtle flex justify-between items-center text-caption text-text-secondary">
      <span>{total === 0 ? "0 of 0" : `${start}–${end} of ${total}`}</span>
      <div className="flex items-center gap-1">
        <button
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="p-1 hover:bg-surface-container-low rounded border border-border-subtle bg-white disabled:opacity-50"
          aria-label="Previous page"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
        </button>
        <span className="px-2 font-label-md text-label-md text-text-primary">Page {page + 1} of {totalPages}</span>
        <button
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1 hover:bg-surface-container-low rounded border border-border-subtle bg-white disabled:opacity-50"
          aria-label="Next page"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </button>
      </div>
    </div>
  );
}
