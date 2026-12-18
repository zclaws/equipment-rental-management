
import { useEffect, useRef, useState } from "react";
import { X, Info } from "lucide-react";

import {
  createCustomer,
  updateCustomer
} from "../../services/customerApi";

import "../equipment/EquipmentForm.css";

function CustomerForm({
  customer = null,
  onClose,
  onSuccess
}) {
  const isEditing = customer !== null;
  const dialogRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: customer?.firstName ?? "",
    lastName: customer?.lastName ?? "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
    notes: customer?.notes ?? ""
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const notes = formData.notes.trim();

    // Required names
    if (!firstName) {
      setError("First name is required.");
      return;
    }

    if (!lastName) {
      setError("Last name is required.");
      return;
    }

    // Contact information
    if (!email && !phone) {
      setError(
        "Please provide at least one contact method."
      );
      return;
    }

    // Field length validation
    if (
      firstName.length > 100 ||
      lastName.length > 100
    ) {
      setError(
        "First and last names cannot exceed 100 characters each."
      );
      return;
    }

    if (email.length > 254) {
      setError(
        "Email cannot exceed 254 characters."
      );
      return;
    }

    if (phone.length > 30) {
      setError(
        "Phone number cannot exceed 30 characters."
      );
      return;
    }

    if (notes.length > 2000) {
      setError(
        "Notes cannot exceed 2000 characters."
      );
      return;
    }

    const request = {
      firstName,
      lastName,
      email: email || null,
      phone: phone || null,
      notes: notes || null
    };

    setSubmitting(true);

    try {
      if (isEditing) {
        await updateCustomer(customer.id, request);
      } else {
        await createCustomer(request);
      }

      onSuccess();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="equipment-form-dialog"
      onCancel={handleCancel}
      aria-labelledby="customer-form-title"
    >
      <form
        className="equipment-form"
        onSubmit={handleSubmit}
        autoComplete="off"
      >
        {/* Header */}

        <div className="equipment-form-header">
          <div>
            <span className="equipment-form-eyebrow">
              CUSTOMERS
            </span>

            <h2 id="customer-form-title">
              {isEditing
                ? "Edit customer"
                : "Add customer"}
            </h2>

            <p>
              {isEditing
                ? "Update customer information."
                : "Register a new customer for equipment rentals."}
            </p>
          </div>

          <button
            type="button"
            className="equipment-form-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close form"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable form body */}

        <div className="equipment-form-body">

          {/* Customer name */}

          <div className="equipment-form-grid">

            <div className="equipment-form-field">
              <label htmlFor="customer-first-name">
                First name *
              </label>

              <input
                id="customer-first-name"
                name="firstName"
                type="text"
                placeholder="e.g. John"
                value={formData.firstName}
                onChange={handleChange}
                maxLength={100}
                disabled={submitting}
                required
              />
            </div>

            <div className="equipment-form-field">
              <label htmlFor="customer-last-name">
                Last name *
              </label>

              <input
                id="customer-last-name"
                name="lastName"
                type="text"
                placeholder="e.g. Smith"
                value={formData.lastName}
                onChange={handleChange}
                maxLength={100}
                disabled={submitting}
                required
              />
            </div>

          </div>

          {/* Email */}

          <div className="equipment-form-field">
            <label htmlFor="customer-email">
              Email address
            </label>

            <input
              id="customer-email"
              name="email"
              type="email"
              placeholder="e.g. john@example.com"
              value={formData.email}
              onChange={handleChange}
              maxLength={254}
              disabled={submitting}
              aria-describedby="customer-contact-hint"
            />
          </div>

          {/* Phone */}

          <div className="equipment-form-field">
            <label htmlFor="customer-phone">
              Phone number
            </label>

            <input
              id="customer-phone"
              name="phone"
              type="tel"
              placeholder="e.g. 613-555-0123"
              value={formData.phone}
              onChange={handleChange}
              maxLength={30}
              disabled={submitting}
              aria-describedby="customer-contact-hint"
            />
          </div>

          {/* Contact requirements */}

          <div
            className="equipment-form-info"
            id="customer-contact-hint"
          >
            <Info size={18} aria-hidden="true" />

            <p>
              At least one contact method is required.
              International phone numbers are supported.
              Include the country code for numbers outside Canada.
            </p>
          </div>

          {/* Notes */}

          <div className="equipment-form-field">
            <label htmlFor="customer-notes">
              Notes (optional)
            </label>

            <textarea
              id="customer-notes"
              name="notes"
              placeholder="Additional customer information..."
              rows={3}
              maxLength={2000}
              value={formData.notes}
              onChange={handleChange}
              disabled={submitting}
            />

            <span className="equipment-form-character-count">
              {formData.notes.length} / 2000
            </span>
          </div>

          {/* Information - creation only */}

          {!isEditing && (
            <div className="equipment-form-info">
              <Info size={18} aria-hidden="true" />

              <p>
                Customer codes are assigned automatically.
              </p>
            </div>
          )}

          {/* Submission errors */}

          {error && (
            <div
              className="equipment-form-error"
              role="alert"
            >
              {error}
            </div>
          )}

        </div>

        {/* Fixed footer */}

        <div className="equipment-form-footer">
          <button
            type="button"
            className="equipment-form-cancel"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="equipment-form-submit"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add customer"}
          </button>
        </div>

      </form>
    </dialog>
  );
}

export default CustomerForm;
