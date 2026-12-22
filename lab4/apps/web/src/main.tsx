import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { shouldRetry } from "./api/errors";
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
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
);
