"use client";

import { useEffect, useRef } from "react";
import { notify } from "@/components/toast.tsx";

const CONNECTION_TOAST = "connection";

/**
 * A spinner toast while the live connection is down, replaced by "Back
 * online" when it returns. One fixed id, so a flaky network updates the same
 * toast instead of stacking new ones.
 */
export function useConnectionToast(online: boolean, offlineMessage: string) {
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      notify.loading(offlineMessage, { id: CONNECTION_TOAST });
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      notify.success("Back online", { id: CONNECTION_TOAST });
    }
  }, [online, offlineMessage]);

  // Leaving the page mid-outage shouldn't leave a spinner behind.
  useEffect(
    () => () => {
      notify.dismiss(CONNECTION_TOAST);
    },
    [],
  );
}
