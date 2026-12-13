/**
 * GatePass 2FA — Environment configuration.
 *
 * Centralizes AWS configuration and validates
 * the frontend environment before API requests.
 */

// Read and normalize environment variable values.
function readEnv(value) {
  return String(value ?? "").trim();
}

// Remove trailing slashes from the API endpoint.
function normalizeApiUrl(value) {
  return readEnv(value).replace(/\/+$/, "");
}

// Centralized application configuration.
export const ENV = Object.freeze({
  API_BASE_URL: normalizeApiUrl(
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL
  ),

  AWS_REGION: readEnv(
    import.meta.env.VITE_AWS_REGION
  ) || "ap-south-1",

  COGNITO_USER_POOL_ID: readEnv(
    import.meta.env.VITE_COGNITO_USER_POOL_ID
  ),

  COGNITO_CLIENT_ID: readEnv(
    import.meta.env.VITE_COGNITO_CLIENT_ID
  ),

  IS_DEVELOPMENT: import.meta.env.DEV,
});

/**
 * Check whether Cognito configuration is available.
 */
export function isAuthConfigured() {
  return Boolean(
    ENV.AWS_REGION &&
    ENV.COGNITO_USER_POOL_ID &&
    ENV.COGNITO_CLIENT_ID
  );
}

/**
 * Check whether the backend endpoint is valid.
 */
export function isApiConfigured() {
  if (!ENV.API_BASE_URL) return false;

  try {
    const url = new URL(ENV.API_BASE_URL);

    return (
      url.protocol === "https:" &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Return the backend URL or fail explicitly.
 *
 * Never fall back to a simulated backend.
 */
export function requireApiUrl() {
  if (!isApiConfigured()) {
    throw new Error(
      "AWS API is not configured. Check VITE_API_BASE_URL in your environment variables."
    );
  }

  return ENV.API_BASE_URL;
}

export default ENV;