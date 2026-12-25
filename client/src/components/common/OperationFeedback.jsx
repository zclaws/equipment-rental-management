import {
  CheckCircle,
  AlertTriangle,
  X,
} from "lucide-react";

import "./OperationFeedback.css";

export default function OperationFeedback({
  message,
  warnings = [],
  onDismissMessage,
  onDismissWarnings,
}) {
  if (!message && warnings.length === 0) {
    return null;
  }

  return (
    <div className="operation-feedback">
      {/* Success message */}

      {message && (
        <div
          className="operation-feedback-banner success"
          role="status"
        >
          <CheckCircle
            size={21}
            className="operation-feedback-icon"
          />

          <div className="operation-feedback-content">
            <strong>Operation successful</strong>

            <p>{message}</p>
          </div>

          <button
            type="button"
            className="operation-feedback-close"
            aria-label="Dismiss success message"
            onClick={onDismissMessage}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Operation warnings */}

      {warnings.length > 0 && (
        <div
          className="operation-feedback-banner warning"
          role="alert"
        >
          <AlertTriangle
            size={21}
            className="operation-feedback-icon"
          />

          <div className="operation-feedback-content">
            <strong>Attention required</strong>

            {warnings.length === 1 ? (
              <p>{warnings[0]}</p>
            ) : (
              <ul>
                {warnings.map((warning, index) => (
                  <li key={index}>
                    {warning}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            className="operation-feedback-close"
            aria-label="Dismiss operation warnings"
            onClick={onDismissWarnings}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}