"use client";

import { useEffect } from "react";

/** How long to keep following the target while the page above it settles. */
const SETTLE_MS = 3000;

/**
 * Lands on the section named in the URL hash (/ru#faq) when the home page is
 * opened from another page — the footer and the menu on /tech/* link here.
 *
 * The browser's own jump happens too early: courses and mentors load after
 * the first paint and push every later section down, so the visitor ends up
 * somewhere above the section they asked for. This re-aligns the target each
 * time the page changes height, for a few seconds, and stops the moment the
 * visitor scrolls on their own so it never fights them.
 */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;

    const align = () => document.getElementById(id)?.scrollIntoView({ block: "start" });
    align();

    const observer = new ResizeObserver(align);
    observer.observe(document.body);

    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      for (const event of USER_SCROLL_EVENTS) window.removeEventListener(event, stop);
    };
    const timer = window.setTimeout(stop, SETTLE_MS);
    for (const event of USER_SCROLL_EVENTS) window.addEventListener(event, stop, { passive: true });

    return stop;
  }, []);

  return null;
}

const USER_SCROLL_EVENTS = ["wheel", "touchstart", "keydown", "mousedown"] as const;
