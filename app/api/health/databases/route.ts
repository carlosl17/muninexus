import { NextRequest, NextResponse } from 'next/server';
import { authorized, diagnose } from '../../../../lib/diagnostics.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 45;
let inflight: ReturnType<typeof diagnose> | null = null;
export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /,'');
  const headers={'Cache-Control':'no-store'};
  if(!authorized(token))return NextResponse.json({error:'Acceso no autorizado o clave de diagnóstico sin configurar.'},{status:401,headers});
  if(!inflight)inflight=diagnose().finally(()=>{inflight=null});
  const databases=await inflight;
  return NextResponse.json({environment:process.env.VERCEL?'Vercel':'Node.js',databases},{headers});
}
