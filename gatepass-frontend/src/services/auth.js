/**
 * AWS Cognito authentication service.
 * Handles registration, login and account recovery.
 */

import { Amplify } from "aws-amplify";

import {
  signUp,
  confirmSignUp,
  resendSignUpCode,
  signIn,
  confirmSignIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  fetchUserAttributes,
  resetPassword,
  confirmResetPassword,
} from "aws-amplify/auth";

import {
  ENV,
  isAuthConfigured,
} from "../config/env.js";

let configured = false;

// Initialize Amplify once.
export function configureAuth() {
  if (configured) return true;

  if (!isAuthConfigured()) {
    console.warn("Cognito configuration is missing.");
    return false;
  }

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: ENV.COGNITO_USER_POOL_ID,
        userPoolClientId: ENV.COGNITO_CLIENT_ID,

        loginWith: {
          email: true,
        },
      },
    },
  });

  configured = true;

  return true;
}

// Prevent authentication without valid configuration.
function requireAuthConfiguration() {
  if (!configureAuth()) {
    throw new Error("AWS Cognito is not configured.");
  }
}

// Normalize and validate a university email address.
export function normalizeEmail(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();

  if (
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@kiit\.ac\.in$/.test(
      normalized
    )
  ) {
    throw new Error("Use a valid @kiit.ac.in email address.");
  }

  return normalized;
}

// Register a new guest account.
export async function registerGuest(email, password) {
  requireAuthConfiguration();

  const username = normalizeEmail(email);

  if (password.length < 8) {
    throw new Error(
      "Password must contain at least eight characters."
    );
  }

  return signUp({
    username,
    password,

    options: {
      userAttributes: {
        email: username,
      },
    },
  });
}

// Confirm a newly registered account.
export async function verifyEmail(email, code) {
  requireAuthConfiguration();

  return confirmSignUp({
    username: normalizeEmail(email),
    confirmationCode: String(code).trim(),
  });
}

// Request another email verification code.
export async function resendVerificationCode(email) {
  requireAuthConfiguration();

  return resendSignUpCode({
    username: normalizeEmail(email),
  });
}

// Authenticate a registered user.
export async function login(email, password) {
  requireAuthConfiguration();

  const result = await signIn({
    username: normalizeEmail(email),
    password,
  });

  if (!result.isSignedIn) {
    return {
      isSignedIn: false,
      nextStep: result.nextStep,
    };
  }

  return {
    isSignedIn: true,
    user: await getAuthenticatedUser(),
  };
}

// Complete an additional Cognito login challenge.
export async function completeLogin(response) {
  requireAuthConfiguration();

  const result = await confirmSignIn({
    challengeResponse: String(response),
  });

  if (!result.isSignedIn) {
    return {
      isSignedIn: false,
      nextStep: result.nextStep,
    };
  }

  return {
    isSignedIn: true,
    user: await getAuthenticatedUser(),
  };
}

// End the current authentication session.
export async function logout() {
  requireAuthConfiguration();

  await signOut();
}

// Retrieve the access token for API authorization.
export async function getAccessToken() {
  requireAuthConfiguration();

  const session = await fetchAuthSession();

  const token = session.tokens?.accessToken;

  if (!token) {
    throw new Error("Please sign in first.");
  }

  return token.toString();
}

// Retrieve the current user and Cognito group membership.
export async function getAuthenticatedUser() {
  if (!configureAuth()) return null;

  let currentUser;

  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    if (
      error.name === "UserUnAuthenticatedException" ||
      error.name === "NotAuthorizedException"
    ) {
      return null;
    }

    throw error;
  }

  const session = await fetchAuthSession();

  const token = session.tokens?.accessToken;

  if (!token) return null;

  const attributes = await fetchUserAttributes();

  const rawGroups = token.payload["cognito:groups"];

  const groups = Array.isArray(rawGroups)
    ? rawGroups
    : [];

  return {
    userId: currentUser.userId,
    username: currentUser.username,
    email: attributes.email || "",
    emailVerified:
      attributes.email_verified === "true",

    groups,

    isAdmin: groups.includes("admin"),
    isGuest: groups.includes("guest"),
  };
}

// Send a password recovery code.
export async function requestPasswordReset(email) {
  requireAuthConfiguration();

  return resetPassword({
    username: normalizeEmail(email),
  });
}

// Complete password recovery.
export async function completePasswordReset(
  email,
  code,
  newPassword
) {
  requireAuthConfiguration();

  if (newPassword.length < 8) {
    throw new Error(
      "Password must contain at least eight characters."
    );
  }

  return confirmResetPassword({
    username: normalizeEmail(email),
    confirmationCode: String(code).trim(),
    newPassword,
  });
}

// Convert common Cognito errors into readable messages.
export function getAuthErrorMessage(error) {
  const messages = {
    NotAuthorizedException:
      "Incorrect credentials or expired session.",

    UserNotFoundException:
      "Unable to authenticate this account.",

    UsernameExistsException:
      "An account already exists for this email.",

    UserNotConfirmedException:
      "Verify your email before signing in.",

    CodeMismatchException:
      "The verification code is incorrect.",

    ExpiredCodeException:
      "The verification code has expired.",

    InvalidPasswordException:
      "Password does not satisfy the security requirements.",

    LimitExceededException:
      "Too many requests. Please try again later.",

    TooManyRequestsException:
      "Too many requests. Please try again later.",
  };

  return (
    messages[error?.name] ||
    error?.message ||
    "Authentication failed."
  );
}