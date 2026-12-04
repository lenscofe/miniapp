import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root element missing from index.html");

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <div className="mx-auto min-h-dvh max-w-[520px] bg-ink">
        <App />
      </div>
    </ErrorBoundary>
  </StrictMode>,
);
