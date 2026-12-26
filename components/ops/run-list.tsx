import { EngineTag, Pill, TableBox } from "@/components/ui";
import { RuleTags } from "@/components/rule-tag";
import { fmtTime } from "@/lib/rules";
import type { Run } from "@/lib/types";
export function RunList({ runs, empty }: { runs: Run[]; empty: string }) {
  if (!runs.length) return <p className="text-soft">{empty}</p>;
  const sorted = [...runs].sort((a, b) => b.at.localeCompare(a.at));
  return <ul className="border-t border-ink">{sorted.map((r) => <li key={r.id} className="border-b border-rule"><details>
    <summary className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><span className="font-medium">{r.summary}</span><Pill>{r.kind}</Pill><span className="text-sm text-soft">{fmtTime(r.at)}</span><EngineTag engine={r.engine} /></summary>
    {r.note && <p className="pb-3 text-soft">{r.note}</p>}
    <TableBox label={`Steps of ${r.id}`}><table className="ledger mb-4 min-w-[42rem]"><thead><tr><th>Agent</th><th>Input</th><th>Output</th><th>Rules</th><th>Confidence</th><th>Time</th><th>Engine</th></tr></thead>
      <tbody>{r.steps.map((s, i) => <tr key={i}><td>{s.agent}</td><td>{s.input}</td><td>{s.output}</td><td><RuleTags ids={s.ruleIds} /></td><td className="num">{s.confidence === null ? "Exact" : s.confidence.toFixed(2)}</td><td className="num whitespace-nowrap">{Math.round(s.ms)} ms</td><td>{s.engine}</td></tr>)}</tbody></table></TableBox>
  </details></li>)}</ul>;
}
