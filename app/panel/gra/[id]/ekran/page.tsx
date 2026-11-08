import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Projector } from "@/components/game/Projector";
import { requireAuth } from "@/lib/auth-guard";
import { sessionById } from "@/lib/game/data";
import "@/app/gra/gra.css";

export const metadata = { title: "Rzutnik · Gra" };

export default async function ProjectorPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAuth();
  const session = await sessionById(Number((await params).id));
  if (!session) notFound();
  const host = (await headers()).get("host") ?? "study.growthhacking.pl";
  return <Projector code={session.code} host={host} packId={session.game} />;
}
