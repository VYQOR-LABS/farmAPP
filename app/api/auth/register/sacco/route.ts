import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.name || !body.registrationNumber || !body.contactPerson || !body.email || !body.phone || !body.payoutNumber || !body.password) return NextResponse.json({ error: 'Complete every field.' }, { status: 400 });
  if (!/^254/.test(body.phone.replace(/\s/g,''))) return NextResponse.json({ error: 'Enter a valid Kenyan phone number.' }, { status: 400 });
  try { const result = await farmApi.registerSacco(body); const response=NextResponse.json(result); response.cookies.set('payassure-role','SACCO',{httpOnly:true,sameSite:'lax',path:'/'}); return response; } catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not register sacco'}, {status:400});}
}
