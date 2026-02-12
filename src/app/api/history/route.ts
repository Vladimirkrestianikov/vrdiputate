import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readSession } from '@/lib/auth';

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const items = await prisma.chatRecord.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  return NextResponse.json({ items });
}
