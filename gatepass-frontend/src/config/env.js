/**
 * Centralized frontend environment configuration.
 * Only public configuration belongs in this file.
 */

const variables = import.meta.env;

// Remove trailing slashes from the API base URL.
function normalizeApiUrl(value) {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

export const ENV = Object.freeze({
  API_BASE_URL: normalizeApiUrl(
    variables.VITE_API_BASE_URL
  ),

  AWS_REGION:
    variables.VITE_AWS_REGION || "ap-south-1",

  COGNITO_USER_POOL_ID: String(
    variables.VITE_COGNITO_USER_POOL_ID || ""
  ).trim(),

  COGNITO_CLIENT_ID: String(
    variables.VITE_COGNITO_CLIENT_ID || ""
  ).trim(),

  IS_DEVELOPMENT: variables.DEV,
});

// Check whether Cognito configuration is available.
export function isAuthConfigured() {
  return Boolean(
    ENV.COGNITO_USER_POOL_ID &&
    ENV.COGNITO_CLIENT_ID
  );
}

// Require a valid HTTPS API endpoint.
export function isApiConfigured() {
  try {
    return new URL(ENV.API_BASE_URL).protocol === "https:";
  } catch {
    return false;
  }
}

// Return the API URL or report missing configuration.
export function requireApiUrl() {
  if (!isApiConfigured()) {
    throw new Error(
      "AWS API is not configured. Set VITE_API_BASE_URL in .env.local."
    );
  }

  return ENV.API_BASE_URL;
}