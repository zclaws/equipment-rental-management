import { useEffect, useRef, useState } from "react";
import { X, Eye, EyeOff, Info } from "lucide-react";

import { changePassword } from "../../services/authApi";
import { validatePassword } from "../../utils/validatePassword";

function ChangePasswordDialog({ onClose, onSuccess }) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // =========================
  // Dialog lifecycle
  // =========================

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

  // =========================
  // Event handlers
  // =========================

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  function handleChange(setter, value) {
    setter(value);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setError("");

    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }

    const passwordError = validatePassword(newPassword);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        "New password must be different from the current password."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      await changePassword(currentPassword, newPassword);
      onSuccess();
    } catch (error) {
      setError(
        error.message || "Unable to change password."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // =========================
  // Render
  // =========================

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="change-password-title"
      onCancel={handleCancel}
    >
      <form
        className="dialog-layout"
        onSubmit={handleSubmit}
        aria-busy={submitting}
      >
        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">ACCOUNT</span>

            <h2 id="change-password-title">
              Change password
            </h2>

            <p>Update the password used to access your account.</p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close dialog"
            onClick={handleClose}
            disabled={submitting}
          >
            <X size={20} />
          </button>
        </div>

        <div className="dialog-body">
          {/* Current password */}

          <div className="form-field">
            <label htmlFor="current-password">
              Current password
            </label>

            <div className="password-input">
              <input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(event) =>
                  handleChange(
                    setCurrentPassword,
                    event.target.value
                  )
                }
                autoComplete="current-password"
                maxLength={128}
                disabled={submitting}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showCurrentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
                onClick={() =>
                  setShowCurrentPassword((previous) => !previous)
                }
                disabled={submitting}
              >
                {showCurrentPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* New password */}

          <div className="form-field">
            <label htmlFor="new-password">
              New password
            </label>

            <div className="password-input">
              <input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(event) =>
                  handleChange(
                    setNewPassword,
                    event.target.value
                  )
                }
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                disabled={submitting}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showNewPassword
                    ? "Hide new password"
                    : "Show new password"
                }
                onClick={() =>
                  setShowNewPassword((previous) => !previous)
                }
                disabled={submitting}
              >
                {showNewPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Confirm new password */}

          <div className="form-field">
            <label htmlFor="confirm-new-password">
              Confirm new password
            </label>

            <div className="password-input">
              <input
                id="confirm-new-password"
                type={
                  showConfirmPassword ? "text" : "password"
                }
                value={confirmPassword}
                onChange={(event) =>
                  handleChange(
                    setConfirmPassword,
                    event.target.value
                  )
                }
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                disabled={submitting}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirmed password"
                    : "Show confirmed password"
                }
                onClick={() =>
                  setShowConfirmPassword((previous) => !previous)
                }
                disabled={submitting}
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Password requirements */}

          <div className="form-info">
            <Info size={18} />

            <span>
              Password must contain 12–128 characters,
              including an uppercase letter, a lowercase
              letter, a number and a special character.
            </span>
          </div>

          {/* Session information */}

          <div className="form-info">
            <Info size={18} />

            <span>
              Changing your password will sign you out of
              all existing sessions. You will need to log
              in again using your new password.
            </span>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
        </div>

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
            {submitting
              ? "Changing password..."
              : "Change password"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default ChangePasswordDialog;