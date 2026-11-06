import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";
import { useShop } from "../../context/ShopContext";

export function ToastHost() {
  const { toasts, dismissToast } = useShop();

  return (
    <div className="toast-host" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone ?? "info"}`} role="status">
          <span className="toast__icon">
            {toast.tone === "success" ? (
              <CheckCircle2 size={18} />
            ) : toast.tone === "error" ? (
              <AlertCircle size={18} />
            ) : (
              <Info size={18} />
            )}
          </span>
          <div className="toast__copy">
            <strong>{toast.title}</strong>
            {toast.description && <span>{toast.description}</span>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="toast__close"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
