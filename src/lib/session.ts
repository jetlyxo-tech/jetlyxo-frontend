import { toast } from "sonner";
import { logout } from "./auth";

const RETURN_KEY = "returnAfterLogin";

export const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Please sign in again to complete your booking";

// Kept in sessionStorage so passenger details are not copied into the login URL
export const rememberReturnUrl = () => {
  sessionStorage.setItem(
    RETURN_KEY,
    window.location.pathname + window.location.search
  );
};

export const getReturnUrl = (): string | null => {
  if (typeof window === "undefined") return null;
  const url = sessionStorage.getItem(RETURN_KEY);
  return url && url.startsWith("/") && !url.startsWith("//") ? url : null;
};

let redirecting = false;

export const handleSessionExpired = () => {
  if (typeof window === "undefined" || redirecting) return;
  redirecting = true;

  rememberReturnUrl();
  sessionStorage.setItem("sessionExpired", SESSION_EXPIRED_MESSAGE);
  logout();
  toast.error(SESSION_EXPIRED_MESSAGE);

  setTimeout(() => {
    window.location.assign("/login?resume=1");
  }, 1500);
};
