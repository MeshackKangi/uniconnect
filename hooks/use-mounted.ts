"use client";

import { useEffect, useState } from "react";

/** True after the first client-side render — handy for SSR-safe portals. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
