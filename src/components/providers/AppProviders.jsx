"use client";

import { CssBaseline, ThemeProvider } from "@mui/material";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import appTheme from "@/theme/theme";
import ToastProvider from "@/components/providers/ToastProvider";

export default function AppProviders({ children }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={appTheme}>
        <ToastProvider>
          <CssBaseline />
          {children}
        </ToastProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
