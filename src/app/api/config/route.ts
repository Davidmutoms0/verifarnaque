import { NextResponse } from "next/server";
import { publicConfig } from "@/lib/server/config";

export const dynamic = "force-dynamic";

/** Indique quelles intégrations sont disponibles. Ne renvoie jamais de clé. */
export async function GET() {
  return NextResponse.json(publicConfig());
}
