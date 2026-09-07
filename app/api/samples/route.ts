import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const samples = await prisma.audiobookSample.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, slug: true, title: true, description: true, coverImage: true, audioUrl: true, order: true, genre: { select: { name: true } } },
  });
  return NextResponse.json({ samples });
}
