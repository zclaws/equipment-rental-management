import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import RentalDetailsHeader from "../../components/rentals/RentalDetailsHeader";
import RentalDetailsStatistics from "../../components/rentals/RentalDetailsStatistics";
import RentalCustomerInformation from "../../components/rentals/RentalCustomerInformation";
import RentalItemsTable from "../../components/rentals/RentalItemsTable";
import RentalFinancialSummary from "../../components/rentals/RentalFinancialSummary";
import RentalPaymentHistory from "../../components/rentals/RentalPaymentHistory";
import RentalNotes from "../../components/rentals/RentalNotes";
import EditRentalNotesDialog from "../../components/rentals/dialogs/EditRentalNotesDialog";
import RentalItemDetailsDialog from "../../components/rentals/dialogs/RentalItemDetailsDialog";
import CheckoutRentalItemsDialog from "../../components/rentals/dialogs/CheckoutRentalItemsDialog";
import ReturnRentalItemsDialog from "../../components/rentals/dialogs/ReturnRentalItemsDialog";
import AddRentalItemsDialog from "../../components/rentals/dialogs/AddRentalItemsDialog";
import RescheduleRentalItemDialog from "../../components/rentals/dialogs/RescheduleRentalItemDialog";
import ReplaceRentalItemDialog from "../../components/rentals/dialogs/ReplaceRentalItemDialog";
import ExtendRentalItemDialog from "../../components/rentals/dialogs/ExtendRentalItemDialog";
import CancelRentalItemsDialog from "../../components/rentals/dialogs/CancelRentalItemsDialog";
import CancelRentalDialog from "../../components/rentals/dialogs/CancelRentalDialog";
import RecordRentalPaymentDialog from "../../components/rentals/dialogs/RecordRentalPaymentDialog";
import RecordRentalRefundDialog from "../../components/rentals/dialogs/RecordRentalRefundDialog";
import OperationFeedback from "../../components/common/OperationFeedback";

import LoadingState from "../../components/common/LoadingState";
import ErrorMessage from "../../components/common/ErrorMessage";

import { getRentalById } from "../../services/rentalApi";

import "./RentalDetailsPage.css";

const OPERATION_SUCCESS_MESSAGES = {
  editNotes: "Rental notes updated successfully.",

  addItems: "Rental items added successfully.",

  checkout: "Equipment checked out successfully.",

  return: "Equipment returned successfully.",

  reschedule: "Reservation dates updated successfully.",

  replace: "Equipment unit replaced successfully.",

  extend: "Rental item extended successfully.",

  cancelItems: "Selected rental items cancelled successfully.",

  cancelRental: "Entire rental cancelled successfully.",

  recordPayment: "Payment recorded successfully.",

  recordRefund: "Refund recorded successfully.",
};

