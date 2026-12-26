import Link from "next/link";
import { NAV } from "@/lib/routes";
import { NavMenus } from "./nav-menus";
export function Header() {
  return <header className="border-b border-ink bg-sheet"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
    <Link href="/" className="mr-auto py-2 text-lg font-semibold tracking-tight">ProofReady</Link><NavMenus /></div></header>;
}
export function Footer() {
  return <footer className="mt-20 border-t border-ink bg-sheet"><div className="mx-auto max-w-6xl px-4 py-10">
    <nav aria-label="All pages" className="grid grid-cols-2 gap-8 md:grid-cols-4">{NAV.map((g) => <div key={g.group}><h2 className="text-base">{g.group}</h2><ul className="mt-2">{(g.group === "Product" ? [...g.items, { href: "/features", label: "Features" }] : g.items).map((i) => <li key={i.href}><Link className="inline-block py-1.5 text-[0.9375rem] text-soft hover:text-ink hover:underline" href={i.href}>{i.label}</Link></li>)}</ul></div>)}</nav>
    <p className="mt-8 max-w-3xl text-sm text-soft">Cedarleaf Clinic Software and all its records are synthetic. ProofReady is not an audit, a certification or legal advice. The demo runs on a fixed date, 26 Dec 2026.</p></div></footer>;
}
