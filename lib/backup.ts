import { prisma } from '@/lib/prisma';

export const BACKUP_VERSION = 1 as const;

export type RestoreBackup = {
  version: typeof BACKUP_VERSION;
  kind: 'restore';
  exportedAt: string;
  tables: {
    genres: Array<{
      id: string;
      name: string;
      createdAt: string;
      updatedAt: string;
    }>;
    narrators: Array<{
      id: string;
      name: string;
      imageUrl: string;
      voiceSampleUrl: string;
      order: number;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
    participants: Array<{
      id: string;
      publicId: string;
      name: string;
      username: string;
      passwordHash: string;
      passwordHint: string | null;
      contactType: string | null;
      contactValue: string | null;
      age: number | null;
      audiobooksListened: number | null;
      favoriteGenre: string | null;
      gender: string | null;
      passwordResetToken: string | null;
      passwordResetExpires: string | null;
      voiceCharacter: string | null;
      createdAt: string;
      updatedAt: string;
    }>;
    audiobookSamples: Array<{
      id: string;
      slug: string;
      title: string;
      description: string | null;
      author: string | null;
      translator: string | null;
      narrator: string | null;
      coverImage: string | null;
      audioUrl: string;
      order: number;
      isActive: boolean;
      stage: number;
      genreId: string;
      createdAt: string;
      updatedAt: string;
    }>;
    participantAssignments: Array<{
      id: string;
      participantId: string;
      genreId: string;
      sampleId: string;
      isOptional: boolean;
      sortOrder: number;
      createdAt: string;
    }>;
    evaluations: Array<{
      id: string;
      participantId: string;
      sampleId: string;
      rating: number;
      comment: string;
      voiceUrl: string | null;
      createdAt: string;
      updatedAt: string;
    }>;
    stage2Groups: Array<{
      id: string;
      title: string;
      author: string | null;
      description: string | null;
      order: number;
      isActive: boolean;
      genreId: string;
      freeSampleId: string;
      premiumSampleId: string;
      createdAt: string;
      updatedAt: string;
    }>;
    stage2GroupAssignments: Array<{
      id: string;
      participantId: string;
      groupId: string;
      sortOrder: number;
      createdAt: string;
    }>;
    stage2Evaluations: Array<{
      id: string;
      participantId: string;
      groupId: string;
      preferredTier: string;
      freeMusic: number;
      freeNarrator: number;
      freeNarrative: number;
      premiumMusic: number;
      premiumNarrator: number;
      premiumNarrative: number;
      comment: string;
      createdAt: string;
      updatedAt: string;
    }>;
    suggestedBooks: Array<{
      id: string;
      name: string;
      narrator: string | null;
      translator: string | null;
      url: string | null;
      description: string | null;
      characterName: string | null;
      order: number;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
  };
};

function iso(value: Date | string | null | undefined) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function requiredIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function dateOrNull(value: string | null | undefined) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error(`تاریخ نامعتبر: ${value}`);
  return parsed;
}

function requiredDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error(`تاریخ نامعتبر: ${value}`);
  return parsed;
}