export default function RentalDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const rentalId = Number(id);

  const validRentalId =
    Number.isInteger(rentalId) &&
    rentalId > 0 &&
    rentalId <= 2147483647;

  // =========================
  // Rental data
  // =========================

  const [rental, setRental] = useState(null);
  const [operationFeedback, setOperationFeedback] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [activeDialog, setActiveDialog] = useState(null);
  const currentDialog =
    activeDialog?.rentalId === rentalId
      ? activeDialog
      : null;

  const currentFeedback =
    operationFeedback?.rentalId === rentalId
      ? operationFeedback
      : null;

  const currentRental =
    rental?.id === rentalId ? rental : null;

  const refreshing =
    loading && Boolean(currentRental);

  // =========================
  // Load rental details
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadRental() {
      if (!validRentalId) {
        setRental(null);
        setError("Invalid rental ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const data = await getRentalById(rentalId);

        if (cancelled) return;

        setRental(data);
      } catch (err) {
        if (cancelled) return;

        setError(
          err.message || "Failed to load rental details."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRental();

    return () => {
      cancelled = true;
    };
  }, [rentalId, validRentalId, refreshKey]);

  // =========================
  // Refresh rental
  // =========================

  function handleRefresh() {
    setRefreshKey((previous) => previous + 1);
  }

  function openDialog(type, data = null) {
    if (loading || error || !currentRental) {
      return;
    }

    setActiveDialog({
      type,
      data,
      rentalId: currentRental.id,
    });
  }

  function closeDialog() {
    setActiveDialog(null);
  }

  function handleOperationSuccess(result) {
    const fallbackMessage =
      OPERATION_SUCCESS_MESSAGES[currentDialog?.type] ||
      "Rental updated successfully.";

    const message =
      typeof result?.message === "string" &&
        result.message.trim()
        ? result.message
        : fallbackMessage;

    const warnings = Array.isArray(result?.warnings)
      ? [
        ...new Set(
          result.warnings
            .filter(
              (warning) =>
                typeof warning === "string"
            )
            .map((warning) => warning.trim())
            .filter(Boolean)
        ),
      ]
      : [];

    setOperationFeedback({
      rentalId,
      message,
      warnings,
    });

    closeDialog();
    handleRefresh();
  }

  function handleDismissMessage() {
    setOperationFeedback((previous) =>
      previous
        ? {
          ...previous,
          message: "",
        }
        : null
    );
  }

  function handleDismissWarnings() {
    setOperationFeedback((previous) =>
      previous
        ? {
          ...previous,
          warnings: [],
        }
        : null
    );
  }

  // =========================
  // Initial loading / error
  // =========================

  if (!currentRental) {
    return (
      <main className="management-page rental-details-page">
        <div className="rental-details-navigation">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/rentals")}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Back to Rentals
          </button>
        </div>

        {loading ? (
          <LoadingState message="Loading rental details..." />
        ) : (
          <ErrorMessage
            message={error || "Rental not found."}
            onRetry={
              validRentalId ? handleRefresh : undefined
            }
            loading={loading}
          />
        )}
      </main>
    );
  }

  // =========================
  // Rental details
  // =========================

  return (
    <main className="management-page rental-details-page">
      <RentalDetailsHeader
        rental={currentRental}
        refreshing={refreshing}
        disabled={Boolean(error)}
        onRefresh={handleRefresh}
        onEditNotes={() => openDialog("editNotes")}
        onAddItems={() => openDialog("addItems")}
        onCancelRental={() => openDialog("cancelRental")}
      />

      {currentFeedback && (
        <OperationFeedback
          message={currentFeedback.message}
          warnings={currentFeedback.warnings}
          onDismissMessage={handleDismissMessage}
          onDismissWarnings={handleDismissWarnings}
        />
      )}

      {error && (
        <ErrorMessage
          message={error}
          onRetry={handleRefresh}
          loading={loading}
        />
      )}

      <div
        className="rental-details-content"
        aria-busy={refreshing}
        inert={refreshing || Boolean(error)}
      >
        {/* Rental statistics */}

        <RentalDetailsStatistics
          rental={currentRental}
        />

        {/* Customer information */}

        <RentalCustomerInformation
          rental={currentRental}
        />

        {/* Rental items */}

        <RentalItemsTable
          key={`${currentRental.id}-${refreshKey}`}
          rental={currentRental}
          disabled={refreshing || Boolean(error)}
          onViewDetails={(item) =>
            openDialog("itemDetails", item)
          }
          onCheckout={(items) =>
            openDialog("checkout", items)
          }
          onReturn={(items) =>
            openDialog("return", items)
          }
          onReschedule={(item) =>
            openDialog("reschedule", item)
          }
          onReplace={(item) =>
            openDialog("replace", item)
          }
          onExtend={(item) =>
            openDialog("extend", item)
          }
          onCancel={(items) =>
            openDialog("cancelItems", items)
          }
        />

        <RentalNotes
          rental={currentRental}
          disabled={refreshing || Boolean(error)}
          onEdit={() => openDialog("editNotes")}
        />

        {/* Financial summary and payment history */}

        <div className="rental-financial-layout">
          <RentalFinancialSummary
            rental={currentRental}
            disabled={refreshing || Boolean(error)}
            onRecordPayment={() =>
              openDialog("recordPayment")
            }
          />

          <RentalPaymentHistory
            rental={currentRental}
            disabled={refreshing || Boolean(error)}
            onRecordRefund={(payment) =>
              openDialog("recordRefund", payment)
            }
          />
        </div>
      </div>
      {/* Rental management dialogs */}

      {currentDialog?.type === "editNotes" && (
        <EditRentalNotesDialog
          rental={currentRental}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "itemDetails" && (
        <RentalItemDetailsDialog
          key={currentDialog.data.id}
          item={currentDialog.data}
          onClose={closeDialog}
        />
      )}
      {currentDialog?.type === "checkout" && (
        <CheckoutRentalItemsDialog
          rental={currentRental}
          items={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "return" && (
        <ReturnRentalItemsDialog
          rental={currentRental}
          items={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "addItems" && (
        <AddRentalItemsDialog
          rental={currentRental}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "reschedule" && (
        <RescheduleRentalItemDialog
          rental={currentRental}
          item={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "replace" && (
        <ReplaceRentalItemDialog
          rental={currentRental}
          item={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "extend" && (
        <ExtendRentalItemDialog
          rental={currentRental}
          item={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "cancelItems" && (
        <CancelRentalItemsDialog
          rental={currentRental}
          items={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "cancelRental" && (
        <CancelRentalDialog
          rental={currentRental}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "recordPayment" && (
        <RecordRentalPaymentDialog
          rental={currentRental}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}

      {currentDialog?.type === "recordRefund" && (
        <RecordRentalRefundDialog
          rental={currentRental}
          payment={currentDialog.data}
          onClose={closeDialog}
          onSuccess={handleOperationSuccess}
        />
      )}
    </main>
  );
}