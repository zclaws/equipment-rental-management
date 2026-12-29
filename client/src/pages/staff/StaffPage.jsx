import { useEffect, useRef, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

import StaffStatistics from "../../components/staff/StaffStatistics";
import StaffFilters from "../../components/staff/StaffFilters";
import StaffTable from "../../components/staff/StaffTable";
import StaffForm from "../../components/staff/StaffForm";
import StaffActionDialog from "../../components/staff/StaffActionDialog";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import OperationFeedback from "../../components/common/OperationFeedback";
import Pagination from "../../components/common/Pagination";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingState from "../../components/common/LoadingState";

import useAuth from "../../hooks/useAuth";

import {
  getStaff,
  updateStaffRole,
  updateStaffStatus,
  resetStaffPassword,
} from "../../services/staffApi";

import "./StaffPage.css";

export default function StaffPage() {
  const { user, refreshUser } = useAuth();

  const [staff, setStaff] = useState([]);

  // Search and filters.
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");

  // Sorting.
  const [sortBy, setSortBy] = useState("name");
  const [sortDescending, setSortDescending] = useState(false);

  // Pagination.
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Loading and error states.
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");

  // Refresh controls.
  const [refreshKey, setRefreshKey] = useState(0);

  // Staff form controls.
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  // Staff action controls.
  const [selectedAction, setSelectedAction] = useState(null);
  const [actionAccount, setActionAccount] = useState(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  const actionSubmittingRef = useRef(false);

  // Operation feedback.
  const [successMessage, setSuccessMessage] = useState("");
  const [warnings, setWarnings] = useState([]);

  // Load staff accounts.
  useEffect(() => {
    let cancelled = false;

    async function loadStaff() {
      try {
        const data = await getStaff();

        if (cancelled) return;

        setStaff(data);
        setHasLoaded(true);
        setError("");
      } catch (err) {
        if (cancelled) return;

        setError(err.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStaff();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Refresh staff accounts.
  function handleRefresh() {
    setLoading(true);
    setError("");
    setPage(1);

    setRefreshKey((previous) => previous + 1);
  }

  // Open the create staff form.
  function handleAddStaff() {
    setSuccessMessage("");
    setWarnings([]);
    setSelectedAccount(null);
    setShowStaffForm(true);
  }

  // Close the staff form.
  function handleCloseStaffForm() {
    setShowStaffForm(false);
    setSelectedAccount(null);
  }

  // Refresh after successfully saving an account.
  async function handleStaffSaved(savedAccount) {
    const message = selectedAccount
      ? `${savedAccount.fullName}'s information was updated successfully.`
      : `${savedAccount.fullName}'s account was created successfully.`;

    const isOwnAccount = savedAccount.id === user?.id;

    handleCloseStaffForm();
    setSuccessMessage(message);
    setWarnings([]);

    handleRefresh();

    // Synchronize the authenticated user's profile.
    if (isOwnAccount) {
      try {
        await refreshUser();
      } catch (error) {
        if (error.status !== 401) {
          setWarnings([
            "Your account was updated, but the profile display could not be refreshed. Please refresh the page.",
          ]);
        }
      }
    }
  }

  // Reset search and filters.
  function handleResetFilters() {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("active");
    setPage(1);
  }

  // Sorting.
  function handleSort(field) {
    if (sortBy === field) {
      setSortDescending((previous) => !previous);
    } else {
      setSortBy(field);
      setSortDescending(field === "lastLogin");
    }

    setPage(1);
  }

  function handlePageChange(newPage) {
    if (newPage < 1 || newPage > totalPages) {
      return;
    }

    setPage(newPage);
  }

  function handlePageSizeChange(newPageSize) {
    setPageSize(Number(newPageSize));
    setPage(1);
  }

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleRoleFilterChange(value) {
    setRoleFilter(value);
    setPage(1);
  }

  function handleStatusFilterChange(value) {
    setStatusFilter(value);
    setPage(1);
  }

  // Staff account actions.
  function handleSelectAction(account, action) {
    setSuccessMessage("");
    setWarnings([]);

    if (action === "edit") {
      setSelectedAccount(account);
      setShowStaffForm(true);
      return;
    }

    if (
      ![
        "changeRole",
        "resetPassword",
        "activate",
        "deactivate",
      ].includes(action)
    ) {
      return;
    }

    setActionError("");
    setActionAccount(account);
    setSelectedAction(action);
  }

  function handleCloseActionDialog() {
    if (actionSubmittingRef.current) {
      return;
    }

    setSelectedAction(null);
    setActionAccount(null);
    setActionError("");
  }

  async function handleConfirmAction(data = {}) {
    if (
      actionSubmittingRef.current ||
      !actionAccount ||
      !selectedAction
    ) {
      return;
    }

    actionSubmittingRef.current = true;
    setActionSubmitting(true);
    setActionError("");

    const accountId = actionAccount.id;
    const accountName = actionAccount.fullName;

    try {
      let message = "";

      switch (selectedAction) {
        case "changeRole":
          await updateStaffRole(accountId, data.role);

          message =
            `${accountName}'s role was changed to ${data.role}.`;

          break;

        case "resetPassword":
          await resetStaffPassword(
            accountId,
            data.newPassword
          );

          message =
            `${accountName}'s password was reset successfully.`;

          break;

        case "activate":
          await updateStaffStatus(accountId, true);

          message =
            `${accountName}'s account was activated successfully.`;

          break;

        case "deactivate":
          await updateStaffStatus(accountId, false);

          message =
            `${accountName}'s account was deactivated successfully.`;

          break;

        default:
          throw new Error("Invalid staff action.");
      }

      // Close the dialog after successful submission.

      setSelectedAction(null);
      setActionAccount(null);
      setActionError("");

      // Display feedback and refresh the directory.

      setSuccessMessage(message);
      handleRefresh();

    } catch (error) {
      setActionError(
        error.message || "Unable to complete staff action."
      );
    } finally {
      actionSubmittingRef.current = false;
      setActionSubmitting(false);
    }
  }

  // Staff statistics.
  const statistics = {
    totalStaff: staff.length,

    activeAccounts: staff.filter(
      (account) => account.isActive
    ).length,

    administrators: staff.filter(
      (account) => account.role === "Admin"
    ).length,

    inactiveAccounts: staff.filter(
      (account) => !account.isActive
    ).length,
  };

  // Filter staff accounts.
  const normalizedSearch = search.trim().toLowerCase();

  const filteredStaff = staff.filter((account) => {
    const matchesSearch =
      !normalizedSearch ||
      account.fullName
        ?.toLowerCase()
        .includes(normalizedSearch) ||
      account.username
        ?.toLowerCase()
        .includes(normalizedSearch);

    const matchesRole =
      roleFilter === "all" ||
      account.role === roleFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && account.isActive) ||
      (statusFilter === "inactive" && !account.isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });


  // Sort filtered staff accounts.
  const sortedStaff = [...filteredStaff].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "name":
        comparison = a.fullName.localeCompare(
          b.fullName,
          undefined,
          { sensitivity: "base" }
        );
        break;

      case "role":
        comparison = a.role.localeCompare(b.role);
        break;

      case "status":
        comparison =
          Number(b.isActive) - Number(a.isActive);
        break;

      case "lastLogin": {
        // Accounts that have never logged in remain last.
        if (!a.lastLoginAt && b.lastLoginAt) return 1;
        if (a.lastLoginAt && !b.lastLoginAt) return -1;

        const aTime = a.lastLoginAt
          ? new Date(a.lastLoginAt).getTime()
          : 0;

        const bTime = b.lastLoginAt
          ? new Date(b.lastLoginAt).getTime()
          : 0;

        comparison = aTime - bTime;
        break;
      }

      default:
        break;
    }

    if (comparison === 0) {
      return a.id - b.id;
    }

    return sortDescending
      ? -comparison
      : comparison;
  });

  // Pagination.
  const totalCount = sortedStaff.length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * pageSize;

  const paginatedStaff = sortedStaff.slice(
    startIndex,
    startIndex + pageSize
  );

  const isInitialLoading = !hasLoaded && loading;

  return (
    <div className="management-page">
      <header className="page-header">
        <div className="staff-page-heading">
          <h1>Staff</h1>

          <p>Manage staff accounts and permissions.</p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Refresh staff"
            title="Refresh staff"
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
              className={loading ? "is-spinning" : ""}
            />
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={handleAddStaff}
            disabled={loading || Boolean(error)}
          >
            <Plus size={18} aria-hidden="true" />

            Add Staff
          </button>
        </div>
      </header>
      <OperationFeedback
        message={successMessage}
        warnings={warnings}
        onDismissMessage={() => setSuccessMessage("")}
        onDismissWarnings={() => setWarnings([])}
      />

      {/* Initial page loading */}
      {isInitialLoading && (
        <LoadingState message="Loading staff accounts..." />
      )}

      {/* Page error */}
      <ErrorMessage
        message={error}
        onRetry={handleRefresh}
        loading={loading}
      />

      {hasLoaded && (
        <>
          <StaffStatistics statistics={statistics} />

          <section
            className="table-panel"
            aria-busy={loading}
          >
            <div className="table-panel-header">
              <div>
                <h2>Staff directory</h2>

                <p>View and manage staff accounts.</p>
              </div>

              <span className="panel-count">
                {filteredStaff.length}{" "}
                {filteredStaff.length === 1
                  ? "account"
                  : "accounts"}
              </span>
            </div>

            <StaffFilters
              search={search}
              setSearch={handleSearchChange}
              roleFilter={roleFilter}
              setRoleFilter={handleRoleFilterChange}
              statusFilter={statusFilter}
              setStatusFilter={handleStatusFilterChange}
              onReset={handleResetFilters}
            />

            {/* Staff directory */}
            <div
              className={`table-content ${loading || error ? "is-loading" : ""
                }`}
              inert={Boolean(loading || error)}
            >
              <StaffTable
                staff={paginatedStaff}
                totalStaff={statistics.totalStaff}
                sortBy={sortBy}
                sortDescending={sortDescending}
                onSort={handleSort}
                onReset={handleResetFilters}
                onSelectAction={handleSelectAction}
                search={search}
                roleFilter={roleFilter}
                statusFilter={statusFilter}
                onViewAll={() => handleStatusFilterChange("all")}
              />
              {totalCount > 0 && (
                <Pagination
                  page={currentPage}
                  pageSize={pageSize}
                  totalCount={totalCount}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  loading={loading}
                />
              )}
            </div>
          </section>
        </>
      )}

      {/* Create and edit staff form */}
      {showStaffForm && (
        <StaffForm
          account={selectedAccount}
          onClose={handleCloseStaffForm}
          onSuccess={handleStaffSaved}
        />
      )}

      {/* Change role and reset password */}

      {actionAccount &&
        (
          selectedAction === "changeRole" ||
          selectedAction === "resetPassword"
        ) && (
          <StaffActionDialog
            account={actionAccount}
            action={selectedAction}
            submitting={actionSubmitting}
            error={actionError}
            onConfirm={handleConfirmAction}
            onClose={handleCloseActionDialog}
          />
        )}

      {/* Deactivate account */}

      {actionAccount &&
        selectedAction === "deactivate" && (
          <ConfirmationDialog
            title="Deactivate account?"
            message={
              `Are you sure you want to deactivate ${actionAccount.fullName}'s account? ` +
              "The user will lose access to the system and existing login sessions will be invalidated. " +
              "Their account information will be preserved."
            }
            confirmLabel="Deactivate account"
            variant="danger"
            submitting={actionSubmitting}
            error={actionError}
            onConfirm={() => handleConfirmAction()}
            onClose={handleCloseActionDialog}
          />
        )}

      {/* Activate account */}

      {actionAccount &&
        selectedAction === "activate" && (
          <ConfirmationDialog
            title="Activate account?"
            message={
              `Are you sure you want to activate ${actionAccount.fullName}'s account? ` +
              "The user will regain access using their existing credentials and assigned permissions."
            }
            confirmLabel="Activate account"
            variant="default"
            submitting={actionSubmitting}
            error={actionError}
            onConfirm={() => handleConfirmAction()}
            onClose={handleCloseActionDialog}
          />
        )}
    </div>
  );
}