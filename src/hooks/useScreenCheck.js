import { useEffect } from "react";
import { checkPresence, getToken } from "@/lib/sheetsApi";
export function useScreenCheck(studentId) {
  useEffect(() => {
    if (!studentId) return;
    const token = getToken();
    const tab = crypto.randomUUID();
    let stopped = false, busy = false, pending = null;
    let last = document.visibilityState === "visible" && document.hasFocus();
    const send = async () => {
      if (busy || stopped || !pending || getToken() !== token) return;
      busy = true; const item = pending; pending = null;
      try { await checkPresence(item); } catch { /* next heartbeat retries current state */ }
      finally { busy = false; if (pending) send(); }
    };
    const update = (force = false) => {
      const visible = document.visibilityState === "visible" && document.hasFocus();
      if (!force && visible === last) return;
      last = visible; pending = { tab, visible, at: Date.now() }; send();
    };
    const change = () => update();
    document.addEventListener("visibilitychange", change);
    window.addEventListener("focus", change); window.addEventListener("blur", change);
    update(true); const timer = setInterval(() => update(true), 30000);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", change); window.removeEventListener("focus", change); window.removeEventListener("blur", change); };
  }, [studentId]);
}
