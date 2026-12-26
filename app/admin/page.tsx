import type { Metadata } from "next";
import { Admin } from "@/components/ops/admin";
import { PageTitle } from "@/components/ui";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin controls" };
const requestTime = async () => Date.now();
export default async function Page() {
  const [state, now] = await Promise.all([getState(), requestTime()]);
  return <><PageTitle title="Admin controls">Set how the agents work, which rules apply and where text may go. Changes affect only your private sandbox and are written to the audit log.</PageTitle><Admin initial={state} now={now} /></>;
}
