import type { AnchorHTMLAttributes } from "react";
import { navigate } from "@/lib/routes";

/** A real link to one of the app's own addresses that opens without reloading the page. */
export function RouteLink({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        // a new tab or window is the browser's job
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(href);
      }}
    />
  );
}
