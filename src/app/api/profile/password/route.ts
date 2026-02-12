import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { readSession } from '@/lib/auth';

export async function POST(req: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { current, next } = await req.json();
  if (!current || !next || next.length < 6) {
    return NextResponse.json({ error: 'Пароль слишком короткий' }, { status: 400 });
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 });
  const ok = await bcrypt.compare(current, user.password);
  if (!ok) return NextResponse.json({ error: 'Текущий пароль неверен' }, { status: 403 });
  const hashed = await bcrypt.hash(next, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });
  return NextResponse.json({ ok: true });
}
