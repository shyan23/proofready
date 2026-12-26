export const NAV: { group: string; items: { href: string; label: string }[] }[] = [
  { group: "Product", items: [{ href: "/", label: "Home" }, { href: "/app", label: "Workspace" }, { href: "/app/questionnaire", label: "Questionnaire" }, { href: "/documentation", label: "Documentation" }] },
  { group: "Demo", items: [{ href: "/demo-user", label: "Demo as Maya, the ops lead" }, { href: "/demo-admin", label: "Demo as the CEO" }, { href: "/admin", label: "Admin controls" }] },
  { group: "Trust", items: [{ href: "/audit", label: "Audit log" }, { href: "/security", label: "Security" }, { href: "/data", label: "Your data" }, { href: "/architecture", label: "Architecture" }, { href: "/prompt", label: "Build prompt" }] },
  { group: "Business", items: [{ href: "/presentation", label: "Presentation" }, { href: "/pitchdeck", label: "Pitch deck" }, { href: "/launch", label: "Launch kit" }] },
];
