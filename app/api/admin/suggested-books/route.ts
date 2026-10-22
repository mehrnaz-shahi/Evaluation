import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { createSuggestedBook, listSuggestedBooks } from '@/lib/suggested-books';
import { VOICE_CHARACTERS } from '@/lib/characters';

export const runtime = 'nodejs';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const books = await listSuggestedBooks(true);
  return NextResponse.json({
    books,
    characters: VOICE_CHARACTERS.map((item) => ({ name: item.name, desc: item.desc })),
  });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  try {
    const book = await createSuggestedBook({
      name: String(body.name ?? ''),
      narrator: body.narrator != null ? String(body.narrator) : undefined,
      translator: body.translator != null ? String(body.translator) : undefined,
      url: body.url != null ? String(body.url) : undefined,
      description: body.description != null ? String(body.description) : undefined,
      characterName: body.characterName != null ? String(body.characterName) : null,
      order: body.order != null ? Number(body.order) : undefined,
      isActive: body.isActive != null ? Boolean(body.isActive) : undefined,
    });
    return NextResponse.json({ book }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ایجاد کتاب انجام نشد.' },
      { status: 400 },
    );
  }
}
