"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAV } from "@/lib/routes";
export function NavMenus() {
  const path = usePathname(), ref = useRef<HTMLElement>(null);
  const close = () => ref.current?.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open"));
  useEffect(() => {
    close();
    const out = (e: Event) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("click", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", out); document.removeEventListener("keydown", esc); };
  }, [path]);
  return <nav ref={ref} aria-label="Main" className="flex flex-wrap items-center gap-x-4 text-[0.9375rem] sm:gap-x-5">
    {NAV.map((g, n) => <details key={g.group} name="nav" className="relative"><summary className="list-none py-2.5 hover:underline [&::-webkit-details-marker]:hidden">{g.group}</summary>
      <ul className={`absolute z-30 w-60 border border-ink bg-sheet py-1 ${n > 1 ? "right-0" : "left-0"}`}>{g.items.map((i) => <li key={i.href}><Link href={i.href} onClick={close} aria-current={path === i.href ? "page" : undefined} className="block px-4 py-2.5 hover:bg-wash aria-[current=page]:font-semibold">{i.label}</Link></li>)}</ul></details>)}
    <Link href="/features" className="py-2.5 font-medium underline underline-offset-4">Features</Link></nav>;
}
