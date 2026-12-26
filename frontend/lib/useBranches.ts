"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { FALLBACK_BRANCHES, type Branch } from "./branches";

/** One request per page load, shared by the map, the contact card and footer. */
let request: Promise<Branch[]> | null = null;

export function useBranches(): Branch[] {
  const [branches, setBranches] = useState<Branch[]>(FALLBACK_BRANCHES);

  useEffect(() => {
    let cancelled = false;
    request ??= api.getBranches();
    request
      .then((result) => {
        if (!cancelled) setBranches(result);
      })
      .catch(() => {
        // Keep the built-in list, and let the next mount try again.
        request = null;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return branches;
}
