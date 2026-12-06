import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
 const names=["TRENDYOL_SUPPLIER_ID","TRENDYOL_API_KEY","TRENDYOL_API_SECRET"];
 const configured=names.every((name)=>Boolean(process.env[name]));
 return NextResponse.json({service:"for-coffee-trendyol-studio",credentialsConfigured:configured,connectionTested:false,status:configured?"credentials_configured":"credentials_missing"});
}
