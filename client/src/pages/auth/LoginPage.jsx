import { useRef, useState } from "react";

import {
  Mountain,
  User,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import "./LoginPage.css";

function LoginPage() {
  const {
    login,
    loading,
    sessionMessage,
    sessionMessageType,
    clearSessionMessage,
  } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const disabled = loading || submitting;

  const notificationMessage = message || sessionMessage;

  const notificationType = message
    ? "error"
    : sessionMessageType;

  const NotificationIcon =
    notificationType === "success"
      ? CheckCircle
      : notificationType === "warning"
        ? AlertTriangle
        : AlertCircle;

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || submittingRef.current) {
      return;
    }

    setMessage("");
    clearSessionMessage();

    if (!username.trim() || !password) {
      setMessage("Please enter your username and password.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      await login(username.trim(), password);

      setPassword("");

    } catch (error) {
      setMessage(
        error.message || "Unable to sign in. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">

        <div className="login-header">
          <div className="login-logo">
            <Mountain size={32} />
          </div>

          <h1>Welcome back</h1>

          <p>Sign in to manage your rental operations.</p>
        </div>

        <form
          className="login-form"
          onSubmit={handleSubmit}
          aria-busy={submitting}
        >
          <div className="login-field">
            <label htmlFor="username">
              Username
            </label>

            <div className="login-input">
              <User size={18} />

              <input
                id="username"
                name="username"
                type="text"
                placeholder="Enter your username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={50}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setMessage("");
                }}
                disabled={disabled}
                required
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="password">
              Password
            </label>

            <div className="login-input">
              <Lock size={18} />

              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setMessage("");
                }}
                disabled={disabled}
                required
              />

              <button
                type="button"
                className="login-password-toggle"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                disabled={disabled}
                onClick={() =>
                  setShowPassword((current) => !current)
                }
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {notificationMessage && (
            <div
              className={`login-message login-message-${notificationType}`}
              role={
                notificationType === "success"
                  ? "status"
                  : "alert"
              }
            >
              <NotificationIcon
                size={18}
                aria-hidden="true"
              />

              <span>{notificationMessage}</span>
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={disabled}
          >
            {submitting
              ? "Signing in..."
              : loading
                ? "Checking session..."
                : "Sign in"}
          </button>
        </form>

        <div className="login-footer">
          Staff access only. Contact your administrator
          for account assistance.
        </div>

      </div>
    </main>
  );
}

export default LoginPage;