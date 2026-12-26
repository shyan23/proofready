import type { Metadata } from "next";
import { PageTitle, Synthetic } from "@/components/ui";
import { Tour } from "@/components/product/tour";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Demo as Maya" };
export default async function Page() {
  return <><PageTitle title="You are Maya, the only ops lead at Cedarleaf">Insurance renews in 21 days, the SOC 2 audit is in 60, and a hospital wants 12 answers. Maya and Cedarleaf are fictional. <Synthetic /></PageTitle><Tour initial={await getState()} /></>;
}
