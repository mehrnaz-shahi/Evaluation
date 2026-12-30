"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  BookOpen,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GitCompareArrows,
  Headphones,
  Loader2,
  MessageSquareText,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { genderLabel } from "@/lib/profile";
import { STAGE2_SAMPLE_COUNT } from "@/lib/sample-stage";
import { VOICE_CHARACTERS } from "@/lib/characters";
import AdminShell from "@/components/AdminShell";
import ConfirmModal from "@/components/ConfirmModal";
import ModalShell from "@/components/ModalShell";
import SelectInput from "@/components/SelectInput";
import { toastError, toastSuccess } from "@/components/ToastHost";

type EvaluationRow = {
  id: string;
  rating: number;
  comment: string;
  voiceUrl?: string | null;
  createdAt: string;
  participant: {
    publicId: string;
    name: string;
    username?: string;
    contactType?: string | null;
    contactValue?: string | null;
  };
  sample: {
    id: string;
    title: string;
    audioUrl: string;
    genre: { name: string };
  };
};

type SampleRow = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
  audioUrl: string;
  order: number;
  isActive: boolean;
  stage?: number;
  createdAt: string;
  genre: { id: string; name: string };
  _count: { evaluations: number };
};

type Stage2Option = {
  id: string;
  title: string;
  author?: string | null;
  description: string | null;
  genre: { id: string; name: string };
  freeSample: { id: string; title: string; audioUrl: string };
  premiumSample: { id: string; title: string; audioUrl: string };
};

type Stage2ScoreKey = "music" | "narrator" | "narrative";

type Stage2SampleDetails = {
  id: string;
  title: string;
  narrator: string | null;
  translator: string | null;
};

type Stage2EvaluationRow = {
  id: string;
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
  participant?: {
    publicId: string;
    name: string;
    username?: string;
    contactType?: string | null;
    contactValue?: string | null;
  };
  group: {
    id: string;
    title: string;
    author: string | null;
    genre: { name: string };
    freeSample: Stage2SampleDetails;
    premiumSample: Stage2SampleDetails;
  };
};

type ParticipantBookRecommendation = {
  id: string;
  name: string;
  author?: string | null;
  url: string | null;
  translator: string | null;
  description?: string | null;
  order: number;
};

type SuggestedBookOption = {
  id: string;
  name: string;
  narrator: string | null;
  translator: string | null;
  url: string | null;
  description: string | null;
};

type ParticipantRow = {
  id: string;
  publicId: string;
  name: string;
  username: string;
  contactType: string | null;
  contactValue: string | null;
  age?: number | null;
  audiobooksListened?: number | null;
  favoriteGenre?: string | null;
  gender?: string | null;
  voiceCharacter?: string | null;
  createdAt: string;
  _count: { evaluations: number; stage2Evaluations?: number };
  stage2Evaluations?: Stage2EvaluationRow[];
  bookRecommendations?: ParticipantBookRecommendation[];
};

const stage2ScoreFields: { key: Stage2ScoreKey; label: string }[] = [
  { key: "music", label: "موسیقی" },
  { key: "narrator", label: "راوی" },
  { key: "narrative", label: "لحن و روایت" },
];

function stage2Scores(item: Stage2EvaluationRow, tier: "free" | "premium") {
  if (tier === "premium") {
    return {
      music: item.premiumMusic,
      narrator: item.premiumNarrator,
      narrative: item.premiumNarrative,
    };
  }
  return {
    music: item.freeMusic,
    narrator: item.freeNarrator,
    narrative: item.freeNarrative,
  };
}

function preferredTierLabel(tier: string) {
  if (tier === "premium") return "نسخه اول";
  if (tier === "free") return "نسخه دوم";
  return tier || "—";
}

function ScoreStars({ value }: { value: number }) {
  const safe = Math.min(5, Math.max(0, value));
  return (
    <span className="text-sm tracking-widest text-[#F5B942]" dir="ltr">
      {"★".repeat(safe)}
      <span className="text-[#E5E7EB]">{"★".repeat(Math.max(0, 5 - safe))}</span>
    </span>
  );
}

const ratingLabels = ["", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

const contactLabels: Record<string, string> = {
  phone: "تلفن",
  email: "ایمیل",
  telegram: "تلگرام",
  // whatsapp: 'واتساپ',
  other: "سایر",
};

function commentExportText(item: EvaluationRow) {
  const parts = [item.comment.trim()];
  if (item.voiceUrl) parts.push(item.voiceUrl);
  return parts.filter(Boolean).join("\n") || "نظر صوتی";
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string) {
  const text = value.replace(/\r\n/g, "\n");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function escapeXml(value: string) {
  return value
    .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "\uFFFD")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\r/g, "&#13;")
    .replace(/\n/g, "&#10;");
}

