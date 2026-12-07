import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
const ORDER_STATUSES = ["Created","Picking","Invoiced","Shipped","Cancelled","Delivered","UnDelivered","Returned","AtCollectionPoint","UnPacked","UnSupplied","Awaiting","Verified"] as const;
const DAY=24*60*60*1000, MAX_RANGE=30*DAY, MAX_WINDOW=14*DAY, PAGE_SIZE=200, MAX_PAGES=50;
function istanbulDateKey(value:number){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));const get=(type:string)=>parts.find(part=>part.type===type)?.value||"00";return get("year")+"-"+get("month")+"-"+get("day");}
function calendarDayNumber(key:string){const [year,month,day]=key.split("-").map(Number);return Date.UTC(year,month-1,day)/DAY;}
type OrderPackage=Record<string,any>;
function asTimestamp(value:string|null,fallback:number){if(!value)return fallback;const parsed=Number(value);return Number.isFinite(parsed)&&parsed>0?parsed:NaN;}
export async function GET(request:NextRequest){
 try{
  const {supplierId}=credentials();const url=new URL(request.url);const requestedStatus=url.searchParams.get("status")||"all";
  const isAll=requestedStatus.toLowerCase()==="all";
  const statuses:(typeof ORDER_STATUSES[number]|null)[]=isAll?[null]:ORDER_STATUSES.filter(status=>status===requestedStatus);
  if(!statuses.length)return NextResponse.json({error:"Geçersiz sipariş durumu."},{status:400});
  const now=Date.now(),startDate=asTimestamp(url.searchParams.get("startDate"),now-MAX_RANGE),endDate=asTimestamp(url.searchParams.get("endDate"),now);
  if(!Number.isFinite(startDate)||!Number.isFinite(endDate)||startDate>=endDate)return NextResponse.json({error:"Geçerli bir başlangıç ve bitiş tarihi seçin."},{status:400});
  const startDay=calendarDayNumber(istanbulDateKey(startDate)),endDay=calendarDayNumber(istanbulDateKey(endDate)),todayDay=calendarDayNumber(istanbulDateKey(now));
  const calendarDays=endDay-startDay+1;
  if(calendarDays>30)return NextResponse.json({error:"Seçilen aralık "+calendarDays+" takvim günü. Trendyol en fazla 30 günlük sorguya izin veriyor."},{status:400});
  if(endDay>todayDay)return NextResponse.json({error:"Bitiş tarihi gelecekte olamaz. Bugün veya daha önce bir tarih seçin."},{status:400});
  const packages=new Map<string,OrderPackage>();let truncated=false,requestCount=0;
  for(const status of statuses){
   for(let windowStart=startDate;windowStart<endDate;windowStart+=MAX_WINDOW){
    const windowEnd=Math.min(windowStart+MAX_WINDOW-1,endDate);
    const baseParams=new URLSearchParams({page:"0",size:String(PAGE_SIZE),startDate:String(Math.floor(windowStart)),endDate:String(Math.floor(windowEnd)),orderByField:"PackageLastModifiedDate",orderByDirection:"DESC"});
    if(status)baseParams.set("status",status);
    const firstPage=await trendyolRequest(`/integration/order/sellers/${encodeURIComponent(supplierId)}/v2/orders?${baseParams}`);requestCount++;
    const firstContent:OrderPackage[]=Array.isArray(firstPage?.content)?firstPage.content:[],totalPages=Math.max(1,Number(firstPage?.totalPages)||1),totalElements=Number(firstPage?.totalElements)||firstContent.length;
    if(totalElements>10000||totalPages>MAX_PAGES)truncated=true;
    const addPackages=(items:OrderPackage[])=>{for(const item of items){const key=String(item.shipmentPackageId??item.orderNumber??"");if(key)packages.set(key,item);}};
    addPackages(firstContent);
    for(let page=1;page<Math.min(totalPages,MAX_PAGES);page++){
     const params=new URLSearchParams(baseParams);params.set("page",String(page));
     const result=await trendyolRequest(`/integration/order/sellers/${encodeURIComponent(supplierId)}/v2/orders?${params}`);requestCount++;
     const items:OrderPackage[]=Array.isArray(result?.content)?result.content:[];addPackages(items);if(!items.length)break;
    }
   }
  }
  const content=[...packages.values()].sort((a,b)=>Number(b.packageLastModifiedDate||b.orderDate||b.orderDateTime||0)-Number(a.packageLastModifiedDate||a.orderDate||a.orderDateTime||0));
  const statusCounts=content.reduce<Record<string,number>>((counts,item)=>{const key=String(item.status||"Unknown");counts[key]=(counts[key]||0)+1;return counts;},{});
  return NextResponse.json({content,totalElements:content.length,totalStatuses:Object.keys(statusCounts).length,statusCounts,startDate,endDate,requestCount,truncated,message:truncated?"Bazı sorgu pencerelerinde Trendyol'un 10.000 kayıt / 50 sayfa sınırına ulaşıldı. Daha dar tarih aralığı seçin.":undefined});
 }catch(error){const e=safeError(error);return NextResponse.json({error:e.message},{status:e.status});}
}
