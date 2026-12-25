import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  User,
  Pencil,
  RefreshCw,
  ClipboardList,
  Package,
  CalendarClock,
  AlertTriangle,
  CalendarX
} from "lucide-react";

import {
  getCustomerById,
  getCustomerCurrentRental,
  getCustomerRentalHistory,
  getCustomerEligibility,
  updateCustomerStatus,
  deleteCustomer,
} from "../../services/customerApi";

import CustomerForm from "../../components/customers/CustomerForm";
import CustomerManagement from "../../components/customers/CustomerManagement";
import CustomerActionDialog from "../../components/customers/CustomerActionDialog";
import CustomerCurrentRental from "../../components/customers/CustomerCurrentRental";
import CustomerRentalHistory from "../../components/customers/CustomerRentalHistory";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingState from "../../components/common/LoadingState";

import "./CustomerDetailsPage.css";

import { formatPhone } from "../../utils/formatPhone";
import { formatDateTime } from "../../utils/formatDate";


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

  // Customer rental eligibility.

  const [eligibility, setEligibility] =
    useState(null);

  const [eligibilityLoading, setEligibilityLoading] =
    useState(true);

  const [eligibilityError, setEligibilityError] =
    useState("");

  const [eligibilityRefreshKey, setEligibilityRefreshKey] =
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

  // Load customer rental eligibility.

  useEffect(() => {
    let cancelled = false;

    async function loadEligibility() {
      setEligibilityLoading(true);
      setEligibilityError("");

      try {
        const data = await getCustomerEligibility(id);

        if (!cancelled) {
          setEligibility(data);
        }
      } catch (error) {
        if (!cancelled) {
          setEligibilityError(
            error.message ||
            "Failed to load customer eligibility."
          );
        }
      } finally {
        if (!cancelled) {
          setEligibilityLoading(false);
        }
      }
    }

    loadEligibility();

    return () => {
      cancelled = true;
    };
  }, [id, eligibilityRefreshKey]);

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

  // Refresh customer rental eligibility only.

  function handleEligibilityRefresh() {
    setEligibilityLoading(true);
    setEligibilityError("");

    setEligibilityRefreshKey(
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
    handleEligibilityRefresh();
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


  // Create a rental for the current customer.

  function handleCreateRental() {
    if (
      !currentCustomer ||
      !currentCustomer.isActive ||
      loading ||
      error ||
      currentRentalLoading ||
      currentRentalError ||
      currentRental ||
      eligibilityLoading ||
      eligibilityError ||
      eligibility?.canCreateRental !== true ||
      actionSubmitting
    ) {
      return;
    }

    navigate(
      `/rentals/create?customerId=${currentCustomer.id}`
    );
  }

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
        handleRefresh();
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
    historyLoading ||
    eligibilityLoading;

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
        value: currentRental?.borrowedItems ?? 0,
        icon: Package,
        variant: "borrowing",
      },
      {
        label: "Reserved items",
        value: currentRental?.validReservedItems ?? 0,
        icon: CalendarClock,
        variant: "reserved",
      },
      {
        label: "Overdue items",
        value: currentRental?.overdueItems ?? 0,
        icon: AlertTriangle,
        variant: "overdue",
      },
      {
        label: "Expired reservations",
        value: currentRental?.expiredItems ?? 0,
        icon: CalendarX,
        variant: "expired",
      },
    ]
    : [];

  return (
    <div className="management-page customer-details-page">

      {/* Back navigation */}

      <Link
        to="/customers"
        className="back-link"
      >
        <ArrowLeft size={17} aria-hidden="true" />

        Back to customers
      </Link>

      {/* Initial loading */}
      {isInitialLoading && (
        <LoadingState message="Loading customer details..." />
      )}

      {/* Customer details error */}
      <ErrorMessage
        message={error}
        onRetry={
          currentCustomer
            ? handleCustomerRefresh
            : handleRefresh
        }
        loading={loading}
      />

      {currentCustomer && (
        <>
          {/* Customer header */}

          <header className="details-header">

            <div className="details-heading">

              <div
                className={`details-icon ${!currentCustomer.isActive
                  ? "restricted"
                  : ""
                  }`}
              >
                <User size={34} aria-hidden="true" />
              </div>

              <div>
                <h1>{currentCustomer.fullName}</h1>

                <div className="details-meta">

                  <span>
                    {currentCustomer.customerCode}
                  </span>

                  <span
                    className="meta-dot"
                    aria-hidden="true"
                  />

                  <span
                    className={`status-badge with-dot ${currentCustomer.isActive
                      ? "active"
                      : "inactive"
                      }`}
                  >
                    {currentCustomer.isActive
                      ? "Eligible"
                      : "Restricted"}
                  </span>

                  <span
                    className={`status-badge with-dot ${currentCustomer.rentalActivity.toLowerCase()}`}
                  >
                    {currentCustomer.rentalActivity}
                  </span>

                </div>
              </div>

            </div>

            {/* Header actions */}

            <div className="details-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={handleRefresh}
                disabled={isRefreshing || actionSubmitting}
                aria-label="Refresh customer details"
                title="Refresh customer details"
              >
                <RefreshCw
                  size={18}
                  className={
                    isRefreshing
                      ? "is-spinning"
                      : ""
                  }
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className="primary-button"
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
            className="stats-grid customer-details-statistics"
            aria-label="Customer rental statistics"
            aria-busy={loading || currentRentalLoading}
          >
            {statistics.map(
              ({ label, value, icon: Icon, variant }) => (
                <div
                  className="stat-card"
                  key={label}
                >
                  <div className="stat-header">
                    <span>{label}</span>

                    <div
                      className={`stat-icon ${variant}`}
                    >
                      <Icon size={22} aria-hidden="true" />
                    </div>
                  </div>

                  <span className="stat-number">
                    {label !== "Total rentals" &&
                      currentRentalError
                      ? "—"
                      : label !== "Total rentals" &&
                        currentRentalLoading &&
                        !currentRental
                        ? "—"
                        : value ?? 0}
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
            eligibility={
              eligibilityLoading ||
                eligibilityError ||
                loading ||
                error ||
                actionSubmitting ||
                !currentCustomer.isActive
                ? null
                : eligibility
            }
            onCreateRental={handleCreateRental}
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

          <section className="information-panel">
            <div className="information-panel-header">
              <h2>Customer information</h2>
              <p>
                Personal details and contact information.
              </p>
            </div>

            <dl className="information-grid">

              <div className="information-field">
                <dt>First name</dt>
                <dd>{currentCustomer.firstName}</dd>
              </div>

              <div className="information-field">
                <dt>Last name</dt>
                <dd>{currentCustomer.lastName}</dd>
              </div>

              <div className="information-field">
                <dt>Customer code</dt>
                <dd>{currentCustomer.customerCode}</dd>
              </div>

              <div className="information-field">
                <dt>Email address</dt>
                <dd>{currentCustomer.email || "—"}</dd>
              </div>

              <div className="information-field">
                <dt>Phone number</dt>
                <dd>
                  {formatPhone(currentCustomer.phone)}
                </dd>
              </div>

              <div className="information-field">
                <dt>Account status</dt>

                <dd>
                  {currentCustomer.isActive
                    ? "Eligible"
                    : "Restricted"}
                </dd>
              </div>

              <div className="information-field">
                <dt>Created at</dt>

                <dd>
                  {formatDateTime(currentCustomer.createdAt)}
                </dd>
              </div>

              <div className="information-field">
                <dt>Last updated</dt>

                <dd>
                  {formatDateTime(currentCustomer.updatedAt)}
                </dd>
              </div>

              <div className="information-field full-width">
                <dt>Notes</dt>

                <dd className="information-description">
                  {currentCustomer.notes || "No notes provided."}
                </dd>
              </div>

            </dl>

          </section>

          {/* Customer management */}

          <CustomerManagement
            customer={currentCustomer}
            eligibility={eligibility}
            eligibilityLoading={eligibilityLoading}
            eligibilityError={eligibilityError}
            onRetryEligibility={handleEligibilityRefresh}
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
