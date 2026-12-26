import type { Metadata } from "next";
import { DemoAdmin } from "@/components/ops/demo-admin";
import { PageTitle, Synthetic } from "@/components/ui";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Demo as the CEO" };
export default async function Page() {
  const state = await getState();
  return <><PageTitle title="Approve only what you can prove">You are the CEO of Cedarleaf Clinic Software. Maya has drafted answers for a hospital, and they need your decision. <Synthetic /></PageTitle><DemoAdmin initial={state} /></>;
}
