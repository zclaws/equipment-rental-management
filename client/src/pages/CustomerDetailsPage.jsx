import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  User,
  Pencil,
  RefreshCw,
  AlertCircle,
  ClipboardList,
  Package,
  CalendarClock,
  AlertTriangle,
} from "lucide-react";

import {
  getCustomerById,
  getCustomerCurrentRental,
  getCustomerRentalHistory,
  updateCustomerStatus,
  deleteCustomer,
} from "../services/customerApi";

import CustomerForm from "../components/customers/CustomerForm";
import CustomerManagement from "../components/customers/CustomerManagement";
import CustomerActionDialog from "../components/customers/CustomerActionDialog";
import CustomerCurrentRental from "../components/customers/CustomerCurrentRental";
import CustomerRentalHistory from "../components/customers/CustomerRentalHistory";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import "./CustomersPage.css";
import "./CustomerDetailsPage.css";

function formatPhone(phone) {
  if (!phone) {
    return "—";
  }

  if (/^\+1\d{10}$/.test(phone)) {
    const digits = phone.slice(2);

    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return phone;
}

function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function CustomerDetailsPage() {
  const { id } = useParams();

  return <CustomerDetailsContent key={id} id={id} />;
}

function CustomerDetailsContent({ id }) {
  const navigate = useNavigate();

  // Customer details.

  const [customer, setCustomer] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Current rental.

  const [currentRental, setCurrentRental] = useState(null);

  const [currentRentalLoading, setCurrentRentalLoading] =
    useState(true);

  const [currentRentalError, setCurrentRentalError] =
    useState("");

  const [currentRentalRefreshKey, setCurrentRentalRefreshKey] =
    useState(0);

  // Rental history.

  const [rentalHistory, setRentalHistory] = useState([]);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyHasLoaded, setHistoryHasLoaded] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Rental history sorting.

  const [historySortBy, setHistorySortBy] =
    useState("rentalId");

  const [historySortDescending, setHistorySortDescending] =
    useState(true);

  // Rental history pagination.

  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });

  // Customer edit form and management actions.

  const [showCustomerForm, setShowCustomerForm] =
    useState(false);

  const [selectedAction, setSelectedAction] = useState(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  // Load customer details.

  useEffect(() => {
    let cancelled = false;

    async function loadCustomer() {
      setLoading(true);
      setError("");

      try {
        const data = await getCustomerById(id);

        if (!cancelled) {
          setCustomer(data);
        }
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCustomer();

    return () => {
      cancelled = true;
    };
  }, [id, refreshKey]);

  // Load current rental.

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentRental() {
      setCurrentRentalLoading(true);
      setCurrentRentalError("");

      try {
        const data = await getCustomerCurrentRental(id);

        if (!cancelled) {
          setCurrentRental(data.rental ?? null);
        }
      } catch (error) {
        if (!cancelled) {
          setCurrentRentalError(error.message);
        }
      } finally {
        if (!cancelled) {
          setCurrentRentalLoading(false);
        }
      }
    }

    loadCurrentRental();

    return () => {
      cancelled = true;
    };
  }, [id, currentRentalRefreshKey]);

  // Load paginated rental history.

  useEffect(() => {
    let cancelled = false;

    async function loadRentalHistory() {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const data = await getCustomerRentalHistory(id, {
          page: historyPage,
          pageSize: historyPageSize,
          sortBy: historySortBy,
          sortDescending: historySortDescending,
        });

        if (!cancelled) {
          setRentalHistory(data.items);

          setHistoryPagination({
            page: data.page,
            pageSize: data.pageSize,
            totalCount: data.totalCount,
            totalPages: data.totalPages,
          });

          setHistoryHasLoaded(true);

          // Synchronize the requested page if the
          // backend clamps an out-of-range page.

          if (data.page !== historyPage) {
            setHistoryPage(data.page);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setHistoryError(error.message);
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    }

    loadRentalHistory();

    return () => {
      cancelled = true;
    };
  }, [
    id,
    historyPage,
    historyPageSize,
    historySortBy,
    historySortDescending,
    historyRefreshKey,
  ]);

  // Refresh customer details only.

  function handleCustomerRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  // Refresh current rental only.

  function handleCurrentRentalRefresh() {
    setCurrentRentalLoading(true);
    setCurrentRentalError("");

    setCurrentRentalRefreshKey(
      (previous) => previous + 1
    );
  }

  // Prepare a new rental history request.

  function prepareHistoryRequest() {
    setHistoryLoading(true);
    setHistoryError("");
  }

  // Refresh rental history only.

  function handleHistoryRefresh() {
    prepareHistoryRequest();

    setHistoryRefreshKey(
      (previous) => previous + 1
    );
  }

  // Refresh all customer details sections.

  function handleRefresh() {
    handleCustomerRefresh();
    handleCurrentRentalRefresh();
    handleHistoryRefresh();
  }

  // Change rental history sorting.

  function handleHistorySort(field) {
    if (historyLoading) {
      return;
    }

    prepareHistoryRequest();
    setHistoryPage(1);

    if (historySortBy === field) {
      setHistorySortDescending(
        (previous) => !previous
      );
    } else {
      setHistorySortBy(field);

      // Status defaults to ascending.
      // All other columns default to descending.

      setHistorySortDescending(field !== "status");
    }
  }

  // Change rental history page.

  function handleHistoryPageChange(nextPage) {
    if (
      historyLoading ||
      nextPage === historyPage ||
      nextPage < 1 ||
      nextPage > historyPagination.totalPages
    ) {
      return;
    }

    prepareHistoryRequest();
    setHistoryPage(nextPage);
  }

  // Change rental history page size.

  function handleHistoryPageSizeChange(nextPageSize) {
    const newPageSize = Number(nextPageSize);

    if (
      historyLoading ||
      newPageSize === historyPageSize ||
      ![10, 25, 50].includes(newPageSize)
    ) {
      return;
    }

    prepareHistoryRequest();

    setHistoryPageSize(newPageSize);
    setHistoryPage(1);
  }

  // Handle successful customer update.

  function handleCustomerSaved() {
    setShowCustomerForm(false);
    handleCustomerRefresh();
  }

  // Current customer.

  const currentCustomer = customer;

  // Open customer action confirmation.

  function handleOpenAction(action) {
    if (
      !currentCustomer ||
      loading ||
      error ||
      actionSubmitting
    ) {
      return;
    }

    setActionError("");
    setSelectedAction(action);
  }

  // Close customer action confirmation.

  function handleCloseAction() {
    if (actionSubmitting) {
      return;
    }

    setSelectedAction(null);
    setActionError("");
  }

  // Execute confirmed customer action.

  async function handleConfirmAction() {
    if (
      !currentCustomer ||
      !selectedAction ||
      actionSubmitting
    ) {
      return;
    }

    setActionSubmitting(true);
    setActionError("");

    try {
      switch (selectedAction) {
        case "restrict":
          await updateCustomerStatus(
            currentCustomer.id,
            false
          );
          break;

        case "reactivate":
          await updateCustomerStatus(
            currentCustomer.id,
            true
          );
          break;

        case "delete":
          await deleteCustomer(currentCustomer.id);
          break;

        default:
          throw new Error("Invalid customer action.");
      }

      setSelectedAction(null);

      if (selectedAction === "delete") {
        navigate("/customers", { replace: true });
      } else {
        handleCustomerRefresh();
      }
    } catch (error) {
      setActionError(error.message);
    } finally {
      setActionSubmitting(false);
    }
  }

  // Loading states.

  const isInitialLoading = loading && !currentCustomer;

  const isRefreshing =
    loading ||
    currentRentalLoading ||
    historyLoading;

  // Customer rental statistics.

  const statistics = currentCustomer
    ? [
        {
          label: "Total rentals",
          value: currentCustomer.totalRentals,
          icon: ClipboardList,
          variant: "total",
        },
        {
          label: "Borrowed items",
          value: currentCustomer.activeItems,
          icon: Package,
          variant: "borrowing",
        },
        {
          label: "Reserved items",
          value: currentCustomer.reservedItems,
          icon: CalendarClock,
          variant: "reserved",
        },
        {
          label: "Overdue items",
          value: currentCustomer.overdueItems,
          icon: AlertTriangle,
          variant: "overdue",
        },
      ]
    : [];

  return (
    <div className="equipment-details-page customer-details-page">

      {/* Back navigation */}

      <Link
        to="/customers"
        className="equipment-back-link"
      >
        <ArrowLeft size={17} aria-hidden="true" />

        Back to customers
      </Link>

      {/* Initial loading */}

      {isInitialLoading && (
        <div className="customer-loading" role="status">
          <RefreshCw
            size={24}
            className="equipment-refresh-spinning"
            aria-hidden="true"
          />

          <p>Loading customer details...</p>
        </div>
      )}

      {/* Customer details error */}

      {error && (
        <div className="customer-error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />

          <span>{error}</span>

          <button
            type="button"
            onClick={
              currentCustomer
                ? handleCustomerRefresh
                : handleRefresh
            }
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      {currentCustomer && (
        <>
          {/* Customer header */}

          <header className="equipment-details-header">

            <div className="equipment-details-heading">

              <div
                className={`equipment-details-icon ${
                  !currentCustomer.isActive
                    ? "restricted"
                    : ""
                }`}
              >
                <User size={34} aria-hidden="true" />
              </div>

              <div>
                <h1>{currentCustomer.fullName}</h1>

                <div className="equipment-details-meta">

                  <span>
                    {currentCustomer.customerCode}
                  </span>

                  <span
                    className="equipment-meta-dot"
                    aria-hidden="true"
                  />

                  <span
                    className={`customer-status-badge ${
                      currentCustomer.isActive
                        ? "active"
                        : "inactive"
                    }`}
                  >
                    {currentCustomer.isActive
                      ? "Eligible"
                      : "Restricted"}
                  </span>

                  <span
                    className={`customer-activity-badge ${currentCustomer.rentalActivity.toLowerCase()}`}
                  >
                    {currentCustomer.rentalActivity}
                  </span>

                </div>
              </div>

            </div>

            {/* Header actions */}

            <div className="equipment-details-actions">

              <button
                type="button"
                className="customer-refresh-button"
                onClick={handleRefresh}
                disabled={isRefreshing || actionSubmitting}
                aria-label="Refresh customer details"
                title="Refresh customer details"
              >
                <RefreshCw
                  size={18}
                  className={
                    isRefreshing
                      ? "equipment-refresh-spinning"
                      : ""
                  }
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className="customer-add-button"
                onClick={() => setShowCustomerForm(true)}
                disabled={
                  loading ||
                  Boolean(error) ||
                  actionSubmitting
                }
              >
                <Pencil size={16} aria-hidden="true" />

                Edit Customer
              </button>

            </div>

          </header>

          {/* Customer rental statistics */}

          <section
            className="equipment-statistics"
            aria-label="Customer rental statistics"
            aria-busy={loading}
          >
            {statistics.map(
              ({ label, value, icon: Icon, variant }) => (
                <div
                  className="equipment-stat-card"
                  key={label}
                >
                  <div className="equipment-stat-header">
                    <span>{label}</span>

                    <div
                      className={`equipment-stat-icon customer-stat-icon ${variant}`}
                    >
                      <Icon size={22} aria-hidden="true" />
                    </div>
                  </div>

                  <span className="equipment-stat-number">
                    {value ?? 0}
                  </span>
                </div>
              )
            )}
          </section>

          {/* Current rental */}

          <CustomerCurrentRental
            rental={currentRental}
            loading={currentRentalLoading}
            error={currentRentalError}
            onRetry={handleCurrentRentalRefresh}
          />

          {/* Rental history */}

          <CustomerRentalHistory
            rentals={rentalHistory}
            totalCount={historyPagination.totalCount}
            totalPages={historyPagination.totalPages}
            page={historyPagination.page}
            pageSize={historyPagination.pageSize}
            sortBy={historySortBy}
            sortDescending={historySortDescending}
            loading={historyLoading}
            hasLoaded={historyHasLoaded}
            error={historyError}
            onSort={handleHistorySort}
            onPageChange={handleHistoryPageChange}
            onPageSizeChange={handleHistoryPageSizeChange}
            onRetry={handleHistoryRefresh}
          />

          {/* Customer information */}

          <section className="equipment-information-panel">

            <div className="equipment-information-header">
              <h2>Customer information</h2>

              <p>
                Personal details and contact information.
              </p>
            </div>

            <dl className="equipment-information-grid">

              <div className="equipment-information-field">
                <dt>First name</dt>
                <dd>{currentCustomer.firstName}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Last name</dt>
                <dd>{currentCustomer.lastName}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Customer code</dt>
                <dd>{currentCustomer.customerCode}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Email address</dt>
                <dd>{currentCustomer.email || "—"}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Phone number</dt>
                <dd>
                  {formatPhone(currentCustomer.phone)}
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Rental eligibility</dt>

                <dd>
                  {currentCustomer.isActive
                    ? "Eligible"
                    : "Restricted"}
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Created at</dt>

                <dd>
                  {formatDateTime(currentCustomer.createdAt)}
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Last updated</dt>

                <dd>
                  {formatDateTime(currentCustomer.updatedAt)}
                </dd>
              </div>

              <div className="equipment-information-field full-width">
                <dt>Notes</dt>

                <dd className="equipment-description">
                  {currentCustomer.notes || "No notes provided."}
                </dd>
              </div>

            </dl>

          </section>

          {/* Customer management */}

          <CustomerManagement
            customer={currentCustomer}
            onRestrict={() => handleOpenAction("restrict")}
            onReactivate={() => handleOpenAction("reactivate")}
            onDelete={() => handleOpenAction("delete")}
            disabled={
              loading ||
              Boolean(error) ||
              actionSubmitting
            }
          />
        </>
      )}

      {/* Edit customer form */}

      {showCustomerForm && currentCustomer && (
        <CustomerForm
          key={currentCustomer.id}
          customer={currentCustomer}
          onClose={() => setShowCustomerForm(false)}
          onSuccess={handleCustomerSaved}
        />
      )}

      {/* Customer action confirmation */}

      {selectedAction && currentCustomer && (
        <CustomerActionDialog
          customer={currentCustomer}
          action={selectedAction}
          submitting={actionSubmitting}
          error={actionError}
          onConfirm={handleConfirmAction}
          onClose={handleCloseAction}
        />
      )}
    </div>
  );
}

export default CustomerDetailsPage;
