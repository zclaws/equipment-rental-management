import {
  ArrowLeft,
  RefreshCw,
  Plus,
  Pencil,
  XCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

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
  onEditNotes,
  onCancelRental,
}) {
  const navigate = useNavigate();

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
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate("/rentals")}
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back to Rentals
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "is-spinning" : ""}
            aria-hidden="true"
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Rental identity */}

      <div className="page-header rental-details-title">
        <div>
          <div className="rental-title-row">
            <h1>{rental.rentalReference}</h1>

            <RentalStatusBadge status={rental.status} />

            {activity !== "None" && (
              <RentalActivityBadge rental={rental} />
            )}
          </div>

          <p>
            Created {formatRentalTimestamp(rental.createdAt)}
          </p>
        </div>

        {/* Rental management actions */}

        {isActive && (
          <div className="page-actions">
            <button
              type="button"
              className="primary-button"
              onClick={onAddItems}
              disabled={
                disabled ||
                refreshing ||
                !rental.eligibility?.canAddItems ||
                !onAddItems
              }
            >
              <Plus size={18} aria-hidden="true" />
              Add Items
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={onEditNotes}
              disabled={
                disabled ||
                refreshing ||
                !canAddItems ||
                !onAddItems
              }
            >
              <Pencil size={17} aria-hidden="true" />
              Edit Notes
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
          </div>
        )}
      </div>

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