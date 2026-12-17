import { useState } from "react";
import {
  Mountain,
  Mail,
  Lock,
  Eye,
  EyeOff
} from "lucide-react";
import "./LoginPage.css";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    // Connect to the authentication API later.
    setMessage("Authentication is not implemented yet.");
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
        >
          <div className="login-field">
            <label htmlFor="email">
              Email address
            </label>

            <div className="login-input">
              <Mail size={18} />

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                autoComplete="username"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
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
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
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

          {message && (
            <p className="login-message" role="status">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
          >
            Sign in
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