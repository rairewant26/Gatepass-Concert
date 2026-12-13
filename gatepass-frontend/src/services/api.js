/**
 * Authenticated GatePass API service.
 * All requests use a Cognito access token.
 */

import { requireApiUrl } from "../config/env.js";
import { getAccessToken } from "./auth.js";

const REQUEST_TIMEOUT_MS = 15000;

// Standard error returned by API operations.
export class ApiError extends Error {
  constructor(
    message,
    status = 0,
    code = "UNKNOWN_ERROR",
    data = null
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

// Convert query parameters into a URL query string.
function buildQueryString(query = {}) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      params.set(key, String(value));
    }
  });

  const result = params.toString();

  return result ? `?${result}` : "";
}

// Execute an authenticated HTTP request.
export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    query,
    signal,
  } = {}
) {
  const baseUrl = requireApiUrl();
  const token = await getAccessToken();

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  function cancelRequest() {
    controller.abort();
  }

  if (signal?.aborted) {
    controller.abort();
  }

  signal?.addEventListener(
    "abort",
    cancelRequest,
    { once: true }
  );

  try {
    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(
      `${baseUrl}${path}${buildQueryString(query)}`,
      {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body),

        signal: controller.signal,
        cache: "no-store",
      }
    );

    let payload;

    try {
      payload = await response.json();
    } catch (error) {
      if (error.name === "AbortError") throw error;

      throw new ApiError(
        "The server returned an invalid response.",
        response.status,
        "INVALID_RESPONSE"
      );
    }

    if (!response.ok || payload?.success === false) {
      throw new ApiError(
        payload?.error?.message ||
          payload?.message ||
          "The request failed.",

        response.status,

        payload?.error?.code ||
          `HTTP_${response.status}`,

        payload?.data ||
          payload?.error?.data ||
          null
      );
    }

    if (
      payload?.success !== true ||
      !payload.data ||
      typeof payload.data !== "object"
    ) {
      throw new ApiError(
        "Unexpected API response format.",
        response.status,
        "INVALID_RESPONSE"
      );
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (error.name === "AbortError") {
      throw new ApiError(
        signal?.aborted
          ? "Request cancelled."
          : "The request timed out.",

        0,

        signal?.aborted
          ? "REQUEST_CANCELLED"
          : "REQUEST_TIMEOUT"
      );
    }

    throw new ApiError(
      "Unable to connect to the GatePass API.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeout);

    signal?.removeEventListener(
      "abort",
      cancelRequest
    );
  }
}

// Issue a new attendee credential.
export function issuePass({
  name,
  email,
  rollNo,
  tier,
}) {
  return apiRequest("/passes", {
    method: "POST",

    body: {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      rollNo: String(rollNo || "").trim(),
      tier,
    },
  });
}

// Retrieve the authenticated guest's credential.
export function getMyPass(signal) {
  return apiRequest("/passes/me", { signal });
}

// Retrieve a page of attendee records.
export function listPasses({
  search = "",
  filter = "all",
  limit = 20,
  cursor,
  signal,
} = {}) {
  return apiRequest("/passes", {
    query: {
      search,
      filter,
      limit,
      cursor,
    },

    signal,
  });
}

// Retrieve a genuine signed QR credential.
export function getPassQR(passId) {
  return apiRequest(
    `/passes/${encodeURIComponent(passId)}/qr`
  );
}

// Retrieve official attendance statistics.
export function getStats(signal) {
  return apiRequest("/stats", { signal });
}

// Verify a QR credential at a selected gate.
export function verifyQR(qrPayload, gateId) {
  if (
    typeof qrPayload !== "string" ||
    !qrPayload.trim()
  ) {
    throw new ApiError(
      "A QR credential is required.",
      400,
      "INVALID_QR"
    );
  }

  return apiRequest("/gate/verify", {
    method: "POST",

    body: {
      qrPayload: qrPayload.trim(),
      gateId,
    },
  });
}

// Verify a manually entered Pass ID.
export function verifyPassId(passId, gateId) {
  return apiRequest("/gate/verify", {
    method: "POST",

    body: {
      passId: String(passId).trim().toUpperCase(),
      gateId,
    },
  });
}

// Confirm entry using the guest's private PIN.
export async function confirmEntry({
  passId,
  pin,
  gateId,
  challengeId,
}) {
  if (!/^\d{6}$/.test(String(pin))) {
    throw new ApiError(
      "Enter a six-digit PIN.",
      400,
      "INVALID_PIN"
    );
  }

  if (!passId || !gateId || !challengeId) {
    throw new ApiError(
      "Verification challenge is missing.",
      400,
      "CHALLENGE_MISMATCH"
    );
  }

  const result = await apiRequest("/gate/confirm", {
    method: "POST",

    body: {
      passId,
      pin: String(pin),
      gateId,
      challengeId,
    },
  });

  if (result.outcome !== "ENTRY_GRANTED") {
    throw new ApiError(
      "Entry has not been authorized.",
      409,
      "ENTRY_NOT_GRANTED",
      result
    );
  }

  return result;
}

// Retrieve recent audit records.
export function getAudit({
  since,
  limit = 50,
  cursor,
  signal,
} = {}) {
  return apiRequest("/audit", {
    query: {
      since,
      limit,
      cursor,
    },

    signal,
  });
}

// Request an audited administrator override.
export function unlockPass(passId, reason) {
  const normalizedReason = String(reason || "").trim();

  if (
    normalizedReason.length < 5 ||
    normalizedReason.length > 300
  ) {
    throw new ApiError(
      "Override reason must contain 5–300 characters.",
      400,
      "INVALID_REASON"
    );
  }

  return apiRequest("/passes/unlock", {
    method: "POST",

    body: {
      passId,
      reason: normalizedReason,
    },
  });
}