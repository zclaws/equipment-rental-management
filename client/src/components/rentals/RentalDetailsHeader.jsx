import {
  ArrowLeft,
  RefreshCw,
  Plus,
  XCircle,
  ClipboardList,
} from "lucide-react";

import { Link } from "react-router-dom";

import RentalStatusBadge from "./RentalStatusBadge";
import RentalActivityBadge from "./RentalActivityBadge";

import {
  getRentalActivity,
  canCancelEntireRental,
  formatRentalTimestamp,
} from "../../utils/rentalUtils";

export default function RentalDetailsHeader({
  rental,
  refreshing = false,
  disabled = false,
  onRefresh,
  onAddItems,
  onCancelRental,
}) {
  const isActive = rental.status === "Active";

  const canAddItems =
    isActive &&
    rental.eligibility?.canAddItems === true;

  const canCancel = canCancelEntireRental(rental);

  const activity = getRentalActivity(rental);

  return (
    <div className="rental-details-header">
      {/* Navigation */}

      <div className="rental-details-navigation">
        <Link
          to="/rentals"
          className="back-link"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to rentals
        </Link>
      </div>

      {/* Rental identity */}

      <header className="details-header rental-details-title">
        <div className="details-heading">
          <div className="details-icon">
            <ClipboardList size={34} aria-hidden="true" />
          </div>

          <div>
            <h1>{rental.rentalReference}</h1>

            <div className="details-meta">
              <span>
                Created {formatRentalTimestamp(rental.createdAt)}
              </span>

              <span
                className="meta-dot"
                aria-hidden="true"
              />

              <RentalStatusBadge status={rental.status} />

              {activity !== "None" && (
                <RentalActivityBadge rental={rental} />
              )}
            </div>
          </div>
        </div>

        {/* Rental management actions */}

        <div className="details-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onRefresh}
            disabled={refreshing || !onRefresh}
            aria-label="Refresh rental details"
            title="Refresh rental details"
          >
            <RefreshCw
              size={18}
              className={refreshing ? "is-spinning" : ""}
              aria-hidden="true"
            />
          </button>

          {isActive && (
            <>
              <button
                type="button"
                className="primary-button"
                onClick={onAddItems}
                disabled={
                  disabled ||
                  refreshing ||
                  !canAddItems ||
                  !onAddItems
                }
              >
                <Plus size={18} aria-hidden="true" />
                Add Items
              </button>

              {canCancel && (
                <button
                  type="button"
                  className="secondary-button rental-cancel-action"
                  onClick={onCancelRental}
                  disabled={
                    disabled ||
                    refreshing ||
                    !onCancelRental
                  }
                >
                  <XCircle size={17} aria-hidden="true" />
                  Cancel Rental
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Terminal rental information */}

      {rental.completedAt && (
        <div className="rental-terminal-information">
          Completed {formatRentalTimestamp(rental.completedAt)}
        </div>
      )}

      {rental.cancelledAt && (
        <div className="rental-terminal-information">
          Cancelled {formatRentalTimestamp(rental.cancelledAt)}
        </div>
      )}
    </div>
  );
}