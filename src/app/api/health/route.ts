import { NextResponse } from "next/server";
import { credentials } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const { supplierId } = credentials(); return NextResponse.json({ service:"for-coffee-trendyol-studio", credentialsConfigured:true, supplierId, connectionTested:false, status:"credentials_configured" }); }
  catch { return NextResponse.json({ service:"for-coffee-trendyol-studio", credentialsConfigured:false, connectionTested:false, status:"credentials_missing" }); }
}
