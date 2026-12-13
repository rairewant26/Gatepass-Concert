/**
 * GatePass 2FA — React application entry point.
 *
 * Configures AWS Cognito authentication before
 * mounting the main React application.
 */

import React from "react";

import ReactDOM from "react-dom/client";

import App from "./App.jsx";

import {
  configureAuth,
} from "./services/auth.js";

import "./index.css";

// Initialize AWS Amplify authentication.
configureAuth();

// Locate the React mounting element.
const rootElement =
  document.getElementById("root");

// Prevent rendering into a missing HTML element.
if (!rootElement) {
  throw new Error(
    "React root element was not found."
  );
}

// Mount the application.
ReactDOM
  .createRoot(rootElement)
  .render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );