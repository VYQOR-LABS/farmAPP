import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.name || !body.email || !body.phone || !body.nationalId || !body.payoutNumber || !body.saccoId || !body.password) return NextResponse.json({ error: 'Complete every field.' }, { status: 400 });
  try { const result = await farmApi.registerOwner({ name: body.name, email: body.email, phone: body.phone, nationalId: body.nationalId, payoutNumber: body.payoutNumber, saccoId: body.saccoId, password: body.password }); const response=NextResponse.json(result); response.cookies.set('payassure-role','TRACTOR_OWNER',{httpOnly:true,sameSite:'lax',path:'/'}); return response; } catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not register owner'}, {status:400});}
}
