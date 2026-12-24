import { RefreshCw } from "lucide-react";

function LoadingState({
  message = "Loading..."
}) {
  return (
    <div
      className="loading-state"
      role="status"
    >
      <RefreshCw
        size={24}
        className="is-spinning"
        aria-hidden="true"
      />

      <p>{message}</p>
    </div>
  );
}

export default LoadingState;