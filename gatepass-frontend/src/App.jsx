/**
 * GatePass 2FA — Main application.
 *
 * Connects visual components, authentication,
 * AWS services, themes, floating navigation
 * and interactive features.
 */

import React, {
  useState,
  useEffect,
  useCallback,
  memo,
} from "react";

import { X } from "lucide-react";

// Application context
import StagePhotoContext from "./context/StagePhotoContext.js";

// Application hooks
import useGatePass from "./hooks/useGatePass.js";
import useScrollAndPointer from "./hooks/useScrollAndPointer.js";
import useConcertPhotos from "./hooks/useConcertPhotos.js";

// Layout components
import Header from "./components/layout/Header.jsx";
import Footer from "./components/layout/Footer.jsx";
import BackgroundLayers from "./components/layout/BackgroundLayers.jsx";

// Common components
import BackToTop from "./components/common/BackToTop.jsx";
import SignOutModal from "./components/common/SignOutModal.jsx";

// Website sections
import HeroSection from "./components/sections/HeroSection.jsx";
import ConcertInfoSection from "./components/sections/ConcertInfoSection.jsx";
import VerifyPassSection from "./components/sections/VerifyPassSection.jsx";
import DigitalPassSection from "./components/sections/DigitalPassSection.jsx";
import ExperienceSection from "./components/sections/ExperienceSection.jsx";

// Administrator dashboard
import AdminDrawer from "./components/admin/AdminDrawer.jsx";

// Cognito authentication services
import {
  registerGuest,
  verifyEmail,
  resendVerificationCode,
  requestPasswordReset,
  completePasswordReset,
  getAuthErrorMessage,
} from "./services/auth.js";

// Shared authentication input styles.
const INPUT_CLASS = `
  w-full p-3
  border border-[#8C7130]/50
  bg-[#101010]
  text-[#F5F1E8]
  focus:outline-none
  focus:border-[#D4AF37]
  disabled:opacity-50
`;

// Shared authentication navigation styles.
const LINK_CLASS = `
  text-xs text-[#D4AF37]
  underline underline-offset-4
  disabled:opacity-50
`;

// Authentication workflow titles.
const AUTH_TITLES = {
  login: "Sign in",
  register: "Create guest account",
  verify: "Verify email",
  reset: "Recover password",
  resetConfirm: "Set new password",
  challenge: "Complete sign-in",
};

/**
 * Isolate cinematic background animations.
 *
 * Scroll updates affect this component rather
 * than re-rendering the entire application.
 */
const AnimatedBackground = memo(
  function AnimatedBackground({ isDark }) {
    const motion = useScrollAndPointer();

    return (
      <BackgroundLayers
        isDark={isDark}
        {...motion}
      />
    );
  }
);

/**
 * Isolate the hero's pointer and scroll animations.
 */
const AnimatedHero = memo(
  function AnimatedHero({
    isDark,
    heroShowcaseKey,
    setHeroShowcaseKey,
  }) {
    const motion = useScrollAndPointer();

    return (
      <HeroSection
        isDark={isDark}
        {...motion}
        heroShowcaseKey={heroShowcaseKey}
        setHeroShowcaseKey={setHeroShowcaseKey}
      />
    );
  }
);

/**
 * Detect touch devices without tracking
 * continuous scroll or pointer movement.
 */
function useTouchDevice() {
  const [isTouchDevice, setIsTouchDevice] =
    useState(() =>
      typeof window !== "undefined"
        ? window.matchMedia("(pointer: coarse)").matches
        : false
    );

  useEffect(() => {
    const query = window.matchMedia(
      "(pointer: coarse)"
    );

    function updateDevice() {
      setIsTouchDevice(query.matches);
    }

    updateDevice();

    query.addEventListener(
      "change",
      updateDevice
    );

    return () => {
      query.removeEventListener(
        "change",
        updateDevice
      );
    };
  }, []);

  return isTouchDevice;
}

/**
 * Authentication dialog.
 *
 * Handles registration, login, email verification,
 * password recovery and Cognito challenges.
 */
function AuthDialog({
  gatePass,
  onClose,
}) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  /**
   * Switch authentication workflows and
   * clear sensitive input values.
   */
  function switchMode(nextMode) {
    setMode(nextMode);
    setPassword("");
    setCode("");
    setError("");
    setMessage("");
  }

  /**
   * Prevent background scrolling while
   * the authentication dialog is open.
   */
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  /**
   * Interpret Cognito's sign-in response.
   */
  function finishLogin(result) {
    if (
      result?.isSignedIn === true ||
      result === true
    ) {
      onClose();
      return;
    }

    const step =
      result?.nextStep?.signInStep;

    // Account email has not been verified.
    if (step === "CONFIRM_SIGN_UP") {
      switchMode("verify");
      return;
    }

    // Cognito requires a password reset.
    if (step === "RESET_PASSWORD") {
      switchMode("reset");
      return;
    }

    // Supported additional authentication challenges.
    const supportedChallenges = [
      "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED",
      "CONFIRM_SIGN_IN_WITH_SMS_CODE",
      "CONFIRM_SIGN_IN_WITH_EMAIL_CODE",
      "CONFIRM_SIGN_IN_WITH_TOTP_CODE",
    ];

    if (supportedChallenges.includes(step)) {
      setChallenge(step);
      switchMode("challenge");
      return;
    }

    if (step === "DONE") {
      onClose();
      return;
    }

    // Never bypass an unsupported authentication step.
    setError(
      step
        ? `Unsupported sign-in step: ${step}. Contact the administrator.`
        : "Sign-in not confirmed. Please try again."
    );
  }

  /**
   * Execute the selected authentication operation.
   */
  async function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      switch (mode) {

        // Sign in to an existing account.
        case "login": {
          const result =
            await gatePass.login(
              email,
              password
            );

          finishLogin(result);

          break;
        }

        // Register a new guest account.
        case "register": {
          const result =
            await registerGuest(
              email,
              password
            );

          if (result.isSignUpComplete) {
            switchMode("login");

            setMessage(
              "Account created. Sign in to continue."
            );
          } else {
            switchMode("verify");

            setMessage(
              "Enter the verification code sent to your KIIT email."
            );
          }

          break;
        }

        // Confirm the institutional email address.
        case "verify": {
          await verifyEmail(email, code);

          switchMode("login");

          setMessage(
            "Email verified. Sign in to continue."
          );

          break;
        }

        // Request a password recovery code.
        case "reset": {
          await requestPasswordReset(email);

          switchMode("resetConfirm");

          setMessage(
            "Enter the recovery code sent to your email."
          );

          break;
        }

        // Confirm the new password.
        case "resetConfirm": {
          await completePasswordReset(
            email,
            code,
            password
          );

          switchMode("login");

          setMessage(
            "Password updated. Sign in again."
          );

          break;
        }

        // Complete an additional Cognito challenge.
        case "challenge": {
          const response =
            challenge ===
            "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED"
              ? password
              : code;

          const result =
            await gatePass.completeLogin(
              response
            );

          finishLogin(result);

          break;
        }

        default:
          setError(
            "Invalid authentication operation."
          );
      }
    } catch (err) {
      setError(
        getAuthErrorMessage(err)
      );
    } finally {
      setBusy(false);
    }
  }

  /**
   * Request another email verification code.
   */
  async function handleResendCode() {
    if (busy || !email.trim()) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await resendVerificationCode(email);

      setMessage(
        "Verification code requested. Check your inbox."
      );
    } catch (err) {
      setError(
        getAuthErrorMessage(err)
      );
    } finally {
      setBusy(false);
    }
  }

  // Determine which authentication inputs are needed.
  const newPasswordRequired =
    mode === "challenge" &&
    challenge ===
      "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED";

  const needsPassword =
    [
      "login",
      "register",
      "resetConfirm",
    ].includes(mode) ||
    newPasswordRequired;

  const needsCode =
    [
      "verify",
      "resetConfirm",
    ].includes(mode) ||
    (
      mode === "challenge" &&
      !newPasswordRequired
    );

  return (
    <div
      className="
        fixed inset-0 z-[110]
        bg-black/80 backdrop-blur-sm
        flex items-center justify-center
        p-4
      "
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="
          w-full max-w-md
          max-h-[90vh]
          overflow-y-auto
          bg-[#050505]
          border border-[#8C7130]
          p-6 sm:p-8
          text-[#F5F1E8]
          space-y-5
          shadow-[0_20px_80px_rgba(0,0,0,0.8)]
        "
      >
        {/* Authentication heading */}
        <div
          className="
            flex items-center
            justify-between gap-3
          "
        >
          <h2
            id="auth-title"
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className="text-3xl font-semibold"
          >
            {AUTH_TITLES[mode]}
          </h2>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close authentication dialog"
            className="
              text-[#D4AF37]
              disabled:opacity-50
            "
          >
            <X size={22} />
          </button>
        </div>

        <p
          className="
            text-xs text-[#D4AF37]
            font-mono tracking-widest
          "
        >
          GATEPASS 2FA · KIIT ACCOUNT
        </p>

        {/* Authentication form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {/* Institutional email address */}
          {mode !== "challenge" && (
            <label className="block text-xs space-y-2">
              <span>KIIT email address</span>

              <input
                autoFocus
                type="email"
                autoComplete="email"
                required
                value={email}
                disabled={busy}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="student@kiit.ac.in"
                className={INPUT_CLASS}
              />
            </label>
          )}

          {/* Email or authentication code */}
          {needsCode && (
            <label className="block text-xs space-y-2">
              <span>Verification code</span>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                disabled={busy}
                onChange={(event) =>
                  setCode(event.target.value)
                }
                placeholder="Enter verification code"
                className={INPUT_CLASS}
              />
            </label>
          )}

          {/* Password input */}
          {needsPassword && (
            <label className="block text-xs space-y-2">
              <span>
                {mode === "login"
                  ? "Password"
                  : "New password"}
              </span>

              <input
                type="password"
                required
                minLength={
                  mode === "login"
                    ? undefined
                    : 8
                }
                autoComplete={
                  mode === "login"
                    ? "current-password"
                    : "new-password"
                }
                value={password}
                disabled={busy}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Enter password"
                className={INPUT_CLASS}
              />
            </label>
          )}

          {/* Authentication errors */}
          {(
            error ||
            (
              gatePass.authError &&
              mode === "login"
            )
          ) && (
            <p
              role="alert"
              className="
                p-3 text-xs
                border border-red-500/40
                bg-red-500/10
                text-red-300
              "
            >
              {error || gatePass.authError}
            </p>
          )}

          {/* Authentication success message */}
          {message && (
            <p
              role="status"
              className="
                p-3 text-xs
                border border-[#D4AF37]/35
                bg-[#D4AF37]/5
                text-[#F2D88A]
              "
            >
              {message}
            </p>
          )}

          {/* Submit current operation */}
          <button
            type="submit"
            disabled={busy}
            className="
              w-full py-3.5
              bg-[#D4AF37]
              hover:bg-[#F2D88A]
              text-[#050505]
              font-semibold
              disabled:opacity-50
              disabled:cursor-not-allowed
              transition
            "
          >
            {busy
              ? "Processing..."
              : AUTH_TITLES[mode]}
          </button>
        </form>

        {/* Authentication workflow navigation */}
        <div
          className="
            flex flex-wrap gap-4
            pt-3
            border-t border-[#8C7130]/30
          "
        >
          {mode === "login" ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  switchMode("register")
                }
                className={LINK_CLASS}
              >
                Register
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  switchMode("verify")
                }
                className={LINK_CLASS}
              >
                Verify email
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  switchMode("reset")
                }
                className={LINK_CLASS}
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                switchMode("login")
              }
              className={LINK_CLASS}
            >
              Back to sign-in
            </button>
          )}

          {/* Request another verification code */}
          {mode === "verify" && (
            <button
              type="button"
              disabled={
                busy ||
                !email.trim()
              }
              onClick={handleResendCode}
              className={LINK_CLASS}
            >
              Resend code
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/**
 * Main GatePass application.
 *
 * Connects authentication, themes, visual
 * components and administrator controls.
 */
export default function App() {

  // ==============================
  // APPLICATION STATE
  // ==============================

  const [theme, setTheme] =
    useState("dark");

  const [
    adminDrawerOpen,
    setAdminDrawerOpen,
  ] = useState(false);

  const [authOpen, setAuthOpen] =
    useState(false);

  const [signOutOpen, setSignOutOpen] = useState(false);

  const isDark =
    theme === "dark";

  // ==============================
  // APPLICATION HOOKS
  // ==============================

  // Detect touch-oriented devices.
  const isTouchDevice =
    useTouchDevice();

  // Concert photograph loading and selection.
  const photos =
    useConcertPhotos();

  // Authentication and AWS operations.
  const gatePass =
    useGatePass({
      guestVisible: true,
      adminVisible: adminDrawerOpen,
    });

  // ==============================
  // APPLICATION HANDLERS
  // ==============================

  /**
   * Open the authentication dialog.
   */
  const openLogin = useCallback(() => {
    setAuthOpen(true);
  }, []);

  /**
   * Close the authentication dialog.
   */
  const closeLogin = useCallback(() => {
    setAuthOpen(false);
  }, []);

  /**
   * Close the administrator dashboard.
   */
  const closeAdminDrawer = useCallback(() => {
    setAdminDrawerOpen(false);
  }, []);

  /**
   * Sign out through Cognito and close
   * administrator-only interfaces.
   */
  async function handleLogout() {
    await gatePass.logout();
    setAdminDrawerOpen(false);
    setAuthOpen(false);
    setSignOutOpen(false);
  }

  // ==============================
  // SESSION MANAGEMENT
  // ==============================

  /**
   * Close privileged interfaces if administrator
   * authorization is no longer available.
   */
  useEffect(() => {
    if (!gatePass.isAdmin) {
      setAdminDrawerOpen(false);
    }
  }, [gatePass.isAdmin]);

  /**
   * Close login after successful authentication.
   */
  useEffect(() => {
    if (gatePass.user) {
      setAuthOpen(false);
    }
  }, [gatePass.user]);

  // ==============================
  // MAIN WEBSITE
  // ==============================

  return (
    <StagePhotoContext.Provider
      value={photos.resolvedPhotos}
    >
      <div
        id="gatepass-app"
        className={`
          relative min-h-screen

          overflow-x-clip

          transition-colors duration-500

          selection:bg-[#D4AF37]
          selection:text-[#050505]

          ${
            isDark
              ? "dark bg-[#050505] text-[#F5F1E8]"
              : "bg-[#FAF6EE] text-[#14110E]"
          }
        `}
      >
        {/* Dynamic sticky-header navigation offsets */}
        <style>{`
          #gatepass-app #hero,
          #gatepass-app #concert-info,
          #gatepass-app #verify-pass,
          #gatepass-app #digital-pass,
          #gatepass-app #the-experience {
            scroll-margin-top:
              var(--gatepass-header-offset, 140px);
          }

          @media (prefers-reduced-motion: reduce) {
            html {
              scroll-behavior: auto !important;
            }
          }
        `}</style>

        {/* Cinematic background effects */}
        <AnimatedBackground
          isDark={isDark}
        />

        {/* Rounded floating navigation header */}
        <Header
          isDark={isDark}
          setTheme={setTheme}
          {...photos}
          setAdminDrawerOpen={setAdminDrawerOpen}
          user={gatePass.user}
          isAdmin={gatePass.isAdmin}
          authLoading={gatePass.authLoading}
          onLogin={openLogin}
          onLogout={() => setSignOutOpen(true)}
        />

        {/* Main website sections */}
        <main>

          {/* Landing page */}
          <AnimatedHero
            isDark={isDark}
            heroShowcaseKey={
              photos.heroShowcaseKey
            }
            setHeroShowcaseKey={
              photos.setHeroShowcaseKey
            }
          />

          {/* Event details */}
          <ConcertInfoSection
            isDark={isDark}
          />

          {/* Administrator gate terminal */}
          <VerifyPassSection
            isDark={isDark}
            gatePass={gatePass}
            onLogin={openLogin}
          />

          {/* Guest digital credential */}
          <DigitalPassSection
            isDark={isDark}
            gatePass={gatePass}
            isTouchDevice={isTouchDevice}
            onLogin={openLogin}
          />

          {/* Three-act concert gallery */}
          <ExperienceSection
            isDark={isDark}
          />

        </main>

        {/* Cinematic footer */}
        <Footer />

        {/* Floating Back to Top button */}
        <BackToTop
          isDark={isDark}
        />

        {/* Administrator dashboard */}
        <AdminDrawer
          open={adminDrawerOpen}
          onClose={closeAdminDrawer}
          gatePass={gatePass}
        />

        {/* Sign-out confirmation dialog */}
        {signOutOpen && gatePass.user && (
          <SignOutModal
            isDark={isDark}
            onClose={() => setSignOutOpen(false)}
            onConfirm={handleLogout}
          />
        )}

        {/* Authentication dialog */}
        {authOpen && !gatePass.user && (
          <AuthDialog
            gatePass={gatePass}
            onClose={closeLogin}
          />
        )}
      </div>
    </StagePhotoContext.Provider>
  );
}