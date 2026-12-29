import { useEffect, useRef, useState } from "react";
import {
  X,
  Info,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import { validatePassword } from "../../utils/validatePassword";

import Select from "../common/Select";

import {
  createStaff,
  updateStaff,
} from "../../services/staffApi";

function StaffForm({
  account = null,
  onClose,
  onSuccess,
}) {
  const isEditing = account !== null;
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [formData, setFormData] = useState({
    firstName: account?.firstName ?? "",
    lastName: account?.lastName ?? "",
    username: account?.username ?? "",
    role: account?.role ?? "Staff",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const roleOptions = [
    { value: "Staff", label: "Staff" },
    { value: "Admin", label: "Admin" },
  ];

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
      [name]: value,
    }));

    setError("");
  }

  function handleRoleChange(value) {
    setFormData((previous) => ({
      ...previous,
      role: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setError("");

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const username = formData.username.trim();

    // Required information.

    if (!firstName) {
      setError("First name is required.");
      return;
    }

    if (!lastName) {
      setError("Last name is required.");
      return;
    }

    if (!username) {
      setError("Username is required.");
      return;
    }

    // Field length validation.

    if (
      firstName.length > 100 ||
      lastName.length > 100
    ) {
      setError(
        "First and last names cannot exceed 100 characters each."
      );
      return;
    }

    if (username.length > 50) {
      setError(
        "Username cannot exceed 50 characters."
      );
      return;
    }

    // Common create and edit request.

    const request = {
      firstName,
      lastName,
      username,
    };

    // Creation-only validation.

    if (!isEditing) {
      const password = formData.password;

      if (!["Staff", "Admin"].includes(formData.role)) {
        setError("Please select a valid role.");
        return;
      }

      const passwordError = validatePassword(password);

      if (passwordError) {
        setError(passwordError);
        return;
      }

      if (password !== formData.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      request.role = formData.role;
      request.password = password;
    }

    // Submit request.

    submittingRef.current = true;
    setSubmitting(true);

    try {
      let savedAccount;

      if (isEditing) {
        savedAccount = await updateStaff(
          account.id,
          request
        );
      } else {
        savedAccount = await createStaff(request);
      }

      onSuccess(savedAccount);
    } catch (error) {
      setError(
        error.message || "Unable to save staff account."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!submittingRef.current) {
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
      className="dialog"
      onCancel={handleCancel}
      aria-labelledby="staff-form-title"
    >
      <form
        className="dialog-layout"
        onSubmit={handleSubmit}
        autoComplete="off"
        aria-busy={submitting}
      >
        {/* Header */}

        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              STAFF
            </span>

            <h2 id="staff-form-title">
              {isEditing
                ? "Edit staff"
                : "Add staff"}
            </h2>

            <p>
              {isEditing
                ? "Update staff account information."
                : "Create a new staff account and assign its permissions."}
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close form"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable form body */}

        <div className="dialog-body">

          {/* Staff name */}

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="staff-first-name">
                First name *
              </label>

              <input
                id="staff-first-name"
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

            <div className="form-field">
              <label htmlFor="staff-last-name">
                Last name *
              </label>

              <input
                id="staff-last-name"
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

          {/* Username */}

          <div className="form-field">
            <label htmlFor="staff-username">
              Username *
            </label>

            <input
              id="staff-username"
              name="username"
              type="text"
              placeholder="e.g. johnsmith"
              value={formData.username}
              onChange={handleChange}
              maxLength={50}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={submitting}
              required
            />
          </div>

          {/* Creation-only fields */}

          {!isEditing && (
            <>
              {/* Role */}

              <div className="form-field">
                <label id="staff-role-label">
                  Role *
                </label>

                <Select
                  aria-labelledby="staff-role-label"
                  aria-label="Staff role"
                  value={formData.role}
                  onValueChange={handleRoleChange}
                  options={roleOptions}
                  disabled={submitting}
                />
              </div>

              {/* Role information */}

              <div className="form-info">
                <Info size={18} aria-hidden="true" />

                <p>
                  {formData.role === "Admin"
                    ? "Administrators can manage staff accounts, equipment, customers and rentals."
                    : "Staff can manage equipment, customers and rentals, but cannot manage staff accounts."}
                </p>
              </div>

              {/* Password */}

              <div className="form-field">
                <label htmlFor="staff-password">
                  Password *
                </label>

                <div className="password-input">
                  <input
                    id="staff-password"
                    name="password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    placeholder="Enter password"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={submitting}
                    aria-describedby="staff-password-hint"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    disabled={submitting}
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Password requirements */}

              <div
                className="form-info"
                id="staff-password-hint"
              >
                <Info size={18} aria-hidden="true" />

                <p>
                  Use 12–128 characters, including
                  an uppercase letter, a lowercase
                  letter, a number and a special
                  character.
                </p>
              </div>

              {/* Confirm password */}

              <div className="form-field">
                <label htmlFor="staff-confirm-password">
                  Confirm password *
                </label>

                <div className="password-input">
                  <input
                    id="staff-confirm-password"
                    name="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={submitting}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(
                        (previous) => !previous
                      )
                    }
                    disabled={submitting}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Account activation information */}

              <div className="form-info">
                <Info size={18} aria-hidden="true" />

                <p>
                  New staff accounts are active
                  immediately after creation.
                </p>
              </div>
            </>
          )}

          {/* Edit information */}

          {isEditing && (
            <div className="form-info">
              <Info size={18} aria-hidden="true" />

              <p>
                This form only updates personal
                information and username. Account
                permissions, status and password
                are managed separately.
              </p>
            </div>
          )}

          {/* Submission errors */}

          {error && (
            <div
              className="form-error"
              role="alert"
            >
              {error}
            </div>
          )}

        </div>

        {/* Fixed footer */}

        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={submitting}
          >
            {submitting && (
              <LoaderCircle
                size={18}
                className="is-spinning"
                aria-hidden="true"
              />
            )}

            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add staff"}
          </button>
        </div>

      </form>
    </dialog>
  );
}

export default StaffForm;