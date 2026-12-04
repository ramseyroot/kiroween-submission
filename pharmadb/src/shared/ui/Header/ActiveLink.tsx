"use client";

import { usePathname } from "next/navigation.js";
import { isActive } from "../shell-view.ts";

/** A header link that marks itself as the current page. `path` overrides the address (stories). */
export function ActiveLink({ href, label, path, className }: { href: string; label: string; path?: string; className?: string }) {
  const current = usePathname();
  const here = isActive(path ?? current ?? "", href);
  return (
    <a href={href} className={className} aria-current={here ? "page" : undefined}>
      {label}
    </a>
  );
}
