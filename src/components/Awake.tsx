"use client";

import { useEffect } from "react";

/** Tells the entrance that react is up and the page works, so it can start without slowing that down. */
export default function Awake() {
  useEffect(() => {
    window.dispatchEvent(new Event("page-awake"));
  }, []);
  return null;
}
