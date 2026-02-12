import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readSession } from '@/lib/auth';

export async function POST(req: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { question, answer } = await req.json();
  if (!question || !answer) return NextResponse.json({ error: 'Пустые данные' }, { status: 400 });
  const record = await prisma.chatRecord.create({ data: { question, answer, userId: session.userId } });
  return NextResponse.json({ record });
}

export async function DELETE(req: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Нет id' }, { status: 400 });
  const record = await prisma.chatRecord.findUnique({ where: { id } });
  if (!record || record.userId !== session.userId) return NextResponse.json({ error: 'Не найдено' }, { status: 404 });
  await prisma.chatRecord.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
