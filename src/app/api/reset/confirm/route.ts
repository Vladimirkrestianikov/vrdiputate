import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

const DEFAULT_SECRET = 'change-me-in-.env';

function getSecret() {
  const secret = process.env.AUTH_SECRET || DEFAULT_SECRET;
  return new TextEncoder().encode(secret);
}

export async function POST(req: Request) {
  const { token, password } = await req.json();
  if (!token || !password || password.length < 6) {
    return NextResponse.json({ error: 'Неверные данные' }, { status: 400 });
  }
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const uid = (payload as any).uid as number | undefined;
    if (!uid) throw new Error('bad');
    const hashed = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id: uid }, data: { password: hashed } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: 'Токен недействителен или истёк' }, { status: 400 });
  }
}