export async function collectDatabaseBackup() {
  const [
    genres,
    narrators,
    participants,
    audiobookSamples,
    participantAssignments,
    evaluations,
    stage2Groups,
    stage2GroupAssignments,
    stage2Evaluations,
    suggestedBooks,
  ] = await Promise.all([
    prisma.genre.findMany({ orderBy: { name: 'asc' } }),
    prisma.narrator.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] }),
    prisma.participant.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.audiobookSample.findMany({ orderBy: [{ order: 'asc' }, { title: 'asc' }] }),
    prisma.participantAssignment.findMany({ orderBy: [{ participantId: 'asc' }, { sortOrder: 'asc' }] }),
    prisma.evaluation.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.stage2Group.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] }),
    prisma.participantStage2GroupAssignment.findMany({ orderBy: [{ participantId: 'asc' }, { sortOrder: 'asc' }] }),
    prisma.stage2Evaluation.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.suggestedBook.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] }),
  ]);

  const restore: RestoreBackup = {
    version: BACKUP_VERSION,
    kind: 'restore',
    exportedAt: new Date().toISOString(),
    tables: {
      genres: genres.map((row) => ({
        id: row.id,
        name: row.name,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      narrators: narrators.map((row) => ({
        id: row.id,
        name: row.name,
        imageUrl: row.imageUrl,
        voiceSampleUrl: row.voiceSampleUrl,
        order: row.order,
        isActive: row.isActive,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      participants: participants.map((row) => ({
        id: row.id,
        publicId: row.publicId,
        name: row.name,
        username: row.username,
        passwordHash: row.passwordHash,
        passwordHint: row.passwordHint,
        contactType: row.contactType,
        contactValue: row.contactValue,
        age: row.age,
        audiobooksListened: row.audiobooksListened,
        favoriteGenre: row.favoriteGenre,
        gender: row.gender,
        passwordResetToken: row.passwordResetToken,
        passwordResetExpires: iso(row.passwordResetExpires),
        voiceCharacter: row.voiceCharacter,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      audiobookSamples: audiobookSamples.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        author: row.author,
        translator: row.translator,
        narrator: row.narrator,
        coverImage: row.coverImage,
        audioUrl: row.audioUrl,
        order: row.order,
        isActive: row.isActive,
        stage: row.stage,
        genreId: row.genreId,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      participantAssignments: participantAssignments.map((row) => ({
        id: row.id,
        participantId: row.participantId,
        genreId: row.genreId,
        sampleId: row.sampleId,
        isOptional: row.isOptional,
        sortOrder: row.sortOrder,
        createdAt: requiredIso(row.createdAt),
      })),
      evaluations: evaluations.map((row) => ({
        id: row.id,
        participantId: row.participantId,
        sampleId: row.sampleId,
        rating: row.rating,
        comment: row.comment,
        voiceUrl: row.voiceUrl,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      stage2Groups: stage2Groups.map((row) => ({
        id: row.id,
        title: row.title,
        author: row.author,
        description: row.description,
        order: row.order,
        isActive: row.isActive,
        genreId: row.genreId,
        freeSampleId: row.freeSampleId,
        premiumSampleId: row.premiumSampleId,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      stage2GroupAssignments: stage2GroupAssignments.map((row) => ({
        id: row.id,
        participantId: row.participantId,
        groupId: row.groupId,
        sortOrder: row.sortOrder,
        createdAt: requiredIso(row.createdAt),
      })),
      stage2Evaluations: stage2Evaluations.map((row) => ({
        id: row.id,
        participantId: row.participantId,
        groupId: row.groupId,
        preferredTier: row.preferredTier,
        freeMusic: row.freeMusic,
        freeNarrator: row.freeNarrator,
        freeNarrative: row.freeNarrative,
        premiumMusic: row.premiumMusic,
        premiumNarrator: row.premiumNarrator,
        premiumNarrative: row.premiumNarrative,
        comment: row.comment,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
      suggestedBooks: suggestedBooks.map((row) => ({
        id: row.id,
        name: row.name,
        narrator: row.narrator,
        translator: row.translator,
        url: row.url,
        description: row.description,
        characterName: row.characterName,
        order: row.order,
        isActive: row.isActive,
        createdAt: requiredIso(row.createdAt),
        updatedAt: requiredIso(row.updatedAt),
      })),
    },
  };

  const readable = {
    version: BACKUP_VERSION,
    kind: 'readable' as const,
    title: 'پشتیبان خوانا از داده‌های سامانه ارزیابی کتاب‌صوتی',
    exportedAt: restore.exportedAt,
    notes: [
      'این فایل برای مطالعه و بررسی انسانی است.',
      'رمز عبور کاربران به‌صورت هش نمایش داده نمی‌شود.',
      'برای بازگردانی به پایگاه‌داده از فایل restore استفاده کنید.',
    ],
    summary: {
      genres: restore.tables.genres.length,
      narrators: restore.tables.narrators.length,
      participants: restore.tables.participants.length,
      audiobookSamples: restore.tables.audiobookSamples.length,
      participantAssignments: restore.tables.participantAssignments.length,
      evaluations: restore.tables.evaluations.length,
      stage2Groups: restore.tables.stage2Groups.length,
      stage2GroupAssignments: restore.tables.stage2GroupAssignments.length,
      stage2Evaluations: restore.tables.stage2Evaluations.length,
      suggestedBooks: restore.tables.suggestedBooks.length,
    },
    sections: {
      'ژانرها': restore.tables.genres.map((row) => ({
        شناسه: row.id,
        نام: row.name,
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'راوی‌ها': restore.tables.narrators.map((row) => ({
        شناسه: row.id,
        نام: row.name,
        'آدرس تصویر': row.imageUrl,
        'آدرس نمونه صدا': row.voiceSampleUrl,
        ترتیب: row.order,
        فعال: row.isActive ? 'بله' : 'خیر',
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'کاربران': restore.tables.participants.map((row) => ({
        شناسه: row.id,
        'شناسه عمومی': row.publicId,
        نام: row.name,
        نام‌کاربری: row.username,
        'نوع تماس': row.contactType,
        'مقدار تماس': row.contactValue,
        سن: row.age,
        'تعداد کتاب‌صوتی شنیده‌شده': row.audiobooksListened,
        'ژانر محبوب': row.favoriteGenre,
        جنسیت: row.gender,
        'شخصیت صوتی': row.voiceCharacter,
        'راهنمای رمز': row.passwordHint,
        'رمز عبور': '[مخفی]',
        'توکن بازیابی رمز': row.passwordResetToken ? '[موجود]' : null,
        'انقضای توکن بازیابی': row.passwordResetExpires,
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'نمونه‌های صوتی': restore.tables.audiobookSamples.map((row) => ({
        شناسه: row.id,
        اسلاگ: row.slug,
        عنوان: row.title,
        توضیحات: row.description,
        نویسنده: row.author,
        مترجم: row.translator,
        راوی: row.narrator,
        'تصویر جلد': row.coverImage,
        'آدرس فایل صوتی': row.audioUrl,
        ترتیب: row.order,
        فعال: row.isActive ? 'بله' : 'خیر',
        مرحله: row.stage,
        'شناسه ژانر': row.genreId,
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'تخصیص نمونه‌ها به کاربران': restore.tables.participantAssignments.map((row) => ({
        شناسه: row.id,
        'شناسه کاربر': row.participantId,
        'شناسه ژانر': row.genreId,
        'شناسه نمونه': row.sampleId,
        اختیاری: row.isOptional ? 'بله' : 'خیر',
        ترتیب: row.sortOrder,
        'تاریخ ایجاد': row.createdAt,
      })),
      'ارزیابی‌های مرحله اول': restore.tables.evaluations.map((row) => ({
        شناسه: row.id,
        'شناسه کاربر': row.participantId,
        'شناسه نمونه': row.sampleId,
        امتیاز: row.rating,
        نظر: row.comment,
        'آدرس نظر صوتی': row.voiceUrl,
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'گروه‌های مقایسه مرحله دوم': restore.tables.stage2Groups.map((row) => ({
        شناسه: row.id,
        'نام کتاب': row.title,
        نویسنده: row.author,
        توضیحات: row.description,
        'شناسه ژانر': row.genreId,
        'نسخه شخصی‌سازی‌نشده': row.freeSampleId,
        'نسخه شخصی‌سازی‌شده': row.premiumSampleId,
        فعال: row.isActive ? 'بله' : 'خیر',
        'تاریخ ایجاد': row.createdAt,
      })),
      'تخصیص گروه‌های مرحله دوم': restore.tables.stage2GroupAssignments.map((row) => ({
        شناسه: row.id,
        'شناسه کاربر': row.participantId,
        'شناسه گروه': row.groupId,
        ترتیب: row.sortOrder,
        'تاریخ ایجاد': row.createdAt,
      })),
      'ارزیابی‌های مرحله دوم': restore.tables.stage2Evaluations.map((row) => ({
        شناسه: row.id,
        'شناسه کاربر': row.participantId,
        'شناسه گروه': row.groupId,
        'نسخه ترجیحی':
          row.preferredTier === 'premium' ? 'شخصی‌سازی‌شده' : 'شخصی‌سازی‌نشده',
        'موسیقی شخصی‌سازی‌نشده': row.freeMusic,
        'راوی شخصی‌سازی‌نشده': row.freeNarrator,
        'لحن روایی شخصی‌سازی‌نشده': row.freeNarrative,
        'موسیقی شخصی‌سازی‌شده': row.premiumMusic,
        'راوی شخصی‌سازی‌شده': row.premiumNarrator,
        'لحن روایی شخصی‌سازی‌شده': row.premiumNarrative,
        توضیح: row.comment,
        'تاریخ ایجاد': row.createdAt,
        'آخرین بروزرسانی': row.updatedAt,
      })),
      'کتاب‌های پیشنهادی': restore.tables.suggestedBooks.map((row) => ({
        شناسه: row.id,
        نام: row.name,
        راوی: row.narrator,
        مترجم: row.translator,
        لینک: row.url,
        توضیحات: row.description,
        شخصیت: row.characterName,
        ترتیب: row.order,
        فعال: row.isActive ? 'بله' : 'خیر',
        'تاریخ ایجاد': row.createdAt,
      })),
    },
  };

  return { restore, readable };
}

export function parseRestoreBackup(input: unknown): RestoreBackup {
  if (!input || typeof input !== 'object') {
    throw new Error('فایل پشتیبان معتبر نیست.');
  }
  const data = input as Partial<RestoreBackup>;
  if (data.kind !== 'restore') {
    throw new Error('این فایل برای بازگردانی نیست. فایل restore را انتخاب کنید.');
  }
  if (data.version !== BACKUP_VERSION) {
    throw new Error(`نسخه پشتیبان پشتیبانی نمی‌شود (نسخه مورد انتظار: ${BACKUP_VERSION}).`);
  }
  if (!data.tables || typeof data.tables !== 'object') {
    throw new Error('ساختار جداول در فایل پشتیبان ناقص است.');
  }

  const tables = data.tables;
  const required = [
    'genres',
    'narrators',
    'participants',
    'audiobookSamples',
    'participantAssignments',
    'evaluations',
    'stage2Evaluations',
  ] as const;

  for (const key of required) {
    if (!Array.isArray(tables[key])) {
      throw new Error(`جدول ${key} در فایل پشتیبان موجود نیست.`);
    }
  }
  if (tables.stage2Groups != null && !Array.isArray(tables.stage2Groups)) {
    throw new Error('جدول stage2Groups در فایل پشتیبان معتبر نیست.');
  }
  if (tables.stage2GroupAssignments != null && !Array.isArray(tables.stage2GroupAssignments)) {
    throw new Error('جدول stage2GroupAssignments در فایل پشتیبان معتبر نیست.');
  }
  if (tables.suggestedBooks != null && !Array.isArray(tables.suggestedBooks)) {
    throw new Error('جدول suggestedBooks در فایل پشتیبان معتبر نیست.');
  }

  return {
    version: BACKUP_VERSION,
    kind: 'restore',
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    tables: {
      genres: tables.genres,
      narrators: tables.narrators,
      participants: tables.participants,
      audiobookSamples: tables.audiobookSamples,
      participantAssignments: tables.participantAssignments,
      evaluations: tables.evaluations,
      stage2Groups: tables.stage2Groups || [],
      stage2GroupAssignments: tables.stage2GroupAssignments || [],
      stage2Evaluations: tables.stage2Evaluations,
      suggestedBooks: tables.suggestedBooks || [],
    },
  };
}

export async function restoreDatabaseBackup(backup: RestoreBackup) {
  const { tables } = backup;

  await prisma.$transaction(async (tx) => {
    for (const row of tables.genres) {
      await tx.genre.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          name: row.name,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          name: row.name,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.narrators) {
      await tx.narrator.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          name: row.name,
          imageUrl: row.imageUrl,
          voiceSampleUrl: row.voiceSampleUrl,
          order: row.order,
          isActive: row.isActive,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          name: row.name,
          imageUrl: row.imageUrl,
          voiceSampleUrl: row.voiceSampleUrl,
          order: row.order,
          isActive: row.isActive,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.participants) {
      await tx.participant.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          publicId: row.publicId,
          name: row.name,
          username: row.username,
          passwordHash: row.passwordHash,
          passwordHint: row.passwordHint,
          contactType: row.contactType,
          contactValue: row.contactValue,
          age: row.age,
          audiobooksListened: row.audiobooksListened,
          favoriteGenre: row.favoriteGenre,
          gender: row.gender,
          passwordResetToken: row.passwordResetToken,
          passwordResetExpires: dateOrNull(row.passwordResetExpires),
          voiceCharacter: row.voiceCharacter,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          publicId: row.publicId,
          name: row.name,
          username: row.username,
          passwordHash: row.passwordHash,
          passwordHint: row.passwordHint,
          contactType: row.contactType,
          contactValue: row.contactValue,
          age: row.age,
          audiobooksListened: row.audiobooksListened,
          favoriteGenre: row.favoriteGenre,
          gender: row.gender,
          passwordResetToken: row.passwordResetToken,
          passwordResetExpires: dateOrNull(row.passwordResetExpires),
          voiceCharacter: row.voiceCharacter,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.audiobookSamples) {
      await tx.audiobookSample.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          slug: row.slug,
          title: row.title,
          description: row.description,
          author: row.author,
          translator: row.translator,
          narrator: row.narrator,
          coverImage: row.coverImage,
          audioUrl: row.audioUrl,
          order: row.order,
          isActive: row.isActive,
          stage: row.stage,
          genreId: row.genreId,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          slug: row.slug,
          title: row.title,
          description: row.description,
          author: row.author,
          translator: row.translator,
          narrator: row.narrator,
          coverImage: row.coverImage,
          audioUrl: row.audioUrl,
          order: row.order,
          isActive: row.isActive,
          stage: row.stage,
          genreId: row.genreId,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.participantAssignments) {
      await tx.participantAssignment.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          participantId: row.participantId,
          genreId: row.genreId,
          sampleId: row.sampleId,
          isOptional: row.isOptional,
          sortOrder: row.sortOrder,
          createdAt: requiredDate(row.createdAt),
        },
        update: {
          participantId: row.participantId,
          genreId: row.genreId,
          sampleId: row.sampleId,
          isOptional: row.isOptional,
          sortOrder: row.sortOrder,
          createdAt: requiredDate(row.createdAt),
        },
      });
    }

    for (const row of tables.evaluations) {
      await tx.evaluation.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          participantId: row.participantId,
          sampleId: row.sampleId,
          rating: row.rating,
          comment: row.comment,
          voiceUrl: row.voiceUrl,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          participantId: row.participantId,
          sampleId: row.sampleId,
          rating: row.rating,
          comment: row.comment,
          voiceUrl: row.voiceUrl,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.stage2Groups || []) {
      await tx.stage2Group.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          title: row.title,
          author: row.author ?? null,
          description: row.description,
          order: row.order,
          isActive: row.isActive,
          genreId: row.genreId,
          freeSampleId: row.freeSampleId,
          premiumSampleId: row.premiumSampleId,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          title: row.title,
          author: row.author ?? null,
          description: row.description,
          order: row.order,
          isActive: row.isActive,
          genreId: row.genreId,
          freeSampleId: row.freeSampleId,
          premiumSampleId: row.premiumSampleId,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.stage2GroupAssignments || []) {
      await tx.participantStage2GroupAssignment.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          participantId: row.participantId,
          groupId: row.groupId,
          sortOrder: row.sortOrder,
          createdAt: requiredDate(row.createdAt),
        },
        update: {
          participantId: row.participantId,
          groupId: row.groupId,
          sortOrder: row.sortOrder,
          createdAt: requiredDate(row.createdAt),
        },
      });
    }

    for (const row of tables.stage2Evaluations) {
      await tx.stage2Evaluation.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          participantId: row.participantId,
          groupId: row.groupId,
          preferredTier: row.preferredTier,
          freeMusic: row.freeMusic,
          freeNarrator: row.freeNarrator,
          freeNarrative: row.freeNarrative,
          premiumMusic: row.premiumMusic,
          premiumNarrator: row.premiumNarrator,
          premiumNarrative: row.premiumNarrative,
          comment: row.comment ?? '',
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          participantId: row.participantId,
          groupId: row.groupId,
          preferredTier: row.preferredTier,
          freeMusic: row.freeMusic,
          freeNarrator: row.freeNarrator,
          freeNarrative: row.freeNarrative,
          premiumMusic: row.premiumMusic,
          premiumNarrator: row.premiumNarrator,
          premiumNarrative: row.premiumNarrative,
          comment: row.comment ?? '',
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }

    for (const row of tables.suggestedBooks || []) {
      await tx.suggestedBook.upsert({
        where: { id: row.id },
        create: {
          id: row.id,
          name: row.name,
          narrator: row.narrator,
          translator: row.translator,
          url: row.url,
          description: row.description,
          characterName: row.characterName,
          order: row.order,
          isActive: row.isActive,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
        update: {
          name: row.name,
          narrator: row.narrator,
          translator: row.translator,
          url: row.url,
          description: row.description,
          characterName: row.characterName,
          order: row.order,
          isActive: row.isActive,
          createdAt: requiredDate(row.createdAt),
          updatedAt: requiredDate(row.updatedAt),
        },
      });
    }
  }, { timeout: 120_000 });

  return {
    genres: tables.genres.length,
    narrators: tables.narrators.length,
    participants: tables.participants.length,
    audiobookSamples: tables.audiobookSamples.length,
    participantAssignments: tables.participantAssignments.length,
    evaluations: tables.evaluations.length,
    stage2Groups: (tables.stage2Groups || []).length,
    stage2GroupAssignments: (tables.stage2GroupAssignments || []).length,
    stage2Evaluations: tables.stage2Evaluations.length,
    suggestedBooks: (tables.suggestedBooks || []).length,
  };
}
