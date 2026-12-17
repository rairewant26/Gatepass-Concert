
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../services/api.js";

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

export default function usePendingPasses(enabled, sessionKey) {
  const scope = useMemo(() => ({}), [enabled, sessionKey]);
  const activeScope = useRef(null);
  const request = useRef(null);

  const [state, setState] = useState({
    scope: null,
    items: [],
    loading: false,
    error: "",
    loaded: false,
  });

  const refresh = useCallback(async () => {
    if (!enabled || activeScope.current !== scope) return;

    request.current?.abort();

    const controller = new AbortController();
    request.current = controller;

    setState((previous) => ({
      ...previous,
      loading: true,
      error: "",
    }));

    try {
      const result = await apiRequest("/registrations/pending", {
        signal: controller.signal,
      });

      if (!Array.isArray(result.items)) {
        throw new Error("Unexpected pending registrations response.");
      }

      if (controller.signal.aborted || activeScope.current !== scope) return;

      setState({
        scope,
        items: result.items,
        loading: false,
        error: "",
        loaded: true,
      });
    } catch (error) {
      if (controller.signal.aborted || activeScope.current !== scope) return;

      setState((previous) => ({
        ...previous,
        loading: false,
        error: error.message || "Unable to load pending registrations.",
      }));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [enabled, scope]);

  useEffect(() => {
    activeScope.current = enabled ? scope : null;

    setState({
      scope,
      items: [],
      loading: enabled,
      error: "",
      loaded: false,
    });

    if (enabled) void refresh();

    return () => {
      activeScope.current = null;
      request.current?.abort();
      request.current = null;
    };
  }, [enabled, scope, refresh]);

  const removeIssued = useCallback((pass) => {
    const email = normalizeEmail(pass?.emailOrRoll);

    if (!email || activeScope.current !== scope) return;

    // Remove the registration only after successful issuance.
    setState((previous) => ({
      ...previous,
      items: previous.items.filter(
        (item) => normalizeEmail(item.email) !== email
      ),
    }));

    void refresh();
  }, [scope, refresh]);

  return {
    ...(state.scope === scope && enabled
      ? state
      : {
          items: [],
          loading: enabled,
          error: "",
          loaded: false,
        }),
    refresh,
    removeIssued,
  };
}
