const F = "var(--font-plex-sans), sans-serif", INK = "#23282c", SOFT = "#545d63", RULE = "#ccd4d6";
export type Bar = { label: string; value: number; text: string; color?: string };
/** Horizontal bars on one shared scale, drawn from the numbers given. */
export function Bars({ data, max, label }: { data: Bar[]; max?: number; label: string }) {
  const top = max ?? Math.max(...data.map((d) => d.value)), H = 52;
  return <svg viewBox={`0 0 400 ${data.length * H}`} role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.text}`).join(", ")}`} className="h-auto w-full" fontFamily={F} fontSize="15">
    {data.map((d, i) => <g key={d.label} transform={`translate(0 ${i * H})`}><text x="0" y="17" fill={INK}>{d.label}</text><text x="400" y="17" textAnchor="end" fontWeight="600" fill={INK}>{d.text}</text>
      <rect x="0.5" y="25.5" width="399" height="13" fill="#fff" stroke={RULE} /><rect x="0" y="25" width={(d.value / top) * 400} height="14" fill={d.color ?? INK} /></g>)}</svg>;
}
/** Boxes joined by arrows, top to bottom. */
export function Flow({ steps, label }: { steps: { name: string; note: string; tone?: "code" | "model" | "person" }[]; label: string }) {
  const H = 74, fill = { code: "#fff", model: "#eef2f2", person: "#fbf0da" };
  return <svg viewBox={`0 0 400 ${steps.length * H - 18}`} role="img" aria-label={`${label}: ${steps.map((s) => `${s.name}, ${s.note}`).join("; then ")}`} className="h-auto w-full max-w-xl" fontFamily={F}>
    {steps.map((s, i) => <g key={s.name} transform={`translate(0 ${i * H})`}><rect x="0.5" y="0.5" width="399" height="54" fill={fill[s.tone ?? "code"]} stroke={INK} /><text x="14" y="23" fontSize="15" fontWeight="600" fill={INK}>{s.name}</text><text x="14" y="43" fontSize="13" fill={SOFT}>{s.note}</text>
      {i < steps.length - 1 && <path d="M200 55v14m-5-5 5 5 5-5" fill="none" stroke={INK} strokeWidth="1.5" />}</g>)}</svg>;
}
/** A calculation set out like a ledger sum. */
export function Sum({ rows, total }: { rows: [string, string][]; total: [string, string] }) {
  return <dl className="text-base">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-rule py-2"><dt>{a}</dt><dd className="num text-right">{b}</dd></div>)}
    <div className="total mt-1 flex justify-between gap-4 py-2 font-semibold"><dt>{total[0]}</dt><dd className="num text-right">{total[1]}</dd></div></dl>;
}
export function Table({ label, head, rows }: { label: string; head: string[]; rows: React.ReactNode[][] }) {
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}><table className="ledger min-w-[40rem]"><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export const List = ({ items }: { items: React.ReactNode[] }) => <ul className="max-w-3xl list-disc space-y-2 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
export const Steps = ({ items }: { items: React.ReactNode[] }) => <ol className="max-w-3xl list-decimal space-y-2 pl-6">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>;
