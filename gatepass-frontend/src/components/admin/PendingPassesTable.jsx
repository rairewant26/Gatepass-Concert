
import React, { useMemo, useState } from "react";
import { Clock, Plus, RefreshCw, Search } from "lucide-react";
import { formatDateTime } from "../../utils/time.js";

const HEADER =
  "px-3 py-3 text-left font-mono text-[10px] text-[#D4AF37]";

const CELL =
  "px-3 py-3 text-xs text-[#F5F1E8]/75 align-top";

const BUTTON =
  "inline-flex items-center gap-1.5 px-3 py-2 border border-[#8C7130]/50 text-[#D4AF37] font-mono text-[10px] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap";

export default function PendingPassesTable({
  items,
  loading,
  loaded,
  error,
  onRefresh,
  onIssue,
  busy = false,
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) =>
      [item.name, item.email, item.phone].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [items, search]);

  return (
    <section className="min-w-0 p-5 bg-[#101010] border border-[#8C7130]/35">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-widest uppercase text-[#F2D88A]">
          <Clock size={19} className="text-[#D4AF37]" />
          Pending Passes
        </h3>

        <span
          aria-live="polite"
          className="px-2 py-1 rounded-full border border-[#8C7130]/50 text-[#D4AF37] font-mono text-[10px]"
        >
          Pending ({loaded ? items.length : "—"})
        </span>
      </div>

      {/* Search and refresh */}
      <div className="flex items-center gap-2 mb-3">
        <label className="relative flex-1 min-w-0">
          <span className="sr-only">
            Search pending registrations
          </span>

          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7130]"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or phone"
            className="w-full py-2 pl-9 pr-2 bg-[#050505] border border-[#8C7130]/40 text-[#F5F1E8] text-xs outline-none focus:border-[#D4AF37] placeholder:text-[#8C7130]/70"
          />
        </label>

        <button
          type="button"
          className={BUTTON}
          disabled={loading}
          onClick={onRefresh}
          aria-label="Refresh pending registrations"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      {/* Error state */}
      {error && (
        <p
          role="alert"
          className="mb-3 p-3 border border-red-500/40 bg-red-500/10 text-red-400 text-xs"
        >
          {error}{" "}
          <button
            type="button"
            onClick={onRefresh}
            className="underline font-semibold"
          >
            Retry
          </button>
        </p>
      )}

      {/* Pending registrations table */}
      <div className="max-h-[70vh] overflow-y-auto overflow-x-auto bg-[#050505] border border-[#8C7130]/25">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10 bg-[#101010]">
            <tr>
              <th scope="col" className={HEADER}>Name</th>
              <th scope="col" className={HEADER}>Email / Phone</th>
              <th scope="col" className={HEADER}>Registered At</th>
              <th scope="col" className={HEADER}>Action</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((person) => (
              <tr
                key={person.email}
                className="hover:bg-[#D4AF37]/5"
              >
                <td className={CELL + " border-t border-[#8C7130]/20"}>
                  {person.name || "—"}
                </td>

                <td className={CELL + " border-t border-[#8C7130]/20 break-all"}>
                  {person.email}

                  {person.phone && (
                    <span className="block mt-1">
                      {person.phone}
                    </span>
                  )}
                </td>

                <td className={CELL + " border-t border-[#8C7130]/20"}>
                  <time dateTime={person.registeredAt || undefined}>
                    {formatDateTime(person.registeredAt)}
                  </time>
                </td>

                <td className={CELL + " border-t border-[#8C7130]/20"}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onIssue(person)}
                    className={BUTTON}
                  >
                    <Plus size={13} />
                    Issue Pass
                  </button>
                </td>
              </tr>
            ))}

            {/* Loading and empty states */}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="p-8 text-center text-xs font-mono text-[#8C7130]"
                  role="status"
                >
                  {loading
                    ? "Loading pending registrations..."
                    : error
                      ? "Pending registrations unavailable."
                      : items.length > 0
                        ? "No matching registrations."
                        : loaded
                          ? "Everyone has their pass 🎉"
                          : "Loading pending registrations..."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
