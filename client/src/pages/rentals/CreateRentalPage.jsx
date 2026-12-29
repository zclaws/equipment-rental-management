import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import RentalCustomerSelector from "../../components/rentals/RentalCustomerSelector";
import RentalEquipmentSelector from "../../components/rentals/RentalEquipmentSelector";
import RentalDraftItems from "../../components/rentals/RentalDraftItems";
import RentalDraftSummary from "../../components/rentals/RentalDraftSummary";

import LoadingState from "../../components/common/LoadingState";
import ErrorMessage from "../../components/common/ErrorMessage";

import {
  getCustomers,
  getCustomerEligibility,
} from "../../services/customerApi";

import { getEquipment } from "../../services/equipmentApi";
import { createRental } from "../../services/rentalApi";

import {
  getBusinessToday,
  hasDraftUnitConflict,
} from "../../utils/rentalUtils";

import "./CreateRentalPage.css";

const MAX_NOTES_LENGTH = 2000;

export default function CreateRentalPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedCustomerId =
    searchParams.get("customerId");

  const hasHandledPreselection = useRef(false);
  // =========================
  // Initial data
  // =========================

  const [customers, setCustomers] = useState([]);
  const [equipment, setEquipment] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // =========================
  // Customer eligibility
  // =========================

  const [selectedCustomer, setSelectedCustomer] =
    useState(null);

  const [eligibility, setEligibility] = useState(null);

  const [eligibilityLoading, setEligibilityLoading] =
    useState(false);

  const [eligibilityError, setEligibilityError] =
    useState("");

  const eligibilityRequestId = useRef(0);

  // =========================
  // Rental draft
  // =========================

  const [draftItems, setDraftItems] = useState([]);
  const [notes, setNotes] = useState("");

  // =========================
  // Submission
  // =========================

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const submittingRef = useRef(false);
  const submitErrorRef = useRef(null);

  // =========================
  // Load initial data
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setLoadError("");

      try {
        const [customerData, equipmentData] =
          await Promise.all([
            getCustomers(),
            getEquipment(),
          ]);

        if (cancelled) return;

        setCustomers(customerData);
        setEquipment(equipmentData);
      } catch (err) {
        if (cancelled) return;

        setLoadError(
          err.message || "Failed to load rental information."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // =========================
  // Check customer eligibility
  // =========================

  const checkEligibility = useCallback(
    async (customerId) => {
      const requestId = ++eligibilityRequestId.current;

      setEligibility(null);
      setEligibilityLoading(true);
      setEligibilityError("");

      try {
        const data = await getCustomerEligibility(
          customerId
        );

        if (
          requestId !== eligibilityRequestId.current
        ) {
          return;
        }

        setEligibility(data);
      } catch (err) {
        if (
          requestId !== eligibilityRequestId.current
        ) {
          return;
        }

        setEligibilityError(
          err.message ||
          "Failed to check customer eligibility."
        );
      } finally {
        if (
          requestId === eligibilityRequestId.current
        ) {
          setEligibilityLoading(false);
        }
      }
    },
    []
  );

  const handleSelectCustomer = useCallback(
    (customer) => {
      if (submittingRef.current) return;

      setSelectedCustomer(customer);
      setSubmitError("");

      checkEligibility(customer.id);
    },
    [checkEligibility]
  );

  function handleClearCustomer() {
    if (submittingRef.current) return;

    eligibilityRequestId.current += 1;

    setSelectedCustomer(null);
    setEligibility(null);
    setEligibilityLoading(false);
    setEligibilityError("");
    setSubmitError("");
  }

  function handleRetryEligibility() {
    if (selectedCustomer) {
      checkEligibility(selectedCustomer.id);
    }
  }

  // =========================
  // Automatic customer selection
  // =========================

  useEffect(() => {
    if (
      loading ||
      loadError ||
      hasHandledPreselection.current
    ) {
      return;
    }

    hasHandledPreselection.current = true;

    if (!requestedCustomerId) {
      return;
    }

    const customerId = Number(requestedCustomerId);

    if (
      !/^\d+$/.test(requestedCustomerId) ||
      !Number.isSafeInteger(customerId) ||
      customerId <= 0 ||
      customerId > 2147483647
    ) {
      return;
    }

    const customer = customers.find(
      (item) => item.id === customerId
    );

    if (customer) {
      handleSelectCustomer(customer);
    }
  }, [
    loading,
    loadError,
    customers,
    requestedCustomerId,
    handleSelectCustomer,
  ]);

  const customerEligible =
    Boolean(selectedCustomer) &&
    eligibility?.customerId === selectedCustomer?.id &&
    eligibility?.canCreateRental === true &&
    !eligibilityLoading &&
    !eligibilityError;

  // =========================
  // Manage draft items
  // =========================

  function handleAddItems(newItems) {
    if (!customerEligible || submittingRef.current) {
      return;
    }

    setDraftItems((previous) => {
      const updatedItems = [...previous];

      for (const item of newItems) {
        const hasConflict = hasDraftUnitConflict(
          updatedItems,
          item.equipmentUnitId,
          item.startDate,
          item.dueDate
        );

        if (!hasConflict) {
          updatedItems.push(item);
        }
      }

      return updatedItems;
    });

    setSubmitError("");
  }

  function handleRemoveItem(draftId) {
    if (submittingRef.current) return;

    setDraftItems((previous) =>
      previous.filter((item) => item.draftId !== draftId)
    );

    setSubmitError("");
  }

  function handleNotesChange(event) {
    setNotes(event.target.value);
    setSubmitError("");
  }

  // =========================
  // Validate rental draft
  // =========================

  const today = getBusinessToday();

  const validDraftDates = draftItems.every(
    (item) =>
      Boolean(item.startDate && item.dueDate) &&
      item.startDate >= today &&
      item.dueDate >= item.startDate
  );

  const canSubmit =
    customerEligible &&
    draftItems.length > 0 &&
    validDraftDates &&
    notes.length <= MAX_NOTES_LENGTH &&
    !loading &&
    !loadError &&
    !submitting;

  const hasDraftChanges =
    selectedCustomer !== null ||
    draftItems.length > 0 ||
    notes.trim().length > 0;

  // =========================
  // Cancel rental creation
  // =========================

  function handleCancel() {
    if (submittingRef.current) return;

    if (hasDraftChanges) {
      const confirmed = window.confirm(
        "Discard this rental draft? Your unsaved changes will be lost."
      );

      if (!confirmed) return;
    }

    navigate("/rentals");
  }

  // =========================
  // Browser navigation warning
  // =========================

  useEffect(() => {
    if (!hasDraftChanges) return;

    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };
  }, [hasDraftChanges]);

  // =========================
  // Submit rental
  // =========================

  async function handleSubmit() {
    if (!canSubmit || submittingRef.current) return;

    const currentToday = getBusinessToday();

    const hasInvalidDates = draftItems.some(
      (item) =>
        !item.startDate ||
        !item.dueDate ||
        item.startDate < currentToday ||
        item.dueDate < item.startDate
    );

    if (hasInvalidDates) {
      setSubmitError(
        "One or more reservation dates are no longer valid. Remove and re-add the affected items."
      );

      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    const payload = {
      customerId: selectedCustomer.id,
      notes: notes.trim() || null,
      items: draftItems.map((item) => ({
        equipmentUnitId: item.equipmentUnitId,
        startDate: item.startDate,
        dueDate: item.dueDate,
      })),
    };

    try {
      const rental = await createRental(payload);

      navigate(`/rentals/${rental.rentalId}`, {
        replace: true,
      });
    } catch (err) {
      setSubmitError(
        err.message || "Failed to create rental."
      );

      if (err.status === 409) {
        checkEligibility(selectedCustomer.id);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // =========================
  // Scroll to submission error
  // =========================

  useEffect(() => {
    if (submitError) {
      submitErrorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [submitError]);

  // =========================
  // Page
  // =========================

  return (
    <main className="management-page create-rental-page">
      <div className="rental-create-back">
        <button
          type="button"
          className="back-link"
          onClick={handleCancel}
          disabled={submitting}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to rentals
        </button>
      </div>

      <div className="page-header">
        <div>
          <h1>Create Rental</h1>

          <p>
            Select a customer and reserve equipment for
            their rental.
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading rental information..." />
      ) : loadError ? (
        <ErrorMessage
          message={loadError}
          onRetry={() =>
            setRefreshKey((previous) => previous + 1)
          }
          loading={loading}
        />
      ) : (
        <div className="rental-create-layout">
          {/* Customer */}

          <RentalCustomerSelector
            customers={customers}
            selectedCustomer={selectedCustomer}
            onSelect={handleSelectCustomer}
            onClear={handleClearCustomer}
            eligibility={eligibility}
            eligibilityLoading={eligibilityLoading}
            eligibilityError={eligibilityError}
            onRetryEligibility={handleRetryEligibility}
            disabled={submitting}
          />

          {/* Equipment selection */}

          <RentalEquipmentSelector
            equipment={equipment}
            draftItems={draftItems}
            onAddItems={handleAddItems}
            disabled={!customerEligible || submitting}
            disabledReason={
              !customerEligible
                ? "Select an eligible customer before adding equipment."
                : ""
            }
          />

          {/* Draft items */}

          <RentalDraftItems
            items={draftItems}
            onRemoveItem={handleRemoveItem}
            disabled={submitting}
          />

          {/* Rental notes */}

          <section className="rental-create-panel">
            <div className="rental-section-heading">
              <h2>Rental notes</h2>

              <p>
                Add any additional information about
                this rental.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="rental-notes">
                Notes (optional)
              </label>

              <textarea
                id="rental-notes"
                value={notes}
                onChange={handleNotesChange}
                maxLength={MAX_NOTES_LENGTH}
                rows={4}
                placeholder="Enter collection instructions or other relevant information..."
                disabled={submitting}
              />

              <span className="form-character-count">
                {notes.length} / {MAX_NOTES_LENGTH}
              </span>
            </div>
          </section>

          {/* Invalid dates warning */}

          {!validDraftDates && (
            <div
              className="rental-submit-error"
              role="alert"
            >
              One or more reservation dates are no longer
              valid. Remove and re-add the affected items.
            </div>
          )}

          {/* Submission error */}

          {submitError && (
            <div
              ref={submitErrorRef}
              className="rental-submit-error"
              role="alert"
            >
              <strong>Unable to create rental</strong>

              <p>{submitError}</p>
            </div>
          )}

          {/* Rental summary */}

          <RentalDraftSummary
            items={draftItems}
            canSubmit={canSubmit}
            submitting={submitting}
            onCancel={handleCancel}
            onSubmit={handleSubmit}
          />
        </div>
      )}
    </main>
  );
}