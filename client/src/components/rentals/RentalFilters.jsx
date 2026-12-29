import { Search, X } from "lucide-react";
import Select from "../common/Select";

export default function RentalFilters({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  rentalActivityFilter,
  setRentalActivityFilter,
  paymentStatusFilter,
  setPaymentStatusFilter,
  onReset,
}) {
  const hasFilters =
    search !== "" ||
    statusFilter !== "Active" ||
    rentalActivityFilter !== "all" ||
    paymentStatusFilter !== "all";

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "Active", label: "Active" },
    { value: "Completed", label: "Completed" },
    { value: "Cancelled", label: "Cancelled" },
  ];

  const rentalActivityOptions = [
    { value: "all", label: "All activities" },
    { value: "Overdue", label: "Overdue" },
    { value: "Expired", label: "Expired" },
    { value: "Borrowing", label: "Borrowing" },
    { value: "Reserved", label: "Reserved" },
    { value: "None", label: "None" },
  ];

  const paymentStatusOptions = [
    { value: "all", label: "All payments" },
    { value: "Unpaid", label: "Unpaid" },
    { value: "PartiallyPaid", label: "Partially Paid" },
    { value: "Paid", label: "Paid" },
    { value: "Overpaid", label: "Overpaid" },
    { value: "NotRequired", label: "Not Required" },
  ];

  return (
    <div className="filter-bar">

      {/* Search */}
      <div className="filter-search">
        <Search size={18} aria-hidden="true" />

        <input
          type="search"
          placeholder="Search rentals..."
          aria-label="Search rentals"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      {/* Rental status */}
      <Select
        className="filter-select"
        aria-label="Filter by rental status"
        value={statusFilter}
        onValueChange={setStatusFilter}
        options={statusOptions}
      />

      {/* Rental activity */}
      <Select
        className="filter-select"
        aria-label="Filter by rental activity"
        value={rentalActivityFilter}
        onValueChange={setRentalActivityFilter}
        options={rentalActivityOptions}
      />

      {/* Payment status */}
      <Select
        className="filter-select"
        aria-label="Filter by payment status"
        value={paymentStatusFilter}
        onValueChange={setPaymentStatusFilter}
        options={paymentStatusOptions}
      />

      {hasFilters && (
        <button
          type="button"
          className="clear-filters"
          onClick={onReset}
        >
          <X size={16} aria-hidden="true" />
          Clear
        </button>
      )}

    </div>
  );
}