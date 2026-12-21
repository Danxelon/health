import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";

/* -----------------------------------------------------------------------------
   Boot guards.
   These run before React mounts. In demo/no-backend mode the app must boot
   without backend env vars, so guards are relaxed to warnings (never throw).
   -------------------------------------------------------------------------- */

const DEV_OTP_MODE = import.meta.env.VITE_DEV_OTP_MODE === "true";

if (DEV_OTP_MODE && import.meta.env.MODE === "production") {
  console.warn(
    "VITE_DEV_OTP_MODE is enabled in a production build. " +
      "The dev OTP backdoor should be disabled for real deployments."
  );
}

const DEFAULT_ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVlY3BtZGVwb2ZyYWFmcXhicWRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE0NjExNjMsImV4cCI6MjEwNzAzNzE2M30.4T14S9cF_OvUriYprTGfOZzDvbzWvMw1uNqK03sD1xo";

if (import.meta.env.MODE === "production") {
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_ANON;

  // The anon key is a JWT whose payload carries the role. A service_role key
  // shipped to the browser bypasses RLS entirely — warn loudly but do not block
  // demo/no-backend boot.
  try {
    const payload = JSON.parse(atob(anon.split(".")[1] ?? "")) as { role?: string };
    if (payload?.role === "service_role") {
      console.warn(
        "VITE_SUPABASE_ANON_KEY appears to contain a service_role key. " +
          "This key must never reach a browser in a real deployment."
      );
    }
  } catch {
    console.warn("VITE_SUPABASE_ANON_KEY is missing or not a decodable JWT; continuing in demo/no-backend mode.");
  }
}

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root element in index.html");

const basename = window.location.pathname.startsWith("/health") ? "/health" : "/";

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Register service worker safely in supported environments
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const swPath = basename === "/health" ? "/health/sw.js" : "/sw.js";
    navigator.serviceWorker.register(swPath).catch((err) => {
      console.warn("Service worker registration failed:", err);
    });
  });
}

