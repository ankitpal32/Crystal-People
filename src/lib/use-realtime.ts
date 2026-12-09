"use client";

import { useEffect, useRef } from "react";
import { getBrowserSupabaseClient } from "./supabase-browser";

export function useSupabaseRealtimeSync(
  channelName: string,
  tables: Array<"employees" | "reviews">,
  onSync: () => void,
  filterEmployeeId?: string
) {
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        onSyncRef.current();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    if (!supabase) {
      return () => {
        document.removeEventListener("visibilitychange", handleVisibility);
      };
    }

    let channel = supabase.channel(`${channelName}-${Date.now()}`);

    for (const table of tables) {
      const config: {
        event: "*";
        schema: "public";
        table: string;
        filter?: string;
      } = {
        event: "*",
        schema: "public",
        table,
      };

      if (table === "reviews" && filterEmployeeId) {
        config.filter = `employee_id=eq.${filterEmployeeId}`;
      }

      channel = channel.on("postgres_changes", config, () => {
        onSyncRef.current();
      });
    }

    channel.subscribe();

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, filterEmployeeId]);
}
