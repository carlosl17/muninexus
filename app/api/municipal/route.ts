import {NextRequest,NextResponse} from 'next/server';
import {handle} from '../../../lib/municipal.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){const headers={'Cache-Control':'no-store'};try{const raw=await req.text();if(raw.length>12000)return NextResponse.json({error:'Petición demasiado grande'},{status:413,headers});const b=JSON.parse(raw);const t=req.headers.get('authorization')?.replace(/^Bearer /,'');const data=await handle(b,t);return NextResponse.json({data},{headers});}catch(e){const err=e as Error & {status?:number};const status=err.status||500;return NextResponse.json({error:status<500?err.message:'No se completó la operación. Revisa los datos, permisos y disponibilidad del motor.'},{status,headers});}}