function exportResults(
  header: string[],
  data: (string | number)[][],
  filename: string,
  format: "csv" | "xls",
) {
  if (format === "csv") {
    const csv = [
      "\uFEFF" + header.map(escapeCsv).join(","),
      ...data.map((line) => line.map((cell) => escapeCsv(String(cell))).join(",")),
    ].join("\n");
    downloadBlob(csv, `${filename}.csv`, "text/csv;charset=utf-8");
    return;
  }

  const xmlRows = [header, ...data]
    .map((line) => {
      const cells = line.map((cell) => {
        const type = typeof cell === "number" ? "Number" : "String";
        return `<Cell><Data ss:Type="${type}">${escapeXml(String(cell))}</Data></Cell>`;
      });
      return `<Row>${cells.join("")}</Row>`;
    })
    .join("");
  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="نتایج"><Table>${xmlRows}</Table></Worksheet>
</Workbook>`;
  downloadBlob(workbook, `${filename}.xls`, "application/vnd.ms-excel");
}

function exportUserResults(
  rows: EvaluationRow[],
  username: string,
  format: "csv" | "xls",
) {
  const safeName =
    (username || "user").replace(/[^\w\u0600-\u06FF-]+/g, "-").slice(0, 40) ||
    "user";
  exportResults(
    ["عنوان نمونه", "نظر", "امتیاز"],
    rows.map((item) => [
      item.sample.title,
      commentExportText(item),
      String(item.rating),
    ]),
    `${safeName}-evaluations`,
    format,
  );
}

function exportAllResults(rows: EvaluationRow[], format: "csv" | "xls") {
  exportResults(
    ["نام کاربری", "راه ارتباطی", "عنوان نمونه", "نظر", "امتیاز"],
    rows.map((item) => [
      item.participant.username ||
        item.participant.name ||
        item.participant.publicId,
      item.participant.contactValue
        ? `${contactLabels[item.participant.contactType || ""] || "سایر"} · ${item.participant.contactValue}`
        : "",
      item.sample.title,
      commentExportText(item),
      String(item.rating),
    ]),
    "all-evaluations",
    format,
  );
}

function exportStage2Results(users: ParticipantRow[], filename: string) {
  exportResults(
    [
      "شناسه عمومی کاربر", "نام کاربری", "نام", "نوع راه ارتباطی", "راه ارتباطی",
      "سن", "جنسیت", "ژانر محبوب", "تعداد کتاب‌های شنیده‌شده", "شخصیت صوتی",
      "شناسه ارزیابی", "شناسه گروه", "عنوان گروه", "نویسنده", "ژانر گروه",
      "شناسه نسخه اول", "عنوان نسخه اول", "راوی نسخه اول", "مترجم نسخه اول",
      "امتیاز موسیقی نسخه اول", "امتیاز راوی نسخه اول", "امتیاز لحن و روایت نسخه اول",
      "شناسه نسخه دوم", "عنوان نسخه دوم", "راوی نسخه دوم", "مترجم نسخه دوم",
      "امتیاز موسیقی نسخه دوم", "امتیاز راوی نسخه دوم", "امتیاز لحن و روایت نسخه دوم",
      "نسخه ترجیحی", "نظر", "زمان ثبت (UTC)", "زمان آخرین به‌روزرسانی (UTC)",
    ],
    users.flatMap((user) =>
      (user.stage2Evaluations ?? []).map((item) => {
        const { group } = item;
        return [
          user.publicId, user.username, user.name,
          contactLabels[user.contactType ?? ""] ?? user.contactType ?? "",
          user.contactValue ?? "", user.age ?? "", user.gender ? genderLabel(user.gender) : "",
          user.favoriteGenre ?? "", user.audiobooksListened ?? "", user.voiceCharacter ?? "",
          item.id, group.id, group.title, group.author ?? "", group.genre.name,
          group.premiumSample.id, group.premiumSample.title,
          group.premiumSample.narrator ?? "", group.premiumSample.translator ?? "",
          item.premiumMusic, item.premiumNarrator, item.premiumNarrative,
          group.freeSample.id, group.freeSample.title,
          group.freeSample.narrator ?? "", group.freeSample.translator ?? "",
          item.freeMusic, item.freeNarrator, item.freeNarrative,
          preferredTierLabel(item.preferredTier), item.comment, item.createdAt, item.updatedAt,
        ];
      }),
    ),
    filename,
    "xls",
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
    numberingSystem: "latn",
  }).format(new Date(value));
}

function initial(value?: string | null) {
  return (value?.trim().charAt(0) || "ک").toLocaleUpperCase("fa");
}

export default function AdminClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const [tab, setTab] = useState<"submissions" | "users">(
    requestedTab === "users" ? "users" : "submissions",
  );
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [stage2Evaluations, setStage2Evaluations] = useState<Stage2EvaluationRow[]>([]);
  const [submissionsStage, setSubmissionsStage] = useState<"stage1" | "stage2">("stage1");
  const [stats, setStats] = useState({
    totalEvaluations: 0,
    uniqueParticipants: 0,
    averageRating: 0,
  });
  const [stage2Stats, setStage2Stats] = useState({
    totalEvaluations: 0,
    uniqueParticipants: 0,
    averageRating: 0,
    premiumSelections: 0,
    freeSelections: 0,
    withComments: 0,
  });
  const [samples, setSamples] = useState<SampleRow[]>([]);
  const [sampleFilter, setSampleFilter] = useState("all");
  const [evaluationSearch, setEvaluationSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [stage2TierFilter, setStage2TierFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [pendingDeleteUser, setPendingDeleteUser] =
    useState<ParticipantRow | null>(null);
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [stage2ModalOpen, setStage2ModalOpen] = useState(false);
  const [stage2Options, setStage2Options] = useState<Stage2Option[]>([]);
  const [stage2SelectedIds, setStage2SelectedIds] = useState<string[]>([]);
  const [stage2AssignedCount, setStage2AssignedCount] = useState(0);
  const [stage2Loading, setStage2Loading] = useState(false);
  const [stage2Saving, setStage2Saving] = useState(false);
  const [characterSaving, setCharacterSaving] = useState(false);
  const [userProfileTab, setUserProfileTab] = useState<
    "comments" | "stage2" | "recommendations"
  >("comments");
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recOptions, setRecOptions] = useState<SuggestedBookOption[]>([]);
  const [recSelectedIds, setRecSelectedIds] = useState<string[]>([]);
  const [recLoading, setRecLoading] = useState(false);
  const [recSaving, setRecSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [evaluationsRes, stage2Res, samplesRes, participantsRes] =
          await Promise.all([
            fetch("/api/admin/evaluations"),
            fetch("/api/admin/stage2-evaluations"),
            fetch("/api/admin/samples"),
            fetch("/api/admin/participants"),
          ]);
        if (
          evaluationsRes.status === 401 ||
          stage2Res.status === 401 ||
          samplesRes.status === 401 ||
          participantsRes.status === 401
        ) {
          router.replace("/admin/login");
          return;
        }
        if (
          !evaluationsRes.ok ||
          !stage2Res.ok ||
          !samplesRes.ok ||
          !participantsRes.ok
        )
          throw new Error("خطا در دریافت اطلاعات پنل.");
        const evaluationData = await evaluationsRes.json();
        const stage2Data = await stage2Res.json();
        const sampleData = await samplesRes.json();
        const participantData = await participantsRes.json();
        setEvaluations(evaluationData.evaluations);
        setStats(evaluationData.stats);
        setStage2Evaluations(stage2Data.evaluations || []);
        setStage2Stats(
          stage2Data.stats || {
            totalEvaluations: 0,
            uniqueParticipants: 0,
            averageRating: 0,
            premiumSelections: 0,
            freeSelections: 0,
            withComments: 0,
          },
        );
        setSamples(sampleData.samples);
        setParticipants(participantData.participants);
      } catch (e) {
        const message = e instanceof Error ? e.message : "خطای ناشناخته";
        setError(message);
        toastError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!selectedUserId) {
      setStage2ModalOpen(false);
      setStage2Options([]);
      setStage2SelectedIds([]);
      setStage2AssignedCount(0);
      setRecModalOpen(false);
      setRecOptions([]);
      setRecSelectedIds([]);
      setUserProfileTab("comments");
      return;
    }

    setUserProfileTab("comments");

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(
          `/api/admin/participants/${selectedUserId}/stage2`,
        );
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled) return;
        setStage2AssignedCount((data.assignedGroupIds || data.assignedSampleIds || []).length);
      } catch {
        if (!cancelled) setStage2AssignedCount(0);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, selectedUserId]);

  useEffect(() => {
    if (requestedTab === "samples") {
      router.replace("/admin/samples");
      return;
    }
    if (requestedTab === "narrators") {
      router.replace("/admin/narrators");
      return;
    }
    if (requestedTab === "genres") {
      router.replace("/admin/genres");
      return;
    }
    if (requestedTab === "analytics") {
      router.replace("/admin/analytics");
      return;
    }
    if (requestedTab === "users") {
      setTab("users");
      return;
    }
    setTab("submissions");
    setSelectedUserId("");
  }, [requestedTab, router]);

  const filteredEvaluations = useMemo(() => {
    const query = evaluationSearch.trim().toLocaleLowerCase("fa");
    return evaluations.filter((item) => {
      if (sampleFilter !== "all" && item.sample.id !== sampleFilter)
        return false;
      if (ratingFilter !== "all" && item.rating !== Number(ratingFilter))
        return false;
      if (!query) return true;
      return [
        item.comment,
        item.sample.title,
        item.sample.genre.name,
        item.participant.name,
        item.participant.username,
        item.participant.publicId,
      ].some((value) => value?.toLocaleLowerCase("fa").includes(query));
    });
  }, [evaluations, evaluationSearch, ratingFilter, sampleFilter]);

  const filteredStage2Evaluations = useMemo(() => {
    const query = evaluationSearch.trim().toLocaleLowerCase("fa");
    return stage2Evaluations.filter((item) => {
      if (stage2TierFilter !== "all" && item.preferredTier !== stage2TierFilter)
        return false;
      if (!query) return true;
      return [
        item.comment,
        item.group.title,
        item.group.author,
        item.group.genre.name,
        item.group.freeSample.title,
        item.group.premiumSample.title,
        item.participant?.name,
        item.participant?.username,
        item.participant?.publicId,
      ].some((value) => value?.toLocaleLowerCase("fa").includes(query));
    });
  }, [stage2Evaluations, evaluationSearch, stage2TierFilter]);

  const sampleResponseStats = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...samples.map((sample) => sample._count.evaluations),
    );
    return [...samples]
      .map((sample) => {
        const sampleEvals = evaluations.filter(
          (item) => item.sample.id === sample.id,
        );
        const average = sampleEvals.length
          ? Number(
              (
                sampleEvals.reduce((sum, item) => sum + item.rating, 0) /
                sampleEvals.length
              ).toFixed(1),
            )
          : 0;
        return { sample, count: sample._count.evaluations, average, maxCount };
      })
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.sample.title.localeCompare(b.sample.title, "fa"),
      );
  }, [samples, evaluations]);

  const selectedUser = useMemo(
    () => participants.find((item) => item.publicId === selectedUserId) ?? null,
    [participants, selectedUserId],
  );

  const userEvaluations = useMemo(
    () =>
      selectedUser
        ? evaluations.filter(
            (item) => item.participant.publicId === selectedUser.publicId,
          )
        : [],
    [evaluations, selectedUser],
  );

  const filteredParticipants = useMemo(() => {
    const query = userSearch.trim().toLocaleLowerCase("fa");
    if (!query) return participants;
    return participants.filter((user) =>
      [
        user.name,
        user.username,
        user.publicId,
        user.contactValue,
        user.favoriteGenre,
      ].some((value) => value?.toLocaleLowerCase("fa").includes(query)),
    );
  }, [participants, userSearch]);

  function computeStats(items: EvaluationRow[]) {
    const uniqueParticipants = new Set(
      items.map((item) => item.participant.publicId),
    ).size;
    const averageRating = items.length
      ? Number(
          (
            items.reduce((sum, item) => sum + item.rating, 0) / items.length
          ).toFixed(2),
        )
      : 0;
    return {
      totalEvaluations: items.length,
      uniqueParticipants,
      averageRating,
    };
  }

  const stage2Pool = stage2Options;

  function toggleStage2Sample(groupId: string) {
    setStage2SelectedIds((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId],
    );
  }

  async function openStage2Modal() {
    if (!selectedUser) return;
    setStage2ModalOpen(true);
    setStage2Loading(true);
    try {
      const response = await fetch(
        `/api/admin/participants/${selectedUser.publicId}/stage2`,
      );
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error("خطا در دریافت گروه‌های مرحله دوم.");
      const data = await response.json();
        setStage2Options(data.options || []);
        setStage2SelectedIds(data.assignedGroupIds || data.assignedSampleIds || []);
        setStage2AssignedCount((data.assignedGroupIds || data.assignedSampleIds || []).length);
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : "خطا در دریافت گروه‌های مرحله دوم.",
      );
      setStage2ModalOpen(false);
    } finally {
      setStage2Loading(false);
    }
  }

  function closeStage2Modal() {
    if (stage2Saving) return;
    setStage2ModalOpen(false);
  }

  async function saveVoiceCharacter(nextCharacter: string) {
    if (!selectedUser) return;
    setCharacterSaving(true);
    try {
      const response = await fetch(`/api/admin/participants/${selectedUser.publicId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voiceCharacter: nextCharacter || null }),
      });
      const data = await response.json().catch(() => ({ error: "" }));
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(data.error || "ذخیره شخصیت صوتی انجام نشد.");
      setParticipants((current) =>
        current.map((item) =>
          item.publicId === selectedUser.publicId
            ? { ...item, voiceCharacter: data.participant?.voiceCharacter ?? null }
            : item,
        ),
      );
      toastSuccess(
        nextCharacter
          ? `شخصیت صوتی «${nextCharacter}» تخصیص داده شد.`
          : "شخصیت صوتی برداشته شد.",
      );
    } catch (e) {
      toastError(e instanceof Error ? e.message : "ذخیره شخصیت صوتی انجام نشد.");
    } finally {
      setCharacterSaving(false);
    }
  }

  async function saveStage2Assignments() {
    if (!selectedUser) return;
    setStage2Saving(true);
    try {
      const response = await fetch(
        `/api/admin/participants/${selectedUser.publicId}/stage2`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ groupIds: stage2SelectedIds }),
        },
      );
      const data = await response.json().catch(() => ({ error: "" }));
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok)
        throw new Error(data.error || "ذخیره تخصیص مرحله دوم انجام نشد.");
      const savedIds = data.assignedGroupIds || stage2SelectedIds;
      setStage2SelectedIds(savedIds);
      setStage2AssignedCount(savedIds.length);
      setStage2ModalOpen(false);
      toastSuccess(data.message || "تخصیص مرحله دوم ذخیره شد.");
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : "ذخیره تخصیص مرحله دوم انجام نشد.",
      );
    } finally {
      setStage2Saving(false);
    }
  }

  function toggleRecommendedBook(bookId: string) {
    setRecSelectedIds((current) =>
      current.includes(bookId)
        ? current.filter((id) => id !== bookId)
        : [...current, bookId],
    );
  }

  async function openRecommendationsModal() {
    if (!selectedUser) return;
    setRecModalOpen(true);
    setRecLoading(true);
    try {
      const response = await fetch(
        `/api/admin/participants/${selectedUser.publicId}/recommendations`,
      );
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error("خطا در دریافت کتاب‌های پیشنهادی.");
      const data = await response.json();
      setRecOptions(data.options || []);
      setRecSelectedIds(data.assignedBookIds || []);
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : "خطا در دریافت کتاب‌های پیشنهادی.",
      );
      setRecModalOpen(false);
    } finally {
      setRecLoading(false);
    }
  }

  function closeRecommendationsModal() {
    if (recSaving) return;
    setRecModalOpen(false);
  }

  async function saveRecommendedBooks() {
    if (!selectedUser) return;
    setRecSaving(true);
    try {
      const response = await fetch(
        `/api/admin/participants/${selectedUser.publicId}/recommendations`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookIds: recSelectedIds }),
        },
      );
      const data = await response.json().catch(() => ({ error: "" }));
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok)
        throw new Error(data.error || "ذخیره کتاب‌های پیشنهادی انجام نشد.");

      const assigned: ParticipantBookRecommendation[] = (data.assigned || []).map(
        (book: ParticipantBookRecommendation) => ({
          id: book.id,
          name: book.name,
          url: book.url,
          translator: book.translator,
          description: book.description ?? null,
          order: book.order,
        }),
      );

      setParticipants((current) =>
        current.map((item) =>
          item.publicId === selectedUser.publicId
            ? { ...item, bookRecommendations: assigned }
            : item,
        ),
      );
      setRecSelectedIds(data.assignedBookIds || recSelectedIds);
      setRecModalOpen(false);
      toastSuccess(data.message || "کتاب‌های پیشنهادی ذخیره شد.");
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : "ذخیره کتاب‌های پیشنهادی انجام نشد.",
      );
    } finally {
      setRecSaving(false);
    }
  }

  async function confirmDeleteUser() {
    if (!pendingDeleteUser) return;
    const user = pendingDeleteUser;

    setDeletingId(user.id);
    try {
      const res = await fetch(`/api/admin/participants/${user.publicId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({ error: "" }));
      if (!res.ok)
        throw new Error(
          typeof data.error === "string" && data.error
            ? data.error
            : "حذف کاربر انجام نشد.",
        );
      const removedCounts = new Map<string, number>();
      for (const item of evaluations) {
        if (item.participant.publicId !== user.publicId) continue;
        removedCounts.set(
          item.sample.id,
          (removedCounts.get(item.sample.id) ?? 0) + 1,
        );
      }
      const remainingEvaluations = evaluations.filter(
        (item) => item.participant.publicId !== user.publicId,
      );
      setParticipants((prev) => prev.filter((item) => item.id !== user.id));
      setEvaluations(remainingEvaluations);
      setStats(computeStats(remainingEvaluations));
      setSamples((prev) =>
        prev.map((sample) =>
          removedCounts.has(sample.id)
            ? {
                ...sample,
                _count: {
                  evaluations: Math.max(
                    0,
                    sample._count.evaluations -
                      (removedCounts.get(sample.id) ?? 0),
                  ),
                },
              }
            : sample,
        ),
      );
      if (selectedUserId === user.publicId) setSelectedUserId("");
      setPendingDeleteUser(null);
      toastSuccess("کاربر و نظرات او حذف شد.");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setDeletingId("");
    }
  }

  if (loading) {
    return (
      <AdminShell
        active={tab}
        title={tab === "submissions" ? "مرور ارزیابی‌ها" : "کاربران"}
      >
        <div className="grid min-h-80 place-items-center rounded-3xl border border-[#E8EAF0] bg-white">
          <div className="text-center text-[#667085]">
            <Loader2
              className="mx-auto animate-spin text-[#3949AB]"
              size={30}
            />
            <p className="mt-3 text-sm font-bold">
              در حال آماده‌سازی داشبورد...
            </p>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (error) {
    return (
      <AdminShell
        active={tab}
        title={tab === "submissions" ? "مرور ارزیابی‌ها" : "کاربران"}
      >
        <div className="rounded-3xl bg-white p-8 text-center soft-shadow">
          <p className="text-[#1F2937]">{error}</p>
          <button
            onClick={() => location.reload()}
            className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white"
          >
            تلاش دوباره
          </button>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      active={tab}
      title={tab === "submissions" ? "مرور ارزیابی‌ها" : "کاربران"}
    >
      {tab === "submissions" ? (
        <section className="space-y-6">
          <div className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(118,132,255,.38),transparent_28%),radial-gradient(circle_at_85%_100%,rgba(93,76,210,.3),transparent_35%)]" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-indigo-200/55">
                  <Sparkles size={14} />
                  RESEARCH OVERVIEW
                </div>
                <h2 className="mt-4 text-2xl font-black sm:text-3xl">
                  مرکز تحلیل ارزیابی‌ها
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100/55">
                  بازخورد شنوندگان، عملکرد نمونه‌ها و ارزیابی‌های مرحله دوم را
                  یکجا مرور و تحلیل کنید.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {submissionsStage === "stage1" && (
                  <>
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, "csv")}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/15 disabled:opacity-40"
                    >
                      <Download size={15} />
                      خروجی CSV
                    </button>
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, "xls")}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-black text-[#273273] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40"
                    >
                      <FileSpreadsheet size={15} />
                      خروجی Excel
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={!participants.some((user) => user.stage2Evaluations?.length)}
                  onClick={() => exportStage2Results(participants, "stage2-evaluations")}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-black text-[#273273] shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FileSpreadsheet size={15} />
                  خروجی Excel مرحله ۲ (همه کاربران)
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E9EF] bg-white p-2 shadow-[0_8px_28px_rgba(31,41,55,.04)]">
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  id: "stage1" as const,
                  label: "مرحله ۱",
                  hint: "نظرات نمونه‌ها",
                  count: evaluations.length,
                  icon: MessageSquareText,
                },
                {
                  id: "stage2" as const,
                  label: "مرحله ۲",
                  hint: "مقایسه نسخه‌ها",
                  count: stage2Evaluations.length,
                  icon: GitCompareArrows,
                },
              ].map((item) => {
                const selected = submissionsStage === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSubmissionsStage(item.id);
                      setEvaluationSearch("");
                      setSampleFilter("all");
                      setRatingFilter("all");
                      setStage2TierFilter("all");
                    }}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-right transition ${
                      selected
                        ? "bg-[#3949AB] text-white shadow-lg shadow-indigo-500/20"
                        : "bg-[#F8F9FC] text-[#475467] hover:bg-[#EEF0FF]"
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        selected ? "bg-white/15 text-white" : "bg-white text-[#3949AB]"
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold">{item.label}</span>
                      <span
                        className={`mt-0.5 block text-[10px] font-bold ${
                          selected ? "text-indigo-100/70" : "text-[#98A2B3]"
                        }`}
                      >
                        {item.hint}
                      </span>
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-black ${
                        selected ? "bg-white/15 text-white" : "bg-white text-[#3949AB]"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* KPI */}
          <div className="grid gap-3 sm:grid-cols-3">
            {(submissionsStage === "stage1"
              ? [
                  {
                    label: "کل ارزیابی‌ها",
                    value: stats.totalEvaluations,
                    hint: "پاسخ ثبت‌شده",
                    icon: CheckCircle2,
                    color: "bg-indigo-50 text-indigo-600",
                    accent: "bg-indigo-500",
                  },
                  {
                    label: "شرکت‌کنندگان",
                    value: stats.uniqueParticipants,
                    hint: "کاربر منحصربه‌فرد",
                    icon: Users,
                    color: "bg-emerald-50 text-emerald-600",
                    accent: "bg-emerald-500",
                  },
                  {
                    label: "میانگین امتیاز",
                    value: stats.averageRating || "—",
                    hint: "از ۵ امتیاز",
                    icon: Star,
                    color: "bg-amber-50 text-amber-600",
                    accent: "bg-amber-500",
                  },
                ]
              : [
                  {
                    label: "ارزیابی مرحله ۲",
                    value: stage2Stats.totalEvaluations,
                    hint: `${stage2Stats.withComments} نظر متنی`,
                    icon: GitCompareArrows,
                    color: "bg-violet-50 text-violet-600",
                    accent: "bg-violet-500",
                  },
                  {
                    label: "شرکت‌کنندگان",
                    value: stage2Stats.uniqueParticipants,
                    hint: "کاربر منحصربه‌فرد",
                    icon: Users,
                    color: "bg-emerald-50 text-emerald-600",
                    accent: "bg-emerald-500",
                  },
                  {
                    label: "ترجیح شخصی‌سازی‌شده",
                    value: stage2Stats.totalEvaluations
                      ? `${Math.round((stage2Stats.premiumSelections / stage2Stats.totalEvaluations) * 100)}%`
                      : "—",
                    hint: `${stage2Stats.premiumSelections} از ${stage2Stats.totalEvaluations} انتخاب`,
                    icon: Star,
                    color: "bg-amber-50 text-amber-600",
                    accent: "bg-amber-500",
                  },
                ]
            ).map(({ label, value, hint, icon: Icon, color, accent }) => (
              <article
                key={label}
                className="group relative overflow-hidden rounded-2xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(31,41,55,.08)]"
              >
                <span className={`absolute inset-x-0 top-0 h-0.5 ${accent}`} />
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-[#98A2B3]">
                      {label}
                    </p>
                    <p className="mt-2 text-3xl font-black tracking-tight text-[#111827]">
                      {value}
                    </p>
                    <p className="mt-1 text-[10px] text-[#98A2B3]">{hint}</p>
                  </div>
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-2xl transition group-hover:scale-105 ${color}`}
                  >
                    <Icon size={19} />
                  </span>
                </div>
              </article>
            ))}
          </div>

          {submissionsStage === "stage1" ? (
            <>
              {/* Samples overview */}
              <div className="rounded-2xl border border-[#E7E9EF] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F4] px-5 py-5 md:px-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF0FF] text-[#3949AB]">
                      <Headphones size={18} />
                    </span>
                    <div>
                      <h2 className="font-extrabold text-[#111827]">
                        عملکرد نمونه‌های صوتی
                      </h2>
                      <p className="mt-1 text-xs text-[#98A2B3]">
                        تعداد ارزیابی‌های ثبت‌شده برای هر نمونه
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg bg-[#F5F6F8] px-3 py-1.5 text-xs font-bold text-[#667085]">
                    {samples.length} نمونه
                  </span>
                </div>

                <div className="p-5 md:p-6">
                  {sampleResponseStats.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-12 text-center">
                      <p className="text-sm font-bold text-[#667085]">
                        هنوز نمونه صوتی‌ای ثبت نشده است.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {sampleResponseStats.map(
                        ({ sample, count, average, maxCount }, index) => (
                          <button
                            key={sample.id}
                            type="button"
                            onClick={() => setSampleFilter(sample.id)}
                            className={`group relative overflow-hidden rounded-3xl border p-5 text-right transition duration-300 ${
                              sampleFilter === sample.id
                                ? "border-[#3949AB]/35 bg-[#F5F6FF] shadow-[0_14px_35px_rgba(57,73,171,.12)]"
                                : "border-[#E8EAF0] bg-white shadow-[0_6px_22px_rgba(31,41,55,.035)] hover:-translate-y-0.5 hover:border-[#C9CCDC] hover:shadow-[0_16px_38px_rgba(31,41,55,.08)]"
                            }`}
                          >
                            <span
                              className={`absolute inset-y-0 right-0 w-1 ${
                                sampleFilter === sample.id
                                  ? "bg-[#3949AB]"
                                  : "bg-transparent"
                              }`}
                            />
                            <div className="flex items-start gap-4">
                              <span
                                className={`relative grid h-13 w-13 shrink-0 place-items-center rounded-2xl transition ${
                                  sampleFilter === sample.id
                                    ? "bg-[#3949AB] text-white shadow-lg shadow-indigo-500/20"
                                    : "bg-[#EEF0FF] text-[#3949AB] group-hover:bg-[#E4E7FF]"
                                }`}
                              >
                                <Headphones size={20} />
                                <span
                                  className={`absolute -top-1.5 -left-1.5 grid h-5 w-5 place-items-center rounded-full text-[9px] font-black ${
                                    sampleFilter === sample.id
                                      ? "bg-white text-[#3949AB]"
                                      : "bg-[#3949AB] text-white"
                                  }`}
                                >
                                  {index + 1}
                                </span>
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-black text-[#1F2937]">
                                      {sample.title}
                                    </p>
                                    <span className="mt-1.5 inline-flex rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-[10px] font-bold text-[#667085]">
                                      {sample.genre.name}
                                    </span>
                                  </div>
                                  <div className="shrink-0 text-left">
                                    <p className="text-2xl font-black tracking-tight text-[#3949AB]">
                                      {count}
                                    </p>
                                    <p className="mt-0.5 text-[9px] font-bold text-[#98A2B3]">
                                      ارزیابی
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-4 flex items-center gap-3">
                                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF0F4]">
                                    <div
                                      className="h-full rounded-full bg-linear-to-l from-[#3949AB] to-[#7A86E3] transition-all duration-500"
                                      style={{
                                        width: `${Math.round((count / maxCount) * 100)}%`,
                                      }}
                                    />
                                  </div>
                                  <span
                                    className={`inline-flex min-w-12 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black ${
                                      average
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-[#F5F6F8] text-[#98A2B3]"
                                    }`}
                                  >
                                    <Star
                                      size={11}
                                      fill={average ? "currentColor" : "none"}
                                    />
                                    {average || "—"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Filter */}
              <div className="rounded-3xl border border-[#E7E9EF] bg-white p-4 shadow-[0_8px_28px_rgba(31,41,55,.04)] md:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <label className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]"
                      size={17}
                    />
                    <input
                      value={evaluationSearch}
                      onChange={(event) => setEvaluationSearch(event.target.value)}
                      placeholder="جست‌وجو در نظر، کاربر یا عنوان نمونه..."
                      className="w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] py-3 pr-11 pl-4 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                    />
                  </label>

                  <SelectInput
                    id="sample-filter"
                    value={sampleFilter}
                    onChange={(event) => setSampleFilter(event.target.value)}
                    containerClassName="lg:w-64"
                  >
                    <option value="all">همه نمونه‌ها</option>
                    {samples.map((sample) => (
                      <option key={sample.id} value={sample.id}>
                        {sample.title}
                      </option>
                    ))}
                  </SelectInput>

                  <SelectInput
                    value={ratingFilter}
                    onChange={(event) => setRatingFilter(event.target.value)}
                    containerClassName="lg:w-44"
                  >
                    <option value="all">همه امتیازها</option>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} ستاره
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#98A2B3]">
                  <span>{filteredEvaluations.length} نتیجه نمایش داده می‌شود</span>
                  {(evaluationSearch ||
                    sampleFilter !== "all" ||
                    ratingFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvaluationSearch("");
                        setSampleFilter("all");
                        setRatingFilter("all");
                      }}
                      className="font-bold text-[#3949AB]"
                    >
                      پاک‌کردن فیلترها
                    </button>
                  )}
                </div>
              </div>

              {/* Evaluations */}
              {filteredEvaluations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                  <MessageSquareText
                    className="mx-auto mb-3 text-[#B8BEC9]"
                    size={28}
                  />
                  <p className="text-sm font-bold text-[#667085]">
                    هنوز نظری ثبت نشده است.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredEvaluations.map((item) => (
                    <article
                      key={item.id}
                      className="group overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_8px_28px_rgba(31,41,55,.035)] transition hover:-translate-y-0.5 hover:border-[#C9CCDC] hover:shadow-[0_16px_40px_rgba(31,41,55,.07)]"
                    >
                      <div className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:justify-between md:p-6">
                        <div className="min-w-0">
                          <div className="flex items-center gap-3">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-[#EEF0FF] to-[#E1E5FF] text-sm font-black text-[#3949AB]">
                              {initial(
                                item.participant.username || item.participant.name,
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-[#111827]">
                                {item.participant.name ||
                                  item.participant.username ||
                                  "کاربر"}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[#98A2B3]">
                                @
                                {item.participant.username ||
                                  item.participant.publicId}{" "}
                                · {formatDate(item.createdAt)}
                              </p>
                            </div>
                          </div>

                          <h2 className="mt-5 text-lg font-extrabold text-[#111827]">
                            {item.sample.title}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">
                              {item.sample.genre.name}
                            </span>
                            {item.voiceUrl && (
                              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                                نظر صوتی
                              </span>
                            )}
                            {item.participant.contactValue && (
                              <span className="text-[11px] text-[#98A2B3]">
                                {contactLabels[
                                  item.participant.contactType || ""
                                ] || "سایر"}{" "}
                                · {item.participant.contactValue}
                              </span>
                            )}
                          </div>
                        </div>

                        <div
                          className="shrink-0 rounded-xl bg-[#FFFBEB] px-4 py-3 text-right"
                          dir="ltr"
                        >
                          <div className="text-lg tracking-widest text-[#F5B942]">
                            {"★".repeat(item.rating)}
                            <span className="text-[#E5E7EB]">
                              {"★".repeat(5 - item.rating)}
                            </span>
                          </div>

                          <p className="mt-1 text-right text-[11px] font-semibold text-[#8A6A14]">
                            {ratingLabels[item.rating]}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-[#F0F1F5] bg-[#FBFCFE] px-5 py-5 md:px-6">
                        {item.voiceUrl && (
                          <audio
                            controls
                            src={item.voiceUrl}
                            className="mb-3 h-10 w-full"
                          />
                        )}
                        {item.comment.trim() ? (
                          <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                            {item.comment}
                          </p>
                        ) : item.voiceUrl ? (
                          <p className="text-xs text-[#98A2B3]">نظر صوتی</p>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="rounded-3xl border border-[#E7E9EF] bg-white p-4 shadow-[0_8px_28px_rgba(31,41,55,.04)] md:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <label className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]"
                      size={17}
                    />
                    <input
                      value={evaluationSearch}
                      onChange={(event) => setEvaluationSearch(event.target.value)}
                      placeholder="جست‌وجو در گروه، کاربر یا نظر..."
                      className="w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] py-3 pr-11 pl-4 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                    />
                  </label>

                  <SelectInput
                    value={stage2TierFilter}
                    onChange={(event) => setStage2TierFilter(event.target.value)}
                    containerClassName="lg:w-56"
                  >
                    <option value="all">همه ترجیح‌ها</option>
                    <option value="premium">ترجیح نسخه اول</option>
                    <option value="free">ترجیح نسخه دوم</option>
                  </SelectInput>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#98A2B3]">
                  <span>
                    {filteredStage2Evaluations.length} نتیجه نمایش داده می‌شود
                  </span>
                  {(evaluationSearch || stage2TierFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvaluationSearch("");
                        setStage2TierFilter("all");
                      }}
                      className="font-bold text-[#3949AB]"
                    >
                      پاک‌کردن فیلترها
                    </button>
                  )}
                </div>
              </div>

              {filteredStage2Evaluations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                  <GitCompareArrows
                    className="mx-auto mb-3 text-[#B8BEC9]"
                    size={28}
                  />
                  <p className="text-sm font-bold text-[#667085]">
                    هنوز ارزیابی مرحله دومی ثبت نشده است.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredStage2Evaluations.map((item) => {
                    const versions = [
                      {
                        tier: "premium" as const,
                        label: "نسخه اول",
                        title: item.group.premiumSample.title,
                      },
                      {
                        tier: "free" as const,
                        label: "نسخه دوم",
                        title: item.group.freeSample.title,
                      },
                    ];
                    const participant = item.participant;
                    return (
                      <article
                        key={item.id}
                        className="overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_8px_28px_rgba(31,41,55,.035)]"
                      >
                        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:justify-between md:p-6">
                          <div className="min-w-0">
                            <div className="flex items-center gap-3">
                              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-[#F3E8FF] to-[#EDE4FF] text-sm font-black text-[#7E57C2]">
                                {initial(
                                  participant?.username || participant?.name,
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold text-[#111827]">
                                  {participant?.name ||
                                    participant?.username ||
                                    "کاربر"}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-[#98A2B3]">
                                  @{participant?.username || participant?.publicId}{" "}
                                  · {formatDate(item.createdAt)}
                                </p>
                              </div>
                            </div>

                            <h2 className="mt-5 text-lg font-extrabold text-[#111827]">
                              {item.group.title}
                            </h2>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">
                                {item.group.genre.name}
                              </span>
                              <span className="rounded-full bg-[#FFFBEB] px-3 py-1 text-[10px] font-bold text-[#8A6A14]">
                                ترجیح: {preferredTierLabel(item.preferredTier)}
                              </span>
                              {item.group.author && (
                                <span className="text-[11px] text-[#98A2B3]">
                                  نویسنده: {item.group.author}
                                </span>
                              )}
                              {participant?.contactValue && (
                                <span className="text-[11px] text-[#98A2B3]">
                                  {contactLabels[participant.contactType || ""] ||
                                    "سایر"}{" "}
                                  · {participant.contactValue}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-[#F0F1F5] bg-[#FBFCFE] px-5 py-5 md:px-6">
                          <div className="grid gap-3 sm:grid-cols-2">
                            {versions.map((version) => {
                              const scores = stage2Scores(item, version.tier);
                              const preferred =
                                item.preferredTier === version.tier;
                              return (
                                <div
                                  key={version.tier}
                                  className={`rounded-2xl border p-4 ${
                                    preferred
                                      ? "border-[#3949AB]/30 bg-[#F7F8FF]"
                                      : "border-[#EEF0F4] bg-white"
                                  }`}
                                >
                                  <p className="text-[11px] font-bold text-[#3949AB]">
                                    {version.label}
                                    {preferred ? " · انتخاب‌شده" : ""}
                                  </p>
                                  <p className="mt-1 truncate text-sm font-extrabold text-[#111827]">
                                    {version.title}
                                  </p>
                                  <div className="mt-3 space-y-2">
                                    {stage2ScoreFields.map((field) => (
                                      <div
                                        key={field.key}
                                        className="flex items-center justify-between gap-3"
                                      >
                                        <span className="text-xs text-[#667085]">
                                          {field.label}
                                        </span>
                                        <span className="flex items-center gap-2">
                                          <ScoreStars value={scores[field.key]} />
                                          <span className="w-3 text-[11px] font-bold text-[#8A6A14]">
                                            {scores[field.key]}
                                          </span>
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {item.comment.trim() ? (
                            <div className="mt-5 border-t border-[#F0F1F5] pt-5">
                              <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                                {item.comment}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      ) : tab === "users" ? (
        <section className="space-y-6">
          {selectedUser ? (
            <>
              <div className="overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_12px_36px_rgba(31,41,55,.05)]">
                <div className="h-24 bg-linear-to-l from-[#222A68] via-[#3949AB] to-[#6574D8]" />
                <div className="-mt-9 flex flex-col gap-5 px-6 pb-6 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <span className="grid h-18 w-18 place-items-center rounded-3xl border-4 border-white bg-[#EEF0FF] text-2xl font-black text-[#3949AB] shadow-lg">
                      {initial(selectedUser.username || selectedUser.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedUserId("")}
                      className="mt-4 text-xs font-bold text-[#3949AB] transition hover:text-[#303F9F]"
                    >
                      ← بازگشت به فهرست کاربران
                    </button>
                    <h2 className="mt-3 text-2xl font-extrabold text-[#111827]">
                      {selectedUser.username || selectedUser.name || "کاربر"}
                    </h2>
                    <p className="mt-1 text-xs text-[#98A2B3]">
                      شناسه {selectedUser.publicId}
                    </p>
                    {selectedUser.contactValue && (
                      <p className="mt-2 text-sm text-[#475467]">
                        راه ارتباطی:{" "}
                        {contactLabels[selectedUser.contactType || ""] ||
                          "سایر"}{" "}
                        · {selectedUser.contactValue}
                      </p>
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      {[
                        ["سن", selectedUser.age ?? "—"],
                        ["جنسیت", genderLabel(selectedUser.gender)],
                        ["ژانر محبوب", selectedUser.favoriteGenre || "—"],
                        ["کتاب شنیده", selectedUser.audiobooksListened ?? "—"],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-2xl bg-[#F7F8FC] p-3"
                        >
                          <p className="min-w-24 text-[10px] text-[#98A2B3]">
                            {label}
                          </p>
                          <p className="mt-1 font-bold text-[#344054] min-w-32">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 max-w-sm">
                      <SelectInput
                        label="شخصیت صوتی"
                        value={selectedUser.voiceCharacter || ""}
                        disabled={characterSaving}
                        onChange={(event) => void saveVoiceCharacter(event.target.value)}
                      >
                        <option value="">بدون شخصیت</option>
                        {VOICE_CHARACTERS.map((character) => (
                          <option key={character.name} value={character.name}>
                            {character.name} · {character.desc}
                          </option>
                        ))}
                      </SelectInput>
                      {characterSaving && (
                        <p className="mt-2 flex items-center gap-2 text-[11px] font-bold text-[#667085]">
                          <Loader2 size={12} className="animate-spin" />
                          در حال ذخیره شخصیت...
                        </p>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-[#98A2B3]">
                      {userEvaluations.length} ارزیابی مرحله ۱
                      {" · "}
                      {selectedUser.stage2Evaluations?.length ?? 0} ارزیابی مرحله ۲
                    </p>
                  </div>

                  {/* <div className="mt-12 flex flex-wrap gap-2"> */}
                    <button
                      type="button"
                      disabled={deletingId === selectedUser.id}
                      onClick={() => setPendingDeleteUser(selectedUser)}
                      className="min-w-fit rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {deletingId === selectedUser.id
                        ? "در حال حذف..."
                        : "حذف کاربر و نظرات"}
                    </button>
                  {/* </div> */}
                </div>
              </div>
              <div className="*:max-lg:w-full flex flex-row w-full items-center gap-4 flex-wrap">
                <button
                  type="button"
                  onClick={() => void openStage2Modal()}
                  className="justify-center min-w-fit inline-flex items-center gap-2 rounded-xl border border-[#C9CCDC] bg-[#EEF0FF] px-4 py-2.5 text-xs font-bold text-[#3949AB] transition hover:bg-[#E4E7FF]"
                >
                  <Headphones size={14} />
                  تخصیص گروه مرحله ۲
                  {stage2AssignedCount > 0 && (
                    <span className="rounded-full bg-[#3949AB] px-2 py-0.5 text-[10px] text-white">
                      {stage2AssignedCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void openRecommendationsModal()}
                  className="justify-center min-w-fit inline-flex items-center gap-2 rounded-xl border border-[#C9CCDC] bg-[#EEF0FF] px-4 py-2.5 text-xs font-bold text-[#3949AB] transition hover:bg-[#E4E7FF]"
                >
                  <BookOpen size={14} />
                  تخصیص کتاب پیشنهادی
                  {(selectedUser.bookRecommendations?.length ?? 0) > 0 && (
                    <span className="rounded-full bg-[#3949AB] px-2 py-0.5 text-[10px] text-white">
                      {selectedUser.bookRecommendations?.length ?? 0}
                    </span>
                  )}
                </button>
                <button
                      type="button"
                      disabled={userEvaluations.length === 0}
                      onClick={() =>
                        exportUserResults(
                          userEvaluations,
                          selectedUser.username,
                          "csv",
                        )
                      }
                      className="min-w-fit rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] transition hover:border-[#3949AB]/30 hover:bg-[#F8F9FF] hover:text-[#3949AB] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی CSV
                    </button>
                    <button
                      type="button"
                      disabled={userEvaluations.length === 0}
                      onClick={() =>
                        exportUserResults(
                          userEvaluations,
                          selectedUser.username,
                          "xls",
                        )
                      }
                      className="min-w-fit rounded-xl bg-[#3949AB] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی Excel
                    </button>
                    <button
                      type="button"
                      disabled={!selectedUser.stage2Evaluations?.length}
                      onClick={() => exportStage2Results([selectedUser], `stage2-${selectedUser.publicId}`)}
                      className="inline-flex min-w-fit items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FileSpreadsheet size={14} />
                      خروجی Excel مرحله ۲
                    </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5 rounded-2xl border border-[#E7E9EF] bg-white p-1.5 sm:grid-cols-3 sm:gap-2">
                {(
                  [
                    {
                      id: "comments" as const,
                      label: "نظرات کاربر",
                      icon: MessageSquareText,
                      count: userEvaluations.length,
                    },
                    {
                      id: "stage2" as const,
                      label: "مرحله ۲",
                      icon: Headphones,
                      count: selectedUser.stage2Evaluations?.length ?? 0,
                    },
                    {
                      id: "recommendations" as const,
                      label: "کتاب‌های پیشنهادی",
                      icon: BookOpen,
                      count: selectedUser.bookRecommendations?.length ?? 0,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = userProfileTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUserProfileTab(item.id)}
                      className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[11px] font-bold transition sm:gap-2 sm:px-4 sm:text-xs ${
                        active
                          ? "bg-[#3949AB] text-white shadow-sm"
                          : "text-[#667085] hover:bg-[#F7F8FC]"
                      }`}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#EEF0F4] text-[#667085]"
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {userProfileTab === "comments" ? (
                userEvaluations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      این کاربر هنوز ارزیابی ثبت نکرده است.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {userEvaluations.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-[#E7E9EF] bg-white p-5 md:p-6"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="min-w-0">
                            <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
                              {item.sample.genre.name}
                            </span>
                            <h3 className="mt-3 text-base font-extrabold text-[#111827]">
                              {item.sample.title}
                            </h3>
                          </div>
                          <div
                            className="shrink-0 rounded-xl bg-[#FFFBEB] px-4 py-3"
                            dir="ltr"
                          >
                            <div className="text-lg tracking-widest text-[#F5B942]">
                              {"★".repeat(item.rating)}
                              <span className="text-[#E5E7EB]">
                                {"★".repeat(5 - item.rating)}
                              </span>
                            </div>
                            <p className="mt-1 text-right text-[11px] font-semibold text-[#8A6A14]">
                              {ratingLabels[item.rating]} · {item.rating}
                            </p>
                          </div>
                        </div>
                        <div className="mt-5 border-t border-[#F0F1F5] pt-5">
                          {item.voiceUrl && (
                            <audio
                              controls
                              src={item.voiceUrl}
                              className="mb-3 h-10 w-full"
                            />
                          )}
                          {item.comment.trim() ? (
                            <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                              {item.comment}
                            </p>
                          ) : item.voiceUrl ? (
                            <p className="text-xs text-[#98A2B3]">نظر صوتی</p>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                )
              ) : userProfileTab === "stage2" ? (
                (selectedUser.stage2Evaluations?.length ?? 0) === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      این کاربر هنوز ارزیابی مرحله دوم ثبت نکرده است.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(selectedUser.stage2Evaluations || []).map((item) => {
                      const versions = [
                        {
                          tier: "premium" as const,
                          label: "نسخه اول",
                          title: item.group.premiumSample.title,
                        },
                        {
                          tier: "free" as const,
                          label: "نسخه دوم",
                          title: item.group.freeSample.title,
                        },
                      ];
                      return (
                        <article
                          key={item.id}
                          className="rounded-2xl border border-[#E7E9EF] bg-white p-5 md:p-6"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
                                  {item.group.genre.name}
                                </span>
                                <span className="rounded-lg bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-bold text-[#8A6A14]">
                                  ترجیح: {preferredTierLabel(item.preferredTier)}
                                </span>
                              </div>
                              <h3 className="mt-3 text-base font-extrabold text-[#111827]">
                                {item.group.title}
                              </h3>
                              {item.group.author && (
                                <p className="mt-1 text-xs text-[#667085]">
                                  نویسنده: {item.group.author}
                                </p>
                              )}
                            </div>
                            <p className="shrink-0 text-[11px] text-[#98A2B3]">
                              {formatDate(item.createdAt)}
                            </p>
                          </div>

                          <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {versions.map((version) => {
                              const scores = stage2Scores(item, version.tier);
                              const preferred = item.preferredTier === version.tier;
                              return (
                                <div
                                  key={version.tier}
                                  className={`rounded-2xl border p-4 ${
                                    preferred
                                      ? "border-[#3949AB]/30 bg-[#F7F8FF]"
                                      : "border-[#EEF0F4] bg-[#FBFCFE]"
                                  }`}
                                >
                                  <p className="text-[11px] font-bold text-[#3949AB]">
                                    {version.label}
                                    {preferred ? " · انتخاب‌شده" : ""}
                                  </p>
                                  <p className="mt-1 truncate text-sm font-extrabold text-[#111827]">
                                    {version.title}
                                  </p>
                                  <div className="mt-3 space-y-2">
                                    {stage2ScoreFields.map((field) => (
                                      <div
                                        key={field.key}
                                        className="flex items-center justify-between gap-3"
                                      >
                                        <span className="text-xs text-[#667085]">
                                          {field.label}
                                        </span>
                                        <span className="flex items-center gap-2">
                                          <ScoreStars value={scores[field.key]} />
                                          <span className="w-3 text-[11px] font-bold text-[#8A6A14]">
                                            {scores[field.key]}
                                          </span>
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {item.comment.trim() && (
                            <div className="mt-5 border-t border-[#F0F1F5] pt-5">
                              <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                                {item.comment}
                              </p>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-bold text-[#667085]">
                      {(selectedUser.bookRecommendations?.length ?? 0) > 0
                        ? `${selectedUser.bookRecommendations?.length} کتاب تخصیص‌داده‌شده`
                        : "هنوز کتابی تخصیص داده نشده است."}
                    </p>
                    <button
                      type="button"
                      onClick={() => void openRecommendationsModal()}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#C9CCDC] bg-[#EEF0FF] px-4 py-2 text-xs font-bold text-[#3949AB] transition hover:bg-[#E4E7FF]"
                    >
                      <BookOpen size={14} />
                      {(selectedUser.bookRecommendations?.length ?? 0) > 0
                        ? "ویرایش تخصیص"
                        : "تخصیص کتاب پیشنهادی"}
                    </button>
                  </div>
                  {(selectedUser.bookRecommendations?.length ?? 0) === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                      <p className="text-sm font-bold text-[#667085]">
                        از کاتالوگ کتاب‌های پیشنهادی برای این کاربر انتخاب کنید.
                      </p>
                    </div>
                  ) : (
                    (selectedUser.bookRecommendations || []).map((book, index) => (
                      <article
                        key={book.id}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E9EF] bg-white px-5 py-4"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold tracking-[.16em] text-[#98A2B3]">
                            {String(index + 1).padStart(2, "0")}
                          </p>
                        <h3 className="mt-1 truncate text-base font-extrabold text-[#111827]">
                          {book.name}
                        </h3>
                        {(book.author || book.translator) && (
                          <p className="mt-1 text-xs text-[#667085]">
                            {[
                              book.author && `نویسنده: ${book.author}`,
                              book.translator && `مترجم: ${book.translator}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        </div>
                        {book.url && (
                          <a
                            href={book.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#C9CCDC] bg-[#EEF0FF] px-3 py-2 text-xs font-bold text-[#3949AB] transition hover:bg-[#E4E7FF]"
                          >
                            <ExternalLink size={13} />
                            لینک
                          </a>
                        )}
                      </article>
                    ))
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="relative overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] md:p-8">
                <span className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(118,132,255,.38),transparent_30%),radial-gradient(circle_at_85%_100%,rgba(93,76,210,.3),transparent_38%)]" />
                <span className="absolute -top-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-white/55">
                      <UserRound size={14} />
                      USER COMMUNITY
                    </p>
                    <div className="mt-2 flex items-end gap-3">
                      <p className="text-4xl font-black">
                        {participants.length}
                      </p>
                      <p className="pb-1 text-xs text-white/55">
                        {evaluations.length} پاسخ ثبت‌شده
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, "csv")}
                      className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی CSV همه پاسخ‌ها
                    </button>
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, "xls")}
                      className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#303A8C] transition hover:bg-[#F5F6FF] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی Excel همه پاسخ‌ها
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7E9EF] bg-white p-3 shadow-[0_8px_28px_rgba(31,41,55,.04)]">
                <label className="relative block">
                  <Search
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]"
                    size={17}
                  />
                  <input
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="جست‌وجوی نام، نام کاربری، شناسه یا ژانر..."
                    className="w-full rounded-xl border-0 bg-[#F8F9FC] py-3 pr-11 pl-4 text-sm outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-[#3949AB]/25"
                  />
                </label>
              </div>

              {filteredParticipants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                  <p className="text-sm font-bold text-[#667085]">
                    {participants.length === 0
                      ? "هنوز کاربری ثبت‌نام نکرده است."
                      : "کاربری با این جست‌وجو پیدا نشد."}
                  </p>
                </div>
              ) : (
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-[#667085]">
                      برای دیدن نتایج، کارت کاربر را انتخاب کنید.
                    </p>
                    <span className="text-[11px] text-[#98A2B3]">
                      {filteredParticipants.length} کاربر
                    </span>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredParticipants.map((user) => (
                      <article
                        key={user.id}
                        className="group relative overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_28px_rgba(31,41,55,.035)] transition hover:-translate-y-1 hover:border-[#C9CCDC] hover:shadow-[0_18px_40px_rgba(31,41,55,.08)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-[#EEF0FF] to-[#DDE2FF] text-base font-black text-[#3949AB]">
                            {initial(user.username || user.name)}
                          </span>
                          <span className="flex flex-wrap justify-end gap-1.5">
                            <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">
                              {user._count.evaluations} نظر
                            </span>
                            {(user.stage2Evaluations?.length ?? 0) > 0 && (
                              <span className="rounded-full bg-[#FFFBEB] px-3 py-1 text-[10px] font-bold text-[#8A6A14]">
                                {user.stage2Evaluations?.length} مرحله ۲
                              </span>
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.publicId)}
                          className="mt-4 block w-full text-right"
                        >
                          <p className="truncate text-base font-extrabold text-[#111827]">
                            {user.username || user.name || "کاربر"}
                          </p>
                          <p className="mt-1 truncate text-xs text-[#667085]">
                            {user.contactValue
                              ? `${contactLabels[user.contactType || ""] || "سایر"} · ${user.contactValue}`
                              : "راه ارتباطی ثبت نشده"}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {user.age != null && (
                              <span className="rounded-lg bg-[#F5F6F8] px-2.5 py-1 text-[10px] text-[#667085]">
                                {user.age} سال
                              </span>
                            )}
                            {user.favoriteGenre && (
                              <span className="rounded-lg bg-[#F5F6F8] px-2.5 py-1 text-[10px] text-[#667085]">
                                {user.favoriteGenre}
                              </span>
                            )}
                          </div>
                          <p className="mt-4 text-[10px] text-[#98A2B3]">
                            شناسه {user.publicId}
                          </p>
                          <span className="mt-4 inline-flex text-xs font-bold text-[#3949AB]">
                            مشاهده پروفایل ←
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${user.username || user.name}`}
                          disabled={deletingId === user.id}
                          onClick={() => setPendingDeleteUser(user)}
                          className="absolute bottom-4 left-4 grid h-9 w-9 place-items-center rounded-xl border border-red-100 bg-red-50 text-xs font-bold text-red-600 opacity-0 transition hover:bg-red-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {deletingId === user.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      ) : null}

      <ModalShell
        open={stage2ModalOpen}
        onClose={closeStage2Modal}
        closeDisabled={stage2Saving}
        panelClassName="max-w-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#EEF0F4] px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">
              STAGE 2 GROUPS
            </p>
            <h2 className="mt-1 text-lg font-black text-[#1D2939]">
              تخصیص گروه مقایسه مرحله دوم
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#667085]">
              گروه‌های مقایسه کتاب را برای «
              {selectedUser?.username || selectedUser?.name || "این کاربر"}»
              انتخاب کنید. پیشنهاد: {STAGE2_SAMPLE_COUNT} گروه.
            </p>
          </div>
          <button
            type="button"
            aria-label="بستن"
            disabled={stage2Saving}
            onClick={closeStage2Modal}
            className="grid h-9 w-9 place-items-center rounded-xl bg-[#F3F4F7] text-[#667085] transition hover:bg-[#EBECEF] disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {stage2Loading ? (
            <div className="grid place-items-center py-16 text-[#667085]">
              <Loader2 className="animate-spin text-[#3949AB]" size={24} />
              <p className="mt-3 text-xs font-bold">
                در حال بارگذاری گروه‌های مرحله دوم...
              </p>
            </div>
          ) : stage2Pool.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-[#F8F9FC] px-4 py-10 text-center">
              <p className="text-sm font-bold text-[#667085]">
                هنوز گروه مقایسه‌ای ساخته نشده است.
              </p>
              <p className="mt-2 text-xs text-[#98A2B3]">
                ابتدا از بخش «گروه‌های مرحله ۲» جفت شخصی‌سازی‌نشده/شخصی‌سازی‌شده بسازید.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[11px] font-bold text-[#667085]">
                {stage2SelectedIds.length} گروه انتخاب شده
              </p>
              {stage2Pool.map((group) => {
                const selected = stage2SelectedIds.includes(group.id);
                const order = selected
                  ? stage2SelectedIds.indexOf(group.id) + 1
                  : null;
                return (
                  <label
                    key={group.id}
                    className={`block cursor-pointer rounded-2xl border p-4 transition ${
                      selected
                        ? "border-[#3949AB]/40 bg-[#F7F8FF]"
                        : "border-[#E7E9EF] bg-[#FBFCFE] hover:border-[#C9CCDC]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleStage2Sample(group.id)}
                        className="mt-1 h-4 w-4 accent-[#3949AB]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          {order != null && (
                            <span className="rounded-full bg-[#3949AB] px-2 py-0.5 text-[10px] font-bold text-white">
                              {order}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-extrabold text-[#111827]">
                              {group.title}
                            </span>
                            {group.author && (
                              <span className="mt-0.5 block truncate text-[11px] font-bold text-[#667085]">
                                {group.author}
                              </span>
                            )}
                          </span>
                        </span>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <span className="block rounded-xl bg-white p-2 ring-1 ring-[#E7E9EF]">
                            <span className="mb-1 block text-[10px] font-bold text-[#667085]">شخصی‌سازی‌نشده</span>
                            <audio controls preload="none" src={group.freeSample.audioUrl} className="h-8 w-full" onClick={(event) => event.stopPropagation()} />
                          </span>
                          <span className="block rounded-xl bg-amber-50 p-2 ring-1 ring-amber-200">
                            <span className="mb-1 block text-[10px] font-bold text-amber-700">شخصی‌سازی‌شده</span>
                            <audio controls preload="none" src={group.premiumSample.audioUrl} className="h-8 w-full" onClick={(event) => event.stopPropagation()} />
                          </span>
                        </div>
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF0F4] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            disabled={stage2Saving}
            onClick={closeStage2Modal}
            className="rounded-xl border border-[#DDE1E8] bg-white px-5 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={stage2Loading || stage2Saving || stage2Pool.length === 0}
            onClick={() => void saveStage2Assignments()}
            className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-40"
          >
            {stage2Saving && <Loader2 size={15} className="animate-spin" />}
            {stage2Saving ? "در حال ذخیره..." : "ثبت تخصیص"}
          </button>
        </div>
      </ModalShell>

      <ModalShell
        open={recModalOpen}
        onClose={closeRecommendationsModal}
        closeDisabled={recSaving}
        panelClassName="max-w-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#EEF0F4] px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">
              SUGGESTED BOOKS
            </p>
            <h2 className="mt-1 text-lg font-black text-[#1D2939]">
              تخصیص کتاب پیشنهادی
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#667085]">
              کتاب‌های کاتالوگ را برای «
              {selectedUser?.username || selectedUser?.name || "این کاربر"}»
              انتخاب کنید. ترتیب انتخاب همان ترتیب نمایش است.
            </p>
          </div>
          <button
            type="button"
            aria-label="بستن"
            disabled={recSaving}
            onClick={closeRecommendationsModal}
            className="grid h-9 w-9 place-items-center rounded-xl bg-[#F3F4F7] text-[#667085] transition hover:bg-[#EBECEF] disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {recLoading ? (
            <div className="grid place-items-center py-16 text-[#667085]">
              <Loader2 className="animate-spin text-[#3949AB]" size={24} />
              <p className="mt-3 text-xs font-bold">در حال بارگذاری کتاب‌ها...</p>
            </div>
          ) : recOptions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-[#F8F9FC] px-4 py-10 text-center">
              <p className="text-sm font-bold text-[#667085]">
                هنوز کتاب پیشنهادی در کاتالوگ نیست.
              </p>
              <p className="mt-2 text-xs text-[#98A2B3]">
                ابتدا از بخش «کتاب‌های پیشنهادی» کتاب اضافه کنید.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[11px] font-bold text-[#667085]">
                {recSelectedIds.length} کتاب انتخاب شده
              </p>
              {recOptions.map((book) => {
                const selected = recSelectedIds.includes(book.id);
                const order = selected ? recSelectedIds.indexOf(book.id) + 1 : null;
                return (
                  <label
                    key={book.id}
                    className={`block cursor-pointer rounded-2xl border p-4 transition ${
                      selected
                        ? "border-[#3949AB]/40 bg-[#F7F8FF]"
                        : "border-[#E7E9EF] bg-[#FBFCFE] hover:border-[#C9CCDC]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleRecommendedBook(book.id)}
                        className="mt-1 h-4 w-4 accent-[#3949AB]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          {order != null && (
                            <span className="rounded-full bg-[#3949AB] px-2 py-0.5 text-[10px] font-bold text-white">
                              {order}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-extrabold text-[#111827]">
                              {book.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] font-bold text-[#667085]">
                              {[
                                book.narrator && `نویسنده: ${book.narrator}`,
                                book.translator && `مترجم: ${book.translator}`,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "بدون جزئیات اضافه"}
                            </span>
                          </span>
                        </span>
                        {book.description && (
                          <span className="mt-2 line-clamp-2 block text-xs leading-6 text-[#667085]">
                            {book.description}
                          </span>
                        )}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF0F4] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            disabled={recSaving}
            onClick={closeRecommendationsModal}
            className="rounded-xl border border-[#DDE1E8] bg-white px-5 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={recLoading || recSaving || recOptions.length === 0}
            onClick={() => void saveRecommendedBooks()}
            className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-40"
          >
            {recSaving && <Loader2 size={15} className="animate-spin" />}
            {recSaving ? "در حال ذخیره..." : "ثبت تخصیص"}
          </button>
        </div>
      </ModalShell>

      <ConfirmModal
        open={Boolean(pendingDeleteUser)}
        title="حذف کاربر"
        description={
          pendingDeleteUser
            ? pendingDeleteUser._count.evaluations > 0
              ? `کاربر «${pendingDeleteUser.username || pendingDeleteUser.name || pendingDeleteUser.publicId}» و ${pendingDeleteUser._count.evaluations} نظر او حذف می‌شود. این عمل قابل بازگشت نیست.`
              : `کاربر «${pendingDeleteUser.username || pendingDeleteUser.name || pendingDeleteUser.publicId}» حذف شود؟ این عمل قابل بازگشت نیست.`
            : ""
        }
        confirmLabel="حذف کاربر"
        loading={Boolean(
          pendingDeleteUser && deletingId === pendingDeleteUser.id,
        )}
        onConfirm={() => void confirmDeleteUser()}
        onCancel={() => {
          if (!deletingId) setPendingDeleteUser(null);
        }}
      />
    </AdminShell>
  );
}
