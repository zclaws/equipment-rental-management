import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight
} from "lucide-react";

import Select from "./Select";
import "./Pagination.css";

const PAGE_SIZE_OPTIONS = [
  { value: "10", label: "10" },
  { value: "25", label: "25" },
  { value: "50", label: "50" }
];

function Pagination({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  loading = false
}) {
  const firstRecord =
    totalCount === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const lastRecord = Math.min(
    page * pageSize,
    totalCount
  );

  const hasPreviousPage = page > 1;
  const hasNextPage = page < totalPages;

  return (
    <div className="pagination">

      <div className="pagination-summary">
        Showing {firstRecord}–{lastRecord} of{" "}
        {totalCount} records
      </div>

      <div className="pagination-controls">

        {/* Page size */}
        <div className="pagination-page-size">
          <span>Rows per page</span>

          <Select
            className="pagination-select"
            aria-label="Rows per page"
            value={String(pageSize)}
            onValueChange={(value) =>
              onPageSizeChange(Number(value))
            }
            options={PAGE_SIZE_OPTIONS}
            disabled={loading}
          />
        </div>

        {/* Page navigation */}
        <nav
          className="pagination-navigation"
          aria-label="Table pagination"
        >
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={loading || !hasPreviousPage}
            title="First page"
            aria-label="First page"
          >
            <ChevronsLeft size={17} />
          </button>

          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={loading || !hasPreviousPage}
            title="Previous page"
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>

          <span
            className="pagination-page-number"
            aria-live="polite"
          >
            Page {totalCount === 0 ? 0 : page} of{" "}
            {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={loading || !hasNextPage}
            title="Next page"
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={loading || !hasNextPage}
            title="Last page"
            aria-label="Last page"
          >
            <ChevronsRight size={17} />
          </button>
        </nav>

      </div>
    </div>
  );
}

export default Pagination;