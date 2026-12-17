/**
 * GatePass 2FA — Administrator dashboard.
 *
 * Provides attendance statistics, credential issuance,
 * attendee management, QR viewing, PIN unlocking
 * and live security audit logs.
 *
 * All database operations are performed through
 * useGatePass.js and the AWS backend.
 */

import React, {
  useState,
  useMemo,
  useEffect,
  useRef,
} from "react";

import {
  X,
  Plus,
  Search,
  Terminal,
  RefreshCw,
  QrCode,
  Unlock,
  ShieldCheck,
  AlertTriangle,
  Users,
  UserCheck,
  Clock,
  ShieldAlert,
  LoaderCircle,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

import PendingPassesTable from "./PendingPassesTable.jsx";
import usePendingPasses from "../../hooks/usePendingPasses.js";

import LuxuryGoldQR
  from "../common/LuxuryGoldQR.jsx";

import {
  PASS_TIERS,
  ROSTER_FILTERS,
  getTierLabel,
  getAuditEventLabel,
} from "../../data/uiContent.js";

import {
  formatDateTime,
} from "../../utils/time.js";

// Shared styles for administrator form inputs.
const INPUT_CLASS = `
  w-full px-3 py-3
  bg-[#050505]
  border border-[#8C7130]/40
  text-[#F5F1E8]
  text-sm outline-none
  focus:border-[#D4AF37]
  placeholder:text-[#8C7130]/60
  disabled:opacity-50
`;

// Shared styles for secondary buttons.
const BUTTON_CLASS = `
  inline-flex items-center
  justify-center gap-2
  px-4 py-2
  border border-[#8C7130]/50
  text-[#D4AF37]
  font-mono text-[10px]
  tracking-wider
  hover:border-[#D4AF37]
  hover:bg-[#D4AF37]/5
  disabled:opacity-50
  disabled:cursor-not-allowed
  transition
`;

/**
 * Display a consistent administrator section heading.
 */
function SectionHeading({
  icon: Icon,
  title,
  subtitle,
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <Icon
        size={20}
        className="text-[#D4AF37] shrink-0"
      />

      <div>
        <h3
          className="
            text-sm font-semibold
            tracking-widest uppercase
            text-[#F2D88A]
          "
        >
          {title}
        </h3>

        {subtitle && (
          <p
            className="
              text-xs mt-1
              text-[#F5F1E8]/45
            "
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Display the four live attendance statistics.
 */
function StatisticsCards({ stats }) {
  const cards = [
    {
      label: "TOTAL INVITED",
      value: stats?.totalInvited ?? 0,
      icon: Users,
      color: "text-[#D4AF37]",
    },

    {
      label: "VERIFIED CHECK-INS",
      value: stats?.verifiedCheckIns ?? 0,
      icon: UserCheck,
      color: "text-emerald-400",
    },

    {
      label: "PENDING ARRIVALS",
      value: stats?.pendingArrivals ?? 0,
      icon: Clock,
      color: "text-amber-400",
    },

    {
      label: "BLOCKED DUPLICATES",
      value: stats?.blockedDuplicates ?? 0,
      icon: ShieldAlert,
      color: "text-red-400",
    },
  ];

  return (
    <div
      className="
        grid grid-cols-2
        lg:grid-cols-4
        gap-3
      "
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.label}
            className="
              p-4
              bg-[#101010]
              border border-[#8C7130]/35
            "
          >
            <Icon
              size={19}
              className={card.color}
            />

            <div
              className={`
                mt-3 text-3xl
                font-semibold font-mono
                ${card.color}
              `}
            >
              {card.value}
            </div>

            <span
              className="
                block mt-2
                font-mono text-[9px]
                tracking-wider
                text-[#F5F1E8]/50
              "
            >
              {card.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Create a new attendee credential.
 *
 * The backend generates the unique Pass ID,
 * QR signature and initial credential status.
 */
function IssuePassForm({ gatePass, onIssued }) {
  const {
    issueForm,
    setIssueForm,
    issueMessage,
    handleIssuePass,
  } = gatePass;

  const [submitting, setSubmitting] =
    useState(false);

  // Update one field without replacing the entire form.
  function updateField(field, value) {
    setIssueForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Submit the credential issuance request.
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);

    try {
      await handleIssuePass(onIssued);
    } finally {
      setSubmitting(false);
    }
  }

  // Support either a string or structured status message.
  const message =
    typeof issueMessage === "string"
      ? issueMessage
      : issueMessage?.message;

  const failed =
    issueMessage?.type === "error" ||
    issueMessage?.success === false;

  return (
    <section
      className="
        p-5 bg-[#101010]
        border border-[#8C7130]/35
      "
    >
      <SectionHeading
        icon={Plus}
        title="Issue New Credential"
        subtitle="Register an attendee and generate a signed concert pass."
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* Attendee name */}
        <div>
          <label
            htmlFor="issue-name"
            className="
              block mb-2
              font-mono text-[10px]
              tracking-widest
              text-[#8C7130]
            "
          >
            ATTENDEE FULL NAME
          </label>

          <input
            id="issue-name"
            type="text"
            required
            maxLength={100}
            value={issueForm.name}
            disabled={submitting}
            onChange={(event) =>
              updateField(
                "name",
                event.target.value
              )
            }
            placeholder="Enter attendee name"
            className={INPUT_CLASS}
          />
        </div>

        {/* Verified email */}
        <div>
          <label
            htmlFor="issue-email"
            className="
              block mb-2
              font-mono text-[10px]
              tracking-widest
              text-[#8C7130]
            "
          >
            EMAIL ADDRESS
          </label>

          <input
            id="issue-email"
            type="email"
            required
            value={issueForm.email}
            disabled={submitting}
            onChange={(event) =>
              updateField(
                "email",
                event.target.value
              )
            }
            placeholder="name@example.com"
            className={INPUT_CLASS}
          />

          <p className="mt-2 text-[10px] text-[#F5F1E8]/40">
            The credential is linked to this
            verified email address.
          </p>
        </div>

        {/* Optional student roll number */}
        <div>
          <label
            htmlFor="issue-roll"
            className="
              block mb-2
              font-mono text-[10px]
              tracking-widest
              text-[#8C7130]
            "
          >
            ROLL NUMBER · OPTIONAL
          </label>

          <input
            id="issue-roll"
            type="text"
            value={issueForm.rollNo || ""}
            disabled={submitting}
            onChange={(event) =>
              updateField(
                "rollNo",
                event.target.value
              )
            }
            placeholder="Enter roll number"
            className={INPUT_CLASS}
          />
        </div>

        {/* Credential category */}
        <div>
          <label
            htmlFor="issue-tier"
            className="
              block mb-2
              font-mono text-[10px]
              tracking-widest
              text-[#8C7130]
            "
          >
            PASS CATEGORY
          </label>

          <select
            id="issue-tier"
            value={issueForm.tier}
            disabled={submitting}
            onChange={(event) =>
              updateField(
                "tier",
                event.target.value
              )
            }
            className={INPUT_CLASS}
          >
            {PASS_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {getTierLabel(tier)}
              </option>
            ))}
          </select>
        </div>

        {/* Submit issuance request */}
        <button
          type="submit"
          disabled={
            submitting ||
            !issueForm.name.trim() ||
            !issueForm.email.trim()
          }
          className="
            w-full py-3.5
            bg-[#D4AF37]
            hover:bg-[#F2D88A]
            text-[#050505]
            font-mono text-xs
            font-bold tracking-widest
            flex items-center
            justify-center gap-2
            disabled:opacity-50
            disabled:cursor-not-allowed
            transition
          "
        >
          {submitting ? (
            <LoaderCircle
              size={16}
              className="animate-spin"
            />
          ) : (
            <Plus size={16} />
          )}

          {submitting
            ? "ISSUING CREDENTIAL..."
            : "GENERATE SIGNED PASS"}
        </button>

        {/* Backend response message */}
        {message && (
          <div
            role="status"
            className={`
              p-3 border
              text-xs leading-relaxed
              ${
                failed
                  ? "border-red-500/40 bg-red-500/10 text-red-400"
                  : "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F2D88A]"
              }
            `}
          >
            {message}
          </div>
        )}
      </form>
    </section>
  );
}

/**
 * Display the selected attendee's signed QR credential.
 *
 * Administrators can view QR credentials,
 * but cannot retrieve guest PINs.
 */
function QRViewer({
  credential,
  onClose,
}) {
  if (!credential) return null;

  const redeemed =
    credential.status === "CHECKED_IN";

  return (
    <section
      className="
        p-5
        bg-[#101010]
        border border-[#D4AF37]/50
      "
    >
      <div
        className="
          flex items-center
          justify-between gap-3 mb-5
        "
      >
        <h3
          className="
            font-mono text-xs
            tracking-widest
            text-[#D4AF37]
          "
        >
          SIGNED QR CREDENTIAL
        </h3>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR viewer"
          className="
            text-[#8C7130]
            hover:text-[#D4AF37]
          "
        >
          <X size={19} />
        </button>
      </div>

      <div
        className="
          flex flex-col
          items-center text-center
          gap-4
        "
      >
        <LuxuryGoldQR
          value={credential.qrPayload}
          size={220}
          locked={redeemed}
        />

        <div>
          <p
            className="
              text-[#F5F1E8]
              font-semibold
            "
          >
            {credential.name}
          </p>

          <p
            className="
              font-mono text-xs
              text-[#D4AF37] mt-1
              break-all
            "
          >
            {credential.passId}
          </p>

          <p
            className="
              font-mono text-[10px]
              text-[#8C7130] mt-2
            "
          >
            {getTierLabel(credential.tier)}
          </p>
        </div>

        <span
          className={`
            px-3 py-2 border
            font-mono text-[10px]
            ${
              redeemed
                ? "border-red-500/40 text-red-400"
                : "border-[#D4AF37]/40 text-[#D4AF37]"
            }
          `}
        >
          {redeemed
            ? "REDEEMED · 1/1 USED"
            : "INVITED · 0/1 USED"}
        </span>

        <p
          className="
            text-[10px]
            text-[#F5F1E8]/45
            leading-relaxed
          "
        >
          QR possession alone does not
          authorize entry. The attendee's
          temporary PIN is also required.
        </p>
      </div>
    </section>
  );
}

/**
 * Display a credential's redemption status.
 */
function PassStatus({ pass }) {
  const redeemed =
    pass.status === "CHECKED_IN";

  return (
    <div className="space-y-1">
      <span
        className={`
          inline-block px-2 py-1
          border font-mono text-[9px]
          whitespace-nowrap
          ${
            redeemed
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-400"
              : "border-[#D4AF37]/35 bg-[#D4AF37]/5 text-[#D4AF37]"
          }
        `}
      >
        {redeemed
          ? "CHECKED IN · 1/1"
          : pass.status === "INVITED"
            ? "INVITED · 0/1"
            : pass.status}
      </span>

      {redeemed && pass.checkedInAt && (
        <p
          className="
            text-[10px]
            text-[#F5F1E8]/45
          "
        >
          {formatDateTime(pass.checkedInAt)}
        </p>
      )}
    </div>
  );
}

/**
 * Render one attendee row in the roster.
 */
function RosterRow({
  pass,
  onViewQR,
  onUnlock,
  qrLoadingId,
}) {
  const duplicateCount =
    Number(pass.duplicateCount || 0);

  const flagged =
    duplicateCount > 0;

  const canUnlock =
    pass.status === "INVITED" &&
    Number(pass.failedPinAttempts || 0) >= 3;

  return (
    <tr
      className={`
        border-b border-[#8C7130]/20
        hover:bg-[#D4AF37]/5
        transition-colors
        ${
          flagged
            ? "bg-red-500/[0.04]"
            : ""
        }
      `}
    >
      {/* Attendee identity */}
      <td className="p-3">
        <div
          className="
            font-medium text-sm
            text-[#F5F1E8]
            break-words
          "
        >
          {pass.name}
        </div>

        <div
          className="
            mt-1 text-[10px]
            text-[#F5F1E8]/45
            break-all
          "
        >
          {pass.rollNo ||
            pass.emailOrRoll ||
            pass.email ||
            "—"}
        </div>
      </td>

      {/* Unique Pass ID */}
      <td
        className="
          p-3 font-mono text-xs
          text-[#D4AF37]
          whitespace-nowrap
        "
      >
        {pass.passId}
      </td>

      {/* Credential category */}
      <td
        className="
          p-3 text-xs
          text-[#F5F1E8]/75
        "
      >
        {getTierLabel(pass.tier)}
      </td>

      {/* Redemption status */}
      <td className="p-3">
        <PassStatus pass={pass} />
      </td>

      {/* Duplicate-entry count */}
      <td className="p-3">
        <span
          className={`
            font-mono text-xs
            ${
              flagged
                ? "text-red-400 font-bold"
                : "text-[#F5F1E8]/40"
            }
          `}
        >
          {duplicateCount}
        </span>

        {flagged && (
          <span
            className="
              block mt-1
              font-mono text-[9px]
              text-red-400
            "
          >
            FLAGGED
          </span>
        )}
      </td>

      {/* Administrator actions */}
      <td className="p-3">
        <div
          className="
            flex flex-col
            items-start gap-2
          "
        >
          <button
            type="button"
            disabled={
              qrLoadingId === pass.passId
            }
            onClick={() =>
              onViewQR(pass.passId)
            }
            className={BUTTON_CLASS}
          >
            {qrLoadingId === pass.passId ? (
              <LoaderCircle
                size={13}
                className="animate-spin"
              />
            ) : (
              <QrCode size={13} />
            )}

            VIEW QR
          </button>

          {canUnlock && (
            <button
              type="button"
              onClick={() => onUnlock(pass)}
              className="
                inline-flex items-center gap-2
                px-3 py-2
                border border-amber-500/40
                text-amber-400
                font-mono text-[10px]
                hover:bg-amber-500/10
              "
            >
              <Unlock size={13} />

              UNLOCK PIN
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

/**
 * Render the searchable and paginated attendee roster.
 */
function AttendeeRoster({
  gatePass,
  onUnlock,
}) {
  const {
    passes,
    rosterFilters,
    setRosterFilters,
    rosterLoading,
    rosterCursor,
    loadMorePasses,
    handleViewQR,
  } = gatePass;

  const [qrLoadingId, setQRLoadingId] =
    useState(null);

  const [nameAscending, setNameAscending] = useState(true);

  const sortedPasses = useMemo(() => [...passes].sort((a, b) => {
    const comparison = String(a.name || "").localeCompare(
      String(b.name || ""), undefined, { sensitivity: "base" }
    );
    return nameAscending ? comparison : -comparison;
  }), [passes, nameAscending]);

  // Request a signed QR credential from AWS.
  async function viewQR(passId) {
    if (qrLoadingId) return;

    setQRLoadingId(passId);

    try {
      await handleViewQR(passId);
    } finally {
      setQRLoadingId(null);
    }
  }

  // Update a roster search or filter parameter.
  function updateFilter(field, value) {
    setRosterFilters((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  return (
    <section
      className="
        p-5 bg-[#101010] min-w-0 flex flex-col lg:absolute lg:inset-0
        border border-[#8C7130]/35
      "
    >
      <SectionHeading
        icon={Users}
        title="Attendee Roster"
        subtitle="Search credentials, monitor entry status and inspect duplicate attempts."
      />

      {/* Search and filtering controls */}
      <div
        className="
          grid grid-cols-1
          sm:grid-cols-[1fr_180px]
          gap-3 mb-5 shrink-0
        "
      >
        <div className="relative">
          <Search
            size={16}
            className="
              absolute left-3 top-1/2
              -translate-y-1/2
              text-[#8C7130]
            "
          />

          <input
            type="search"
            aria-label="Search attendees"
            value={rosterFilters.search}
            onChange={(event) =>
              updateFilter(
                "search",
                event.target.value
              )
            }
            placeholder="Search name, Pass ID or roll number"
            className={`
              ${INPUT_CLASS}
              pl-10
            `}
          />
        </div>

        <select
          aria-label="Filter attendees"
          value={rosterFilters.filter}
          onChange={(event) =>
            updateFilter(
              "filter",
              event.target.value
            )
          }
          className={INPUT_CLASS}
        >
          {ROSTER_FILTERS.map((filter) => (
            <option
              key={filter.value}
              value={filter.value}
            >
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      {/* Scrollable attendee table */}
      <div className="min-h-0 max-h-[55vh] lg:max-h-none flex-1 overflow-auto">
        <table
          className="
            w-full min-w-[720px]
            text-left
          "
        >
          <thead className="sticky top-0 z-10 bg-[#101010]">
            <tr
              className="
                border-b
                border-[#8C7130]/40
                font-mono text-[9px]
                tracking-widest
                text-[#8C7130]
              "
            >
              <th scope="col" className="p-3" aria-sort={nameAscending ? "ascending" : "descending"}>
                <button
                  type="button"
                  onClick={() => setNameAscending(previous => !previous)}
                  className="inline-flex items-center gap-1 hover:text-[#D4AF37] focus-visible:outline focus-visible:outline-[#D4AF37]"
                  aria-label={`Sort attendee names ${nameAscending ? "descending" : "ascending"}`}
                >
                  ATTENDEE {nameAscending ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </th>

              <th className="p-3">
                PASS ID
              </th>

              <th className="p-3">
                CATEGORY
              </th>

              <th className="p-3">
                STATUS
              </th>

              <th className="p-3">
                DUPLICATES
              </th>

              <th className="p-3">
                ACTIONS
              </th>
            </tr>
          </thead>

          <tbody>
            {sortedPasses.map((pass) => (
              <RosterRow
                key={pass.passId}
                pass={pass}
                onViewQR={viewQR}
                onUnlock={onUnlock}
                qrLoadingId={qrLoadingId}
              />
            ))}
          </tbody>
        </table>

      {/* Empty roster state */}
      {!rosterLoading && passes.length === 0 && (
        <div
          className="
            py-12 text-center
            text-[#F5F1E8]/45
            text-xs
          "
        >
          No matching attendee credentials found.
        </div>
      )}

      {/* Loading indicator */}
      {rosterLoading && (
        <div
          role="status"
          className="
            py-6 flex items-center
            justify-center gap-2
            text-[#D4AF37]
            font-mono text-xs
          "
        >
          <LoaderCircle
            size={16}
            className="animate-spin"
          />

          LOADING ATTENDEES...
        </div>
      )}

      </div>

      {/* Cursor-based pagination */}
      <div
        className="
          mt-5 shrink-0 flex flex-wrap
          items-center justify-between
          gap-3
        "
      >
        <span
          className="
            font-mono text-[10px]
            text-[#8C7130]
          "
        >
          {passes.length} RECORDS LOADED
        </span>

        {rosterCursor && (
          <button
            type="button"
            disabled={rosterLoading}
            onClick={() =>
              void loadMorePasses()
            }
            className={BUTTON_CLASS}
          >
            LOAD MORE
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Review and unlock an unused PIN-locked credential.
 *
 * The administrator must supply a reason,
 * which is recorded in the backend audit log.
 */
function UnlockPassForm({
  pass,
  gatePass,
  onClose,
}) {
  const [reason, setReason] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  // Submit the audited PIN unlock operation.
  async function handleSubmit(event) {
    event.preventDefault();

    if (
      submitting ||
      reason.trim().length < 5
    ) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await gatePass.handleUnlockPass(
        pass.passId,
        reason.trim()
      );

      onClose();
    } catch (err) {
      setError(
        err.message ||
        "Unable to unlock credential."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="
        p-5
        border border-amber-500/45
        bg-[#101010]
      "
    >
      <div
        className="
          flex items-center
          justify-between gap-3
          mb-4
        "
      >
        <div
          className="
            flex items-center gap-2
            text-amber-400
          "
        >
          <Unlock size={18} />

          <h3
            className="
              font-mono text-xs
              tracking-widest
            "
          >
            UNLOCK PIN CREDENTIAL
          </h3>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          aria-label="Cancel PIN unlock"
          className="text-[#8C7130]"
        >
          <X size={18} />
        </button>
      </div>

      <p className="text-sm text-[#F5F1E8]">
        {pass.name}
      </p>

      <p
        className="
          font-mono text-xs
          text-[#D4AF37] mt-1
        "
      >
        {pass.passId}
      </p>

      {/* Explain the security implications. */}
      <div
        className="
          my-4 p-3
          flex items-start gap-2
          border border-amber-500/25
          bg-amber-500/5
          text-amber-400 text-xs
        "
      >
        <AlertTriangle
          size={16}
          className="shrink-0"
        />

        <p>
          Unlocking resets failed PIN attempts
          and invalidates the previous challenge.
          It does not restore a redeemed pass
          or remove duplicate-entry history.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3"
      >
        <label
          htmlFor="unlock-reason"
          className="
            block font-mono text-[10px]
            tracking-widest
            text-[#8C7130]
          "
        >
          ADMINISTRATOR JUSTIFICATION
        </label>

        <textarea
          id="unlock-reason"
          value={reason}
          required
          minLength={5}
          maxLength={300}
          rows={4}
          disabled={submitting}
          onChange={(event) =>
            setReason(event.target.value)
          }
          placeholder="Explain why this credential should be unlocked."
          className={INPUT_CLASS}
        />

        <span
          className="
            block text-right
            font-mono text-[10px]
            text-[#8C7130]
          "
        >
          {reason.length}/300
        </span>

        {error && (
          <p
            role="alert"
            className="text-red-400 text-xs"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            reason.trim().length < 5
          }
          className="
            w-full py-3
            border border-amber-500/50
            bg-amber-500/10
            text-amber-400
            font-mono text-xs
            tracking-widest
            disabled:opacity-50
          "
        >
          {submitting
            ? "UNLOCKING..."
            : "CONFIRM AUDITED UNLOCK"}
        </button>
      </form>
    </section>
  );
}

/**
 * Determine the display color of an audit event.
 */
function getAuditColor(eventType) {
  const type =
    String(eventType || "").toUpperCase();

  if (
    type.includes("DUPLICATE") ||
    type.includes("FORGED") ||
    type.includes("INVALID") ||
    type.includes("LOCKED") ||
    type.includes("FAILED")
  ) {
    return "text-red-400";
  }

  if (
    type.includes("CHECKED_IN") ||
    type.includes("ENTRY_GRANTED")
  ) {
    return "text-emerald-400";
  }

  if (
    type.includes("UNLOCK") ||
    type.includes("EXPIRED")
  ) {
    return "text-amber-400";
  }

  return "text-[#D4AF37]";
}

/**
 * Display recent security events in chronological order,
 * with the newest events appearing first.
 */
function AuditStream({ auditLog }) {
  const [ascending, setAscending] = useState(false);
  const sortedAudit = useMemo(() => [...auditLog].sort((a, b) => {
    const timeA = Date.parse(a.timestamp);
    const timeB = Date.parse(b.timestamp);
    // Invalid timestamps always stay at the bottom.
    if (!Number.isFinite(timeA)) return Number.isFinite(timeB) ? 1 : 0;
    if (!Number.isFinite(timeB)) return -1;
    const difference = timeA - timeB ||
      String(a.timestamp).localeCompare(String(b.timestamp));
    return ascending ? difference : -difference;
  }), [auditLog, ascending]);

  return (
    <section className="min-w-0 p-5 bg-[#101010] border border-[#8C7130]/35">
      <div className="flex items-start justify-between gap-3">
        <SectionHeading
          icon={Terminal}
          title="Security Audit Stream"
          subtitle="Recent credential issuance, verification and security events."
        />
        <span className="inline-flex items-center gap-2 font-mono text-[9px] text-[#D4AF37] tracking-widest">
          <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
          AUTO REFRESH
        </span>
      </div>

      <div className="max-h-[70vh] overflow-y-auto overflow-x-auto bg-[#050505] border border-[#8C7130]/25">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10 bg-[#101010] font-mono text-[10px] text-[#D4AF37]">
            <tr>
              <th scope="col" className="px-3 py-3">Event / Details</th>
              <th scope="col" className="px-3 py-3" aria-sort={ascending ? "ascending" : "descending"}>
                <button
                  type="button"
                  onClick={() => setAscending((previous) => !previous)}
                  className="inline-flex items-center gap-1 hover:text-[#F2D88A] focus-visible:outline focus-visible:outline-[#D4AF37]"
                >
                  Date {ascending ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedAudit.map((entry) => {
              // The backend audit response uses "type".
              const eventType = entry.eventType || entry.type || entry.event || "UNKNOWN";
              return (
                <tr key={entry.eventId} className="hover:bg-[#D4AF37]/5">
                  <td className="p-3 border-t border-[#8C7130]/20 align-top">
                    <span className={`font-mono text-[10px] font-semibold tracking-wider ${getAuditColor(eventType)}`}>
                      {getAuditEventLabel(eventType)}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#F5F1E8]/65">
                      {entry.name && <span>{entry.name}</span>}
                      {entry.passId && <span className="font-mono text-[#D4AF37] break-all">{entry.passId}</span>}
                      {entry.gateId && <span>{entry.gateId}</span>}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#F5F1E8]/55 break-words">
                      {entry.message || entry.note || eventType}
                    </p>
                  </td>
                  <td className="p-3 border-t border-[#8C7130]/20 align-top">
                    <time dateTime={entry.timestamp} className="font-mono text-[10px] text-[#8C7130]">
                      {formatDateTime(entry.timestamp)}
                    </time>
                  </td>
                </tr>
              );
            })}
            {sortedAudit.length === 0 && (
              <tr>
                <td colSpan={2} className="p-8 text-center font-mono text-xs text-[#8C7130]">
                  NO AUDIT EVENTS AVAILABLE
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 font-mono text-[10px] text-[#8C7130]">
        {auditLog.length} RECENT EVENTS LOADED
      </p>
    </section>
  );
}

/**
 * Main administrator drawer.
 *
 * Combines all administrator components
 * and manages drawer-specific UI state.
 */
export function AdminDrawer({
  open,
  onClose,
  gatePass,
}) {
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);

  const [unlockTarget, setUnlockTarget] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [refreshError, setRefreshError] =
    useState("");

  const authorized =
    open && gatePass.isAdmin;

  const pending = usePendingPasses(
    authorized,
    gatePass.user?.userId || gatePass.user?.username
  );

  function handlePendingIssue(person) {
    if (gatePass.busy) return;

    // Reuse the existing form so the organizer confirms the name and tier.
    // Signup currently stores no name by default, so do not invent one.
    gatePass.setIssueForm({
      name: person.name || "",
      email: person.email,
      rollNo: "",
      tier: "GENERAL",
    });
    document.getElementById("issue-name")?.focus();
  }

  /**
   * Manage keyboard navigation, focus restoration
   * and background scroll locking.
   */
  useEffect(() => {
    if (!authorized) return;

    const previousFocus =
      document.activeElement;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      // Escape closes the administrator drawer.
      if (event.key === "Escape") {
        onClose();
        return;
      }

      // Keep keyboard focus inside the drawer.
      if (event.key !== "Tab") return;

      const focusable =
        drawerRef.current?.querySelectorAll(
          `
            button:not([disabled]),
            input:not([disabled]),
            select:not([disabled]),
            textarea:not([disabled]),
            a[href],
            [tabindex="0"]
          `
        );

      if (!focusable?.length) return;

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      previousFocus?.focus?.();
    };
  }, [authorized, onClose]);

  /**
   * Clear drawer-specific state when it closes.
   */
  useEffect(() => {
    if (!authorized) {
      setUnlockTarget(null);
      setRefreshError("");
    }
  }, [authorized]);

  /**
   * Refresh statistics, roster and audit events.
   */
  async function handleRefresh() {
    if (refreshing) return;

    setRefreshing(true);
    setRefreshError("");

    try {
      await Promise.all([gatePass.refreshAdminData(), pending.refresh()]);
    } catch (error) {
      setRefreshError(
        error.message ||
        "Unable to refresh administrator data."
      );
    } finally {
      setRefreshing(false);
    }
  }

  /**
   * Close the drawer and clear selected credentials.
   */
  function handleClose() {
    gatePass.setSelectedQR(null);

    setUnlockTarget(null);

    onClose();
  }

  // Do not render administrator controls for guests.
  if (!authorized) return null;

  return (
    <div
      className="
        fixed inset-0 z-[100]
        flex justify-end
      "
    >

      {/* Dark background overlay */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="
          absolute inset-0
          bg-black/75
          backdrop-blur-sm
        "
      />

      {/* Administrator drawer */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-drawer-title"
        className="
          relative z-10
          w-full max-w-none
          h-full
          bg-[#080808]
          text-[#F5F1E8]
          border-[#D4AF37]/45
          shadow-[-20px_0_80px_rgba(0,0,0,0.8)]
          flex flex-col
          overflow-hidden
        "
      >

        {/* ==============================
            ADMINISTRATOR HEADER
            ============================== */}

        <header
          className="
            shrink-0
            p-5 sm:p-7
            bg-[#101010]
            border-b border-[#8C7130]/40
          "
        >
          <div
            className="
              flex items-start
              justify-between gap-4
            "
          >
            <div>
              <span
                className="
                  inline-flex items-center gap-2
                  font-mono text-[10px]
                  tracking-widest
                  text-[#D4AF37]
                "
              >
                <ShieldCheck size={15} />

                AUTHORIZED ADMINISTRATOR
              </span>

              <h2
                id="admin-drawer-title"
                style={{
                  fontFamily:
                    "'Cormorant Garamond', Georgia, serif",
                }}
                className="
                  mt-2 text-3xl sm:text-4xl
                  font-semibold
                  text-[#F5F1E8]
                "
              >
                Gate Operations
              </h2>

              <p
                className="
                  mt-2 text-xs
                  text-[#F5F1E8]/50
                "
              >
                GatePass 2FA · Credential
                Management & Security Monitoring
              </p>
            </div>

            {/* Close drawer button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={handleClose}
              aria-label="Close administrator dashboard"
              className="
                p-2
                border border-[#8C7130]/40
                text-[#D4AF37]
                hover:border-[#D4AF37]
                focus-visible:outline
                focus-visible:outline-[#D4AF37]
              "
            >
              <X size={23} />
            </button>
          </div>

          {/* Administrator identity and refresh controls */}
          <div
            className="
              mt-5 flex flex-wrap
              items-center justify-between
              gap-3
            "
          >
            <span
              className="
                font-mono text-[10px]
                text-[#8C7130]
                break-all
              "
            >
              SESSION · {
                gatePass.user?.email ||
                gatePass.user?.username ||
                "ADMINISTRATOR"
              }
            </span>

            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className={BUTTON_CLASS}
            >
              <RefreshCw
                size={14}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              {refreshing
                ? "REFRESHING..."
                : "REFRESH DASHBOARD"}
            </button>
          </div>
        </header>

        {/* ==============================
            SCROLLABLE DASHBOARD CONTENT
            ============================== */}

        <main
          className="
            flex-1 overflow-y-auto
            p-4 sm:p-6
            space-y-6
          "
        >

          {/* Backend or refresh error */}
          {(gatePass.adminError ||
            refreshError) && (
            <div
              role="alert"
              className="
                p-4 border
                border-red-500/40
                bg-red-500/10
                text-red-400 text-xs
                flex items-start gap-3
              "
            >
              <AlertTriangle
                size={18}
                className="shrink-0"
              />

              <span>
                {refreshError ||
                  gatePass.adminError}
              </span>
            </div>
          )}

          {/* Live attendance statistics */}
          <StatisticsCards
            stats={gatePass.stats}
          />

          {/* Equal-height credential management panels */}
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-5 items-stretch">
            <IssuePassForm gatePass={gatePass} onIssued={pending.removeIssued} />
            <div className="relative min-w-0">
              <AttendeeRoster gatePass={gatePass} onUnlock={setUnlockTarget} />
            </div>
          </div>

          {/* Keep auxiliary forms outside the equal-height row. */}
          {(gatePass.selectedQR || unlockTarget) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <QRViewer credential={gatePass.selectedQR} onClose={() => gatePass.setSelectedQR(null)} />
              {unlockTarget && (
                <UnlockPassForm key={unlockTarget.passId} pass={unlockTarget} gatePass={gatePass} onClose={() => setUnlockTarget(null)} />
              )}
            </div>
          )}

          {/* Pending registrations and recent security events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <PendingPassesTable
              items={pending.items}
              loading={pending.loading}
              loaded={pending.loaded}
              error={pending.error}
              onRefresh={pending.refresh}
              onIssue={handlePendingIssue}
              busy={gatePass.busy}
            />
            <AuditStream auditLog={gatePass.auditLog || []} />
          </div>
        </main>

        {/* ==============================
            SECURITY FOOTER
            ============================== */}

        <footer
          className="
            shrink-0
            px-5 py-4
            border-t border-[#8C7130]/30
            bg-[#101010]
            flex flex-wrap
            items-center justify-between
            gap-3
          "
        >
          <span
            className="
              font-mono text-[9px]
              tracking-widest
              text-[#8C7130]
            "
          >
            AWS COGNITO · LAMBDA · DYNAMODB
          </span>

          <span
            className="
              flex items-center gap-2
              font-mono text-[9px]
              tracking-widest
              text-[#D4AF37]
            "
          >
            <ShieldCheck size={13} />

            SERVER-SIDE AUTHORIZATION
          </span>
        </footer>
      </aside>
    </div>
  );
}

export default AdminDrawer;