import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { shouldRetry } from "./api/errors";
import { AuthProvider } from "./features/auth/AuthProvider";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Не знайдено елемент #root у index.html");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // ADR-0004
      retry: shouldRetry,
      refetchOnWindowFocus: true,
    },
  },
});

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
);
