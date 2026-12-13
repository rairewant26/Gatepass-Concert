/**
 * GatePass 2FA — Active section scroll-spy hook.
 *
 * Uses IntersectionObserver (with top/bottom sentinels)
 * to determine which section occupies the center of the viewport,
 * and temporarily locks spying during anchor smooth-scrolls.
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

/**
 * Observe a list of section IDs and return the active section ID
 * along with a click-lock helper for smooth anchor navigation.
 */
export function useActiveSection(sectionIds = []) {
  const idsKey = sectionIds.join("|");

  const [activeId, setActiveId] = useState(
    () => sectionIds[0] || ""
  );

  // Store the latest section list without recreating callbacks.
  const idsRef = useRef(sectionIds);
  idsRef.current = sectionIds;

  // Track which sections currently intersect the center band.
  const intersectingRef = useRef(new Map());

  // Track top/bottom document boundaries via sentinels.
  const topVisibleRef = useRef(true);
  const bottomVisibleRef = useRef(false);

  // Prevent intermediate flicker while smooth-scrolling from a click.
  const lockedIdRef = useRef(null);
  const unlockTimerRef = useRef(null);
  const unlockCleanupRef = useRef(null);

  /**
   * Determine the current active section from observer state,
   * falling back to bounding boxes after very fast scrolls.
   */
  const resolveActiveId = useCallback(() => {
    const ids = idsRef.current;

    if (!ids.length) return "";

    if (topVisibleRef.current) {
      return ids[0];
    }

    if (bottomVisibleRef.current) {
      return ids[ids.length - 1];
    }

    const viewportCenter = window.innerHeight * 0.48;
    const entries = intersectingRef.current;

    if (entries.size > 0) {
      let bestId = "";
      let smallestDistance = Infinity;

      for (const id of ids) {
        const entry = entries.get(id);

        if (!entry) continue;

        const rect = entry.boundingClientRect;
        const center = rect.top + rect.height / 2;
        const distance = Math.abs(center - viewportCenter);

        if (distance < smallestDistance) {
          smallestDistance = distance;
          bestId = id;
        }
      }

      if (bestId) return bestId;
    }

    // Fallback if a fast scroll lands between section bands.
    let fallbackId = ids[0];

    for (const id of ids) {
      const element = document.getElementById(id);

      if (!element) continue;

      const { top } = element.getBoundingClientRect();

      if (top <= window.innerHeight * 0.52) {
        fallbackId = id;
      }
    }

    return fallbackId;
  }, []);

  /**
   * Update activeId unless a click-triggered scroll lock is active.
   */
  const syncActiveSection = useCallback(() => {
    if (lockedIdRef.current) return;

    const nextId = resolveActiveId();

    if (nextId) {
      setActiveId((previous) =>
        previous === nextId ? previous : nextId
      );
    }
  }, [resolveActiveId]);

  /**
   * Immediately mark a clicked section active and pause spying
   * until the browser finishes scrolling.
   */
  const selectSection = useCallback(
    (targetId) => {
      if (!targetId) return;

      if (unlockCleanupRef.current) {
        unlockCleanupRef.current();
        unlockCleanupRef.current = null;
      }

      if (unlockTimerRef.current) {
        clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = null;
      }

      lockedIdRef.current = targetId;
      setActiveId(targetId);

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const releaseLock = () => {
        lockedIdRef.current = null;

        if (unlockTimerRef.current) {
          clearTimeout(unlockTimerRef.current);
          unlockTimerRef.current = null;
        }

        if (unlockCleanupRef.current) {
          unlockCleanupRef.current();
          unlockCleanupRef.current = null;
        }

        syncActiveSection();
      };

      const hasScrollEnd = "onscrollend" in window;

      if (hasScrollEnd && !prefersReducedMotion) {
        const handleScrollEnd = () => {
          releaseLock();
        };

        window.addEventListener(
          "scrollend",
          handleScrollEnd,
          { once: true }
        );

        unlockCleanupRef.current = () => {
          window.removeEventListener(
            "scrollend",
            handleScrollEnd
          );
        };
      }

      // Safety fallback in case scrollend does not fire.
      unlockTimerRef.current = setTimeout(
        releaseLock,
        prefersReducedMotion ? 100 : 950
      );
    },
    [syncActiveSection]
  );

  useEffect(() => {
    const ids = idsRef.current;

    if (!ids.length) return undefined;

    const elements = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!elements.length) return undefined;

    intersectingRef.current.clear();

    // Observe sections crossing the middle band of the viewport.
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;

          if (entry.isIntersecting) {
            intersectingRef.current.set(id, entry);
          } else {
            intersectingRef.current.delete(id);
          }
        }

        syncActiveSection();
      },
      {
        rootMargin: "-45% 0px -50% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    );

    elements.forEach((element) =>
      sectionObserver.observe(element)
    );

    // Lightweight sentinels handle top-of-page and bottom-of-page edges.
    const topSentinel = document.createElement("div");
    topSentinel.setAttribute("aria-hidden", "true");
    topSentinel.style.cssText =
      "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none;opacity:0;";

    const bottomSentinel = document.createElement("div");
    bottomSentinel.setAttribute("aria-hidden", "true");
    bottomSentinel.style.cssText =
      "width:100%;height:1px;pointer-events:none;opacity:0;";

    document.body.prepend(topSentinel);
    document.body.append(bottomSentinel);

    const boundaryObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === topSentinel) {
            topVisibleRef.current = entry.isIntersecting;
          } else if (entry.target === bottomSentinel) {
            bottomVisibleRef.current = entry.isIntersecting;
          }
        }

        syncActiveSection();
      },
      { threshold: 0 }
    );

    boundaryObserver.observe(topSentinel);
    boundaryObserver.observe(bottomSentinel);

    return () => {
      sectionObserver.disconnect();
      boundaryObserver.disconnect();
      topSentinel.remove();
      bottomSentinel.remove();
      intersectingRef.current.clear();

      if (unlockTimerRef.current) {
        clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = null;
      }

      if (unlockCleanupRef.current) {
        unlockCleanupRef.current();
        unlockCleanupRef.current = null;
      }
    };
  }, [idsKey, syncActiveSection]);

  return {
    activeId,
    selectSection,
  };
}

export default useActiveSection;
