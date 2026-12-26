import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";
import { Workspace } from "@/components/product/workspace";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Workspace" };
export default async function Page() {
  return <><PageTitle title="Workspace">See what you can prove, fix what blocks you, and check any answer against its rule.</PageTitle><Workspace initial={await getState()} /></>;
}
