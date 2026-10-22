import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { deleteSuggestedBook, updateSuggestedBook } from '@/lib/suggested-books';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  try {
    const book = await updateSuggestedBook(id, {
      name: body.name != null ? String(body.name) : undefined,
      narrator: body.narrator != null ? String(body.narrator) : undefined,
      translator: body.translator != null ? String(body.translator) : undefined,
      url: body.url != null ? String(body.url) : undefined,
      description: body.description != null ? String(body.description) : undefined,
      characterName: body.characterName != null ? String(body.characterName) : undefined,
      order: body.order != null ? Number(body.order) : undefined,
      isActive: body.isActive != null ? Boolean(body.isActive) : undefined,
    });
    return NextResponse.json({ book });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ویرایش کتاب انجام نشد.' },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400 });

  try {
    await deleteSuggestedBook(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'حذف کتاب انجام نشد.' },
      { status: 400 },
    );
  }
}
