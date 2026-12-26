import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Pill } from "@/components/ui";
import { FEATURES } from "@/lib/features";
import { CLAIMS } from "@/lib/evidence";
import { fmtTime } from "@/lib/rules";
export const metadata: Metadata = { title: "Features" };
export default function Page() {
  const passed = CLAIMS.results.filter((r) => r.pass).length;
  return <><PageTitle title="Nine things you can check yourself">Each claim says where to go, what to do and what you will see. No account is needed.</PageTitle>
    <p className="total max-w-3xl py-3">{CLAIMS.at ? <>Last tested on the public site: <strong className="font-semibold">{passed} of {FEATURES.length} passed</strong>, {fmtTime(CLAIMS.at)}{CLAIMS.commit && <>, version <code>{CLAIMS.commit.slice(0, 7)}</code></>}.</> : "Not tested yet on the public site."}</p>
    <ol className="mt-6">{FEATURES.map((f) => { const r = CLAIMS.results.find((x) => x.id === f.id); return <li key={f.id} id={f.id} className="grid gap-x-8 gap-y-3 border-b border-rule py-7 md:grid-cols-[17rem_1fr]">
      <div><h2 className="text-xl">{f.id}. {f.name}</h2><p className="mt-2">{r ? <Pill tone={r.pass ? "pass" : "fail"}>{r.pass ? "Passed" : "Not built"}</Pill> : <Pill>Not tested yet</Pill>}</p>{r && <p className="mt-2 text-sm text-soft">{fmtTime(CLAIMS.at)}</p>}</div>
      <div><dl className="grid grid-cols-[4rem_1fr] gap-y-2"><dt className="text-soft">Where</dt><dd><code>{f.where}</code></dd><dt className="text-soft">Do</dt><dd>{f.doText}</dd><dt className="text-soft">See</dt><dd>{f.see}</dd></dl>
        <p className="mt-3"><Link className="link inline-block py-1 font-medium" href={f.where}>Try {f.name.toLowerCase()}</Link></p></div></li>; })}</ol>
    <p className="mt-6 text-soft">The scored AI test cases, including any failures, are on the <Link className="link" href="/audit">audit page</Link>.</p></>;
}
