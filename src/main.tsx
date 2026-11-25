import { StrictMode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import { StaleBuildNotice } from "./components/app/StaleBuildNotice.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import { queryClient } from "./lib/queryClient";
import "./index.css";

if (import.meta.env.DEV) {
  void import("@locator/runtime").then(({ default: setupLocator }) => setupLocator());
}
// .
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
      <StaleBuildNotice />
    </QueryClientProvider>
  </StrictMode>,
);
