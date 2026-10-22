import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { deleteStage2Group, updateStage2Group, withPlayableGroupAudio } from '@/lib/stage2-groups';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه گروه معتبر نیست.' }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  try {
    const group = await updateStage2Group(id, {
      title: body.title != null ? String(body.title) : undefined,
      author: body.author != null ? String(body.author) : undefined,
      freeSampleId: body.freeSampleId != null ? String(body.freeSampleId).trim() : undefined,
      premiumSampleId: body.premiumSampleId != null ? String(body.premiumSampleId).trim() : undefined,
      order: body.order != null ? Number(body.order) : undefined,
      isActive: body.isActive != null ? Boolean(body.isActive) : undefined,
    });
    return NextResponse.json({ group: await withPlayableGroupAudio(group) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ویرایش گروه انجام نشد.' },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه گروه معتبر نیست.' }, { status: 400 });

  try {
    await deleteStage2Group(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'حذف گروه انجام نشد.' },
      { status: 400 },
    );
  }
}
