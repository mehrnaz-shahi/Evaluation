import { prisma } from "../lib/prisma";

const genres = ['داستانی', 'عاشقانه', 'جنایی', 'تاریخی', 'خودیاری'];

const samples = [
  {
    genre: "داستانی",
    slug: "sample-1",
    title: "نمونه داستانی اول",
    description: "یک نمونه کوتاه برای ارزیابی تجربه شنیداری.",
    author: "نویسنده نمونه",
    translator: "مترجم نمونه",
    narrator: "راوی نمونه",
    audioUrl: "/audio/sample-1.mp3",
    order: 1,
  },
  {
    genre: "عاشقانه",
    slug: "sample-2",
    title: "نمونه عاشقانه",
    description: "یک نمونه کوتاه با حال‌وهوای روایی و احساسی.",
    audioUrl: "/audio/sample-2.mp3",
    order: 2,
  },
  {
    genre: "جنایی",
    slug: "sample-3",
    title: "نمونه جنایی",
    description: "یک نمونه کوتاه با فضای روایی متفاوت.",
    audioUrl: "/audio/sample-3.mp3",
    order: 3,
  },
  {
    genre: "تاریخی",
    slug: "sample-4",
    title: "نمونه تاریخی",
    description: "یک نمونه کوتاه با روایت تاریخی.",
    audioUrl: "/audio/sample-4.mp3",
    order: 4,
  },
  {
    genre: "خودیاری",
    slug: "sample-5",
    title: "نمونه خودیاری",
    description: "یک نمونه کوتاه با لحن آموزشی و روایی.",
    audioUrl: "/audio/sample-5.mp3",
    order: 5,
  },
];

async function main() {
  for (const name of genres) {
    await prisma.genre.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  for (const item of samples) {
    // پیدا کردن یا ساختن ژانر
    const genre = await prisma.genre.upsert({
      where: {
        name: item.genre,
      },
      update: {},
      create: {
        name: item.genre,
      },
    });

    // ساختن یا به‌روزرسانی نمونه صوتی
    await prisma.audiobookSample.upsert({
      where: {
        slug: item.slug,
      },
      update: {
        title: item.title,
        description: item.description,
        author: "author" in item ? item.author : undefined,
        translator: "translator" in item ? item.translator : undefined,
        narrator: "narrator" in item ? item.narrator : undefined,
        audioUrl: item.audioUrl,
        order: item.order,
        stage: 1,
        genreId: genre.id,
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        author: "author" in item ? item.author : undefined,
        translator: "translator" in item ? item.translator : undefined,
        narrator: "narrator" in item ? item.narrator : undefined,
        audioUrl: item.audioUrl,
        order: item.order,
        stage: 1,
        genreId: genre.id,
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

