import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";
import { Questionnaire } from "@/components/product/questionnaire";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hospital questionnaire" };
export default async function Page() {
  return <><PageTitle title="Hospital security questionnaire">Twelve synthetic questions from a hospital buyer. An answer is Yes only when every mapped control has valid evidence.</PageTitle><Questionnaire initial={await getState()} /></>;
}
