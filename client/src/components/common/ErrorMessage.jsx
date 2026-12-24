import { AlertCircle } from "lucide-react";

function ErrorMessage({
  message,
  onRetry,
  loading = false
}) {
  if (!message) {
    return null;
  }

  return (
    <div className="error-message" role="alert">
      <AlertCircle
        size={20}
        aria-hidden="true"
      />

      <span>{message}</span>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
        >
          Retry
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;