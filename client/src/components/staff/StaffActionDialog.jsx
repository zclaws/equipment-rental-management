import { useEffect, useRef, useState } from "react";
import {
  X,
  Info,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import Select from "../common/Select";
import { validatePassword } from "../../utils/validatePassword";

const actionConfig = {
  changeRole: {
    title: "Change role",
    description: "Update the permissions assigned to this account.",
    confirmLabel: "Change role",
    submittingLabel: "Changing role...",
  },

  resetPassword: {
    title: "Reset password",
    description: "Set a new password for this staff account.",
    confirmLabel: "Reset password",
    submittingLabel: "Resetting password...",
  },
};

const roleOptions = [
  { value: "Staff", label: "Staff" },
  { value: "Admin", label: "Admin" },
];

function StaffActionDialog({
  account,
  action,
  submitting = false,
  error = "",
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);

  const config = actionConfig[action];

  const isChangingRole = action === "changeRole";
  const isResettingPassword = action === "resetPassword";

  const [role, setRole] = useState(account.role);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [validationError, setValidationError] =
    useState("");

  // Open the native dialog.

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Prevent closing during submission.

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  // Validate and submit the selected action.

  function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setValidationError("");

    if (isChangingRole) {
      if (!["Staff", "Admin"].includes(role)) {
        setValidationError("Please select a valid role.");
        return;
      }

      if (role === account.role) {
        setValidationError(
          "Please select a different role."
        );
        return;
      }

      onConfirm({ role });
      return;
    }

    if (isResettingPassword) {
      const passwordError = validatePassword(password);

      if (passwordError) {
        setValidationError(passwordError);
        return;
      }

      if (password !== confirmPassword) {
        setValidationError("Passwords do not match.");
        return;
      }

      onConfirm({ newPassword: password });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      onCancel={handleCancel}
      aria-labelledby="staff-action-title"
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

            <h2 id="staff-action-title">
              {config.title}
            </h2>

            <p>{config.description}</p>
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

          {/* Selected staff account */}

          <div className="staff-action-account">
            <strong>{account.fullName}</strong>

            <span>@{account.username}</span>
          </div>

          {/* Change role */}

          {isChangingRole && (
            <>
              <div className="form-field">
                <label>Current role</label>

                <div>
                  <span
                    className={`staff-role ${account.role.toLowerCase()}`}
                  >
                    {account.role}
                  </span>
                </div>
              </div>

              <div className="form-field">
                <label id="staff-new-role-label">
                  New role *
                </label>

                <Select
                  aria-labelledby="staff-new-role-label"
                  aria-label="New role"
                  value={role}
                  options={roleOptions}
                  onValueChange={(value) => {
                    setRole(value);
                    setValidationError("");
                  }}
                  disabled={submitting}
                />
              </div>

              <div className="form-info">
                <Info size={18} aria-hidden="true" />

                <p>
                  {role === "Admin"
                    ? "Administrators can manage staff accounts, equipment, customers and rentals."
                    : "Staff can manage equipment, customers and rentals, but cannot manage staff accounts."}
                </p>
              </div>
            </>
          )}

          {/* Reset password */}

          {isResettingPassword && (
            <>
              <div className="form-field">
                <label htmlFor="staff-new-password">
                  New password *
                </label>

                <div className="password-input">
                  <input
                    id="staff-new-password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    placeholder="Enter new password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setValidationError("");
                    }}
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={submitting}
                    aria-describedby="staff-reset-password-hint"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous
                      )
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
                id="staff-reset-password-hint"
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
                <label htmlFor="staff-reset-confirm-password">
                  Confirm password *
                </label>

                <div className="password-input">
                  <input
                    id="staff-reset-confirm-password"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setValidationError("");
                    }}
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
            </>
          )}

          {/* Session information */}

          <div className="form-info">
            <Info size={18} aria-hidden="true" />

            <p>
              {isChangingRole
                ? "Changing this account's role will invalidate its existing login sessions. The user must sign in again to access their updated permissions."
                : "Resetting the password will invalidate existing login sessions. The user must sign in again using the new password."}
            </p>
          </div>

          {/* Validation and submission errors */}

          {(validationError || error) && (
            <div
              className="form-error"
              role="alert"
            >
              {validationError || error}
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
            disabled={
              submitting ||
              (isChangingRole && role === account.role)
            }
          >
            {submitting && (
              <LoaderCircle
                size={18}
                className="is-spinning"
                aria-hidden="true"
              />
            )}

            {submitting
              ? config.submittingLabel
              : config.confirmLabel}
          </button>
        </div>

      </form>
    </dialog>
  );
}

export default StaffActionDialog;