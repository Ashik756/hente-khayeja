"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Alert, Fade, Snackbar } from "@mui/material";

const ToastContext = createContext(null);

function normalizeToastInput(input) {
  if (typeof input === "string") {
    return {
      message: input,
      severity: "info",
      duration: 3200,
    };
  }

  return {
    message: input?.message || "",
    severity: input?.severity || "info",
    duration: Number.isFinite(input?.duration) ? input.duration : 3200,
  };
}

export default function ToastProvider({ children }) {
  const [state, setState] = useState({
    queue: [],
    activeToast: null,
    open: false,
  });

  const showToast = useCallback((input) => {
    const next = normalizeToastInput(input);
    if (!next.message) return;

    const toast = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      ...next,
    };

    setState((prev) => {
      if (!prev.activeToast) {
        return {
          ...prev,
          activeToast: toast,
          open: true,
        };
      }

      return {
        ...prev,
        queue: [...prev.queue, toast],
      };
    });
  }, []);

  const closeToast = useCallback((_, reason) => {
    if (reason === "clickaway") return;
    setState((prev) => ({ ...prev, open: false }));
  }, []);

  const handleExited = useCallback(() => {
    setState((prev) => {
      if (!prev.queue.length) {
        return {
          ...prev,
          activeToast: null,
        };
      }

      const [nextToast, ...restQueue] = prev.queue;

      return {
        ...prev,
        activeToast: nextToast,
        queue: restQueue,
        open: true,
      };
    });
  }, []);

  const api = useMemo(
    () => ({
      showToast,
      success: (message, options = {}) =>
        showToast({ message, severity: "success", duration: 2800, ...options }),
      error: (message, options = {}) =>
        showToast({ message, severity: "error", duration: 3600, ...options }),
      info: (message, options = {}) =>
        showToast({ message, severity: "info", duration: 3000, ...options }),
      warning: (message, options = {}) =>
        showToast({ message, severity: "warning", duration: 3200, ...options }),
    }),
    [showToast],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      <Snackbar
        open={state.open}
        autoHideDuration={state.activeToast?.duration || 3200}
        onClose={closeToast}
        TransitionComponent={Fade}
        TransitionProps={{ onExited: handleExited }}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        sx={{
          mt: { xs: 8, md: 9 },
          mr: { xs: 1, md: 2 },
          ml: { xs: 1, md: 0 },
        }}
      >
        <Alert
          onClose={closeToast}
          severity={state.activeToast?.severity || "info"}
          variant="filled"
          sx={{
            width: "100%",
            minWidth: { xs: "unset", sm: 320 },
            borderRadius: 2,
            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.22)",
          }}
        >
          {state.activeToast?.message || ""}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
