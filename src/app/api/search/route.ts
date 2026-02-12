import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readSession } from '@/lib/auth';

export async function GET(req: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query') || '';
  if (!query.trim()) return NextResponse.json({ items: [] });

  const items = await prisma.chatRecord.findMany({
    where: {
      userId: session.userId,
      OR: [
        { question: { contains: query } },
        { answer: { contains: query } }
      ]
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  return NextResponse.json({ items });
}
