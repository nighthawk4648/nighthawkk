"use client";

import { FaExclamationTriangle } from "react-icons/fa";

// Inline styles: global-error shows this when the CSS may not have loaded. Colours copy tailwind.config.js tokens.
export const ErrorFallback = () => {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#070B14", // canvas
        zIndex: 9999,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "16px",
          boxShadow: "0 20px 48px rgba(0, 0, 0, 0.7)", // float
          padding: "2rem 2.5rem",
          background: "#15201A", // surface
          border: "1px solid #2A3A30", // line
          maxWidth: "420px",
          margin: "1rem",
        }}
      >
        <FaExclamationTriangle
          size={48}
          color="#F28B82" // danger
          style={{ marginBottom: "1rem" }}
        />
        <h2
          style={{
            color: "#EEF3E6", // fg
            marginBottom: "0.5rem",
            fontWeight: 600,
            fontSize: "1.25rem",
          }}
        >
          Something went wrong
        </h2>
        <p
          style={{
            color: "#9DB0A2", // fg-secondary
            fontSize: "0.95rem",
            textAlign: "center",
            lineHeight: 1.5,
          }}
        >
          Please try refreshing the page or check your connection if the problem
          persists.
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: "1.5rem",
            padding: "0.5rem 1.25rem",
            background: "#4FDB86", // action
            color: "#070B14", // canvas
            borderRadius: "9999px",
            border: "none",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Reload Page
        </button>
      </div>
    </div>
  );
};
