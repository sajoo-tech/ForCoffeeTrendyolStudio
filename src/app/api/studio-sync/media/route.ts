import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WORKSPACE = "for-coffee";
const BUCKET = "forcoffee-studio-media";
const MAX_BYTES = 20 * 1024 * 1024;

function cfg() {
  const url = process.env.STUDIO_SYNC_SUPABASE_URL;
  const key = process.env.STUDIO_SYNC_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Studio sync storage is not configured.");
  return { url: url.replace(/\/$/, ""), key };
}
function auth(key: string, extra: Record<string,string> = {}) {
  return { apikey:key, Authorization:"Bearer "+key, ...extra };
}
async function rest(path: string, init: RequestInit = {}) {
  const {url,key}=cfg();
  const response=await fetch(url+path,{...init,headers:auth(key,{"Content-Type":"application/json",...(init.headers as Record<string,string>||{})}),cache:"no-store"});
  const text=await response.text();
  if(!response.ok) throw new Error("Shared media metadata request failed.");
  return text?JSON.parse(text):null;
}
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, max-age=0"}});

export async function POST(request:NextRequest) {
  try {
    const id=request.headers.get("x-media-id")||"";
    const name=(request.headers.get("x-media-name")||"gorsel").slice(0,240);
    const type=request.headers.get("content-type")||"";
    const width=Number(request.headers.get("x-media-width")||0);
    const height=Number(request.headers.get("x-media-height")||0);
    if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!/^image\/(png|jpeg|webp|svg\+xml)$/.test(type)) return json({error:"Geçersiz görsel bilgisi."},400);
    const bytes=Buffer.from(await request.arrayBuffer());
    if(!bytes.length||bytes.length>MAX_BYTES) return json({error:"Görsel 20 MB sınırını aşıyor."},413);
    const extension=type==="image/jpeg"?"jpg":type==="image/svg+xml"?"svg":type.split("/")[1];
    const storagePath=WORKSPACE+"/"+id+"."+extension;
    const {url,key}=cfg();
    const upload=await fetch(url+"/storage/v1/object/"+BUCKET+"/"+storagePath.split("/").map(encodeURIComponent).join("/"),{
      method:"POST",headers:auth(key,{"Content-Type":type,"x-upsert":"true"}),body:bytes,cache:"no-store"
    });
    if(!upload.ok) throw new Error("Görsel ortak depolamaya yüklenemedi.");
    await rest("/rest/v1/studio_sync_media?on_conflict=workspace_id,media_id",{
      method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
      body:JSON.stringify([{workspace_id:WORKSPACE,media_id:id,file_name:name,mime_type:type,file_size:bytes.length,width:Number.isFinite(width)?width:0,height:Number.isFinite(height)?height:0,storage_path:storagePath,updated_at:new Date().toISOString()}])
    });
    return json({ok:true,id});
  } catch(error) {
    return json({error:error instanceof Error?error.message:"Görsel senkronize edilemedi."},503);
  }
}

export async function PATCH(request:NextRequest) {
  try {
    const body=await request.json();
    const id=String(body?.id||"");
    const type=String(body?.type||"");
    if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!/^image\/(png|jpeg|webp|svg\+xml)$/.test(type)) return json({error:"Geçersiz görsel bilgisi."},400);
    const extension=type==="image/jpeg"?"jpg":type==="image/svg+xml"?"svg":type.split("/")[1];
    const storagePath=WORKSPACE+"/"+id+"."+extension;
    await rest("/rest/v1/studio_sync_media?on_conflict=workspace_id,media_id",{
      method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
      body:JSON.stringify([{
        workspace_id:WORKSPACE,media_id:id,file_name:String(body.name||"gorsel").slice(0,240),
        mime_type:type,file_size:Number(body.size)||0,width:Number(body.width)||0,
        height:Number(body.height)||0,storage_path:storagePath,updated_at:new Date().toISOString()
      }])
    });
    return json({ok:true});
  } catch(error) {
    return json({error:error instanceof Error?error.message:"Görsel bilgisi kaydedilemedi."},503);
  }
}

export async function DELETE(request:NextRequest) {
  try {
    const body=await request.json();
    if(typeof body?.id!=="string"||! /^[a-zA-Z0-9_-]{1,100}$/.test(body.id)) return json({error:"Geçersiz görsel kimliği."},400);
    const {url,key}=cfg();
    const rows=await rest("/rest/v1/studio_sync_media?workspace_id=eq."+WORKSPACE+"&media_id=eq."+encodeURIComponent(body.id)+"&select=storage_path");
    const paths=(rows||[]).map((x:any)=>x.storage_path);
    if(paths.length) await fetch(url+"/storage/v1/object/"+BUCKET,{method:"DELETE",headers:auth(key),body:JSON.stringify({prefixes:paths}),cache:"no-store"});
    await rest("/rest/v1/studio_sync_media?workspace_id=eq."+WORKSPACE+"&media_id=eq."+encodeURIComponent(body.id),{method:"DELETE"});
    return json({ok:true});
  } catch(error) {
    return json({error:error instanceof Error?error.message:"Görsel silinemedi."},503);
  }
}
