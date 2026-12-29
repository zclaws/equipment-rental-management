import { User, Users, SearchX } from "lucide-react";

import StaffActions from "./StaffActions";

import SortableTableHeader from "../common/SortableTableHeader";
import EmptyState from "../common/EmptyState";

import useAuth from "../../hooks/useAuth";

function formatLastLogin(value) {
  if (!value) {
    return "Never";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "America/Toronto",
  });
}

export default function StaffTable({
  staff,
  totalStaff,
  sortBy,
  sortDescending,
  onSort,
  onReset,
  onSelectAction,
  search,
  roleFilter,
  statusFilter,
  onViewAll,
}) {
  const { user } = useAuth();

  const hasFilters =
    search.trim() !== "" ||
    roleFilter !== "all" ||
    statusFilter !== "active";

  if (totalStaff === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No staff accounts yet"
        description="Add your first staff account to get started."
      />
    );
  }

  if (staff.length === 0 && !hasFilters) {
    return (
      <EmptyState
        icon={Users}
        title="No active staff accounts"
        description="There are currently no active staff accounts."
        action={
          <button
            type="button"
            className="clear-filters"
            onClick={onViewAll}
          >
            View all accounts
          </button>
        }
      />
    );
  }

  if (staff.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No matching accounts"
        description="Try adjusting your search or filters."
        action={
          <button
            type="button"
            className="clear-filters"
            onClick={onReset}
          >
            Clear filters
          </button>
        }
      />
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <SortableTableHeader
              label="Staff"
              field="name"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <SortableTableHeader
              label="Role"
              field="role"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <SortableTableHeader
              label="Status"
              field="status"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <SortableTableHeader
              label="Last Login"
              field="lastLogin"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <th scope="col">Actions</th>
          </tr>
        </thead>

        <tbody>
          {staff.map((account) => {
            const isCurrentUser = account.id === user?.id;

            return (
              <tr key={account.id}>
                <td>
                  <div
                    className={`table-identity staff-name-cell ${!account.isActive ? "inactive" : ""
                      }`}
                  >
                    <div className="table-identity-icon">
                      <User size={18} aria-hidden="true" />
                    </div>

                    <div className="table-identity-info">
                      <span className="table-identity-name staff-name">
                        {account.fullName}

                        {isCurrentUser && (
                          <span className="staff-current-user">
                            You
                          </span>
                        )}
                      </span>

                      <span className="table-identity-code staff-username">
                        @{account.username}
                      </span>
                    </div>
                  </div>
                </td>

                <td>
                  <span
                    className={`staff-role ${account.role.toLowerCase()}`}
                  >
                    {account.role}
                  </span>
                </td>

                <td>
                  <span
                    className={`status-badge with-dot ${account.isActive
                      ? "active"
                      : "inactive"
                      }`}
                  >
                    {account.isActive
                      ? "Active"
                      : "Inactive"}
                  </span>
                </td>

                <td>
                  <span
                    className={`staff-last-login ${!account.lastLoginAt
                      ? "staff-missing-value"
                      : ""
                      }`}
                  >
                    {formatLastLogin(account.lastLoginAt)}
                  </span>
                </td>
                <td>
                  <StaffActions
                    account={account}
                    isCurrentUser={isCurrentUser}
                    onSelectAction={(action) =>
                      onSelectAction(account, action)
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}