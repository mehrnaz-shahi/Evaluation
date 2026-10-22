'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApexOptions } from 'apexcharts';
import {
  Activity,
  BarChart3,
  Headphones,
  Loader2,
  Mic2,
  PieChart,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import { genderLabel } from '@/lib/profile';
import { toastError } from '@/components/ToastHost';

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type AnalyticsPayload = {
  overview: {
    totalEvaluations: number;
    totalStage2Evaluations: number;
    totalParticipants: number;
    activeParticipants: number;
    stage2Participants: number;
    averageRating: number;
    averageStage2Rating: number;
    totalSamples: number;
    activeSamples: number;
    stage1Samples: number;
    stage2Samples: number;
    totalGenres: number;
    totalNarrators: number;
    activeNarrators: number;
    voiceComments: number;
    textComments: number;
  };
  ratingDistribution: { rating: number; count: number }[];
  ratingsByGenre: { name: string; count: number; average: number }[];
  topSamples: { title: string; genre: string; count: number; average: number }[];
  evaluationsTimeline: { date: string; count: number }[];
  genderDistribution: { label: string; count: number }[];
  ageBuckets: { label: string; count: number }[];
  favoriteGenres: { label: string; count: number }[];
  contactTypes: { label: string; count: number }[];
  stage2Comparison: {
    personalized: {
      music: number;
      narrator: number;
      narrative: number;
      users: number;
      selections: number;
    };
    formal: {
      music: number;
      narrator: number;
      narrative: number;
      users: number;
      selections: number;
    };
  };
  samplesByStage: { label: string; count: number }[];
  sampleCoverage: {
    title: string;
    genre: string;
    stage: number;
    evaluations: number;
    stage2Evaluations: number;
  }[];
};

const ratingLabels = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'];

const contactLabels: Record<string, string> = {
  phone: 'تلفن',
  email: 'ایمیل',
  telegram: 'تلگرام',
  other: 'سایر',
};

const stage2Aspects: { key: 'music' | 'narrator' | 'narrative'; label: string }[] = [
  { key: 'music', label: 'موسیقی' },
  { key: 'narrator', label: 'راوی' },
  { key: 'narrative', label: 'لحن و ویژگی‌های روایی' },
];

const COLORS = ['#3949AB', '#5C6BC0', '#7986CB', '#9FA8DA', '#C5CAE9', '#26A69A', '#FFA726', '#EF5350'];

const baseChart: ApexOptions = {
  chart: {
    fontFamily: 'inherit',
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: true, speed: 650 },
  },
  grid: { borderColor: '#EEF0F4', strokeDashArray: 0 },
  dataLabels: { enabled: false },
  tooltip: {
    theme: 'light',
    style: { fontSize: '12px' },
  },
};

function formatDay(value: string | number | null | undefined) {
  if (value == null || value === '') return '';

  const raw = String(value).trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00.000Z`)
    : new Date(raw);

  if (Number.isNaN(date.getTime())) return raw;

  return new Intl.DateTimeFormat('fa-IR', {
    month: 'short',
    day: 'numeric',
    numberingSystem: 'latn',
  }).format(date);
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-10 text-center text-sm font-bold text-[#667085]">
      {message}
    </div>
  );
}

function DonutChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
}) {
  const options: ApexOptions = {
    ...baseChart,
    labels: slices.map((slice) => slice.label),
    colors: slices.map((slice) => slice.color),
    legend: { show: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          size: '72%',
          labels: {
            show: true,
            name: { show: true, fontSize: '11px', fontWeight: 700, color: '#98A2B3', offsetY: 18 },
            value: { show: true, fontSize: '24px', fontWeight: 900, color: '#111827', offsetY: -8 },
            total: {
              show: true,
              label: centerLabel,
              fontSize: '11px',
              fontWeight: 700,
              color: '#98A2B3',
              formatter: () => centerValue,
            },
          },
        },
      },
    },
    tooltip: {
      ...baseChart.tooltip,
      y: { formatter: (value) => `${value}` },
    },
  };

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="w-full max-w-52" dir="ltr">
        <ApexChart type="donut" height={190} series={slices.map((slice) => slice.value)} options={options} />
      </div>
      <ul className="w-full space-y-2.5 sm:max-w-55">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: slice.color }} />
              <span className="truncate font-bold text-[#475467]">{slice.label}</span>
            </span>
            <span className="shrink-0 font-black text-[#111827]">{slice.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalBars({
  items,
  valueKey = 'count',
  formatValue,
  accent = '#3949AB',
  labelOffsetX = 8,
}: {
  items: { label: string; count: number; average?: number; hint?: string }[];
  valueKey?: 'count' | 'average';
  formatValue?: (item: { label: string; count: number; average?: number }) => string;
  accent?: string;
  labelOffsetX?: number;
}) {
  if (!items.length) return <EmptyState message="داده‌ای برای نمایش وجود ندارد." />;

  const values = items.map((item) => (valueKey === 'average' ? item.average || 0 : item.count));
  const labels = items.map((item) => item.label);
  const displayValues = items.map((item) =>
    formatValue ? formatValue(item) : String(valueKey === 'average' ? item.average || 0 : item.count),
  );

  const options: ApexOptions = {
    ...baseChart,
    chart: { ...baseChart.chart, type: 'bar' },
    colors: [accent],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 8,
        borderRadiusApplication: 'end',
        barHeight: '52%',
        dataLabels: { position: 'top' },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (_value, opts) => displayValues[opts?.dataPointIndex ?? 0] || '',
      offsetX: labelOffsetX,
      style: { colors: ['#3949AB'], fontSize: '11px', fontWeight: 800 },
      background: { enabled: false },
    },
    xaxis: {
      categories: labels,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#475467', fontSize: '11px', fontWeight: 700 },
        maxWidth: 120,
      },
    },
    grid: {
      ...baseChart.grid,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { right: Math.max(28, labelOffsetX + 20) },
    },
    tooltip: {
      ...baseChart.tooltip,
      y: {
        formatter: (_value, opts) => displayValues[opts?.dataPointIndex ?? 0] || '',
        title: { formatter: () => 'مقدار' },
      },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={Math.max(220, items.length * 48)}
        series={[{ name: 'مقدار', data: values }]}
        options={options}
      />
    </div>
  );
}

function AreaChart({ points }: { points: { date: string; count: number }[] }) {
  if (!points.length) {
    return <EmptyState message="هنوز ارزیابی‌ای در ۳۰ روز اخیر ثبت نشده است." />;
  }

  const categories = points.map((point) => formatDay(point.date));

  const options: ApexOptions = {
    ...baseChart,
    colors: ['#3949AB'],
    stroke: { curve: 'smooth', width: 3 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.02,
        stops: [0, 100],
      },
    },
    markers: {
      size: 0,
      hover: { size: 5 },
      strokeColors: '#fff',
      strokeWidth: 2,
    },
    xaxis: {
      categories,
      tickAmount: 3,
      labels: {
        style: { colors: '#98A2B3', fontSize: '10px', fontWeight: 700 },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (value) => String(Math.round(value)),
        style: { colors: '#98A2B3', fontSize: '10px' },
      },
    },
    tooltip: {
      ...baseChart.tooltip,
      x: {
        formatter: (_value, opts) => categories[opts?.dataPointIndex ?? 0] || '',
      },
      y: { formatter: (value) => `${value}`, title: { formatter: () => 'ارزیابی' } },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="area"
        height={260}
        series={[{ name: 'ارزیابی', data: points.map((point) => point.count) }]}
        options={options}
      />
    </div>
  );
}

function VerticalBars({ items }: { items: { label: string; count: number; color?: string }[] }) {
  const options: ApexOptions = {
    ...baseChart,
    colors: items.map((item, index) => item.color || COLORS[index % COLORS.length]),
    plotOptions: {
      bar: {
        distributed: true,
        borderRadius: 10,
        borderRadiusApplication: 'end',
        columnWidth: '48%',
      },
    },
    dataLabels: {
      enabled: true,
      offsetY: -18,
      style: { colors: ['#111827'], fontSize: '11px', fontWeight: 800 },
      background: { enabled: false },
    },
    legend: { show: false },
    xaxis: {
      categories: items.map((item) => item.label),
      labels: { style: { colors: '#667085', fontSize: '10px', fontWeight: 700 } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { show: false },
    grid: { ...baseChart.grid, yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
    tooltip: {
      ...baseChart.tooltip,
      y: { formatter: (value) => `${value}`, title: { formatter: () => 'کاربر' } },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={220}
        series={[{ name: 'کاربر', data: items.map((item) => item.count) }]}
        options={options}
      />
    </div>
  );
}

function SampleCoverageChart({
  items,
}: {
  items: AnalyticsPayload['sampleCoverage'];
}) {
  if (!items.length) return <EmptyState message="نمونه‌ای ثبت نشده است." />;

  const options: ApexOptions = {
    ...baseChart,
    chart: {
      ...baseChart.chart,
      type: 'bar',
    },
    colors: ['#3949AB', '#26A69A'],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        borderRadiusApplication: 'end',
        barHeight: '68%',
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (value) => Number(value) > 0 ? String(value) : '',
      style: {
        colors: ['#FFFFFF'],
        fontSize: '10px',
        fontWeight: 800,
      },
      dropShadow: { enabled: false },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      labels: { colors: '#475467' },
      markers: { size: 5 },
      itemMargin: { horizontal: 10 },
    },
    xaxis: {
      categories: items.map((item) => item.title),
      labels: {
        formatter: (value) => String(Math.round(Number(value))),
        style: { colors: '#98A2B3', fontSize: '10px' },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        maxWidth: 130,
        style: { colors: '#475467', fontSize: '10px', fontWeight: 700 },
      },
    },
    grid: {
      ...baseChart.grid,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    tooltip: {
      ...baseChart.tooltip,
      x: {
        formatter: (_value, opts) => {
          const item = items[opts?.dataPointIndex ?? 0];
          return item ? `${item.title} · ${item.genre}` : '';
        },
      },
      y: {
        formatter: (value) => String(value),
        title: { formatter: (seriesName) => `${seriesName}: ` },
      },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={Math.max(320, items.length * 58)}
        series={[
          { name: 'مرحله ۱', data: items.map((item) => item.evaluations) },
          { name: 'مرحله ۲', data: items.map((item) => item.stage2Evaluations) },
        ]}
        options={options}
      />
    </div>
  );
}

function Stage2AspectCompare({
  personalized,
  formal,
}: {
  personalized: AnalyticsPayload['stage2Comparison']['personalized'];
  formal: AnalyticsPayload['stage2Comparison']['formal'];
}) {
  const categories = stage2Aspects.map((item) => item.label);
  const personalData = stage2Aspects.map((item) => personalized[item.key]);
  const formalData = stage2Aspects.map((item) => formal[item.key]);

  const options: ApexOptions = {
    ...baseChart,
    chart: { ...baseChart.chart, type: 'bar' },
    colors: ['#7E57C2', '#3949AB'],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        borderRadiusApplication: 'end',
        barHeight: '68%',
        dataLabels: { position: 'top' },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (value) => Number(value).toFixed(2),
      offsetX: 18,
      style: { colors: ['#344054'], fontSize: '10px', fontWeight: 800 },
      background: { enabled: false },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      labels: { colors: '#475467' },
      markers: { size: 6 },
    },
    xaxis: {
      categories,
      min: 0,
      max: 5,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#475467', fontSize: '11px', fontWeight: 700 },
        maxWidth: 130,
      },
    },
    grid: {
      ...baseChart.grid,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { right: 36 },
    },
    tooltip: {
      ...baseChart.tooltip,
      y: {
        formatter: (value) => Number(value).toFixed(2),
      },
    },
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#F6F3FC] px-4 py-3">
          <p className="text-[11px] font-bold text-[#7E57C2]">انتخاب شخصی‌سازی‌شده</p>
          <p className="mt-1 text-2xl font-black text-[#111827]">{personalized.users}</p>
          <p className="text-[10px] font-bold text-[#98A2B3]">
            کاربر · {personalized.selections} انتخاب
          </p>
        </div>
        <div className="rounded-2xl bg-[#F4F6FF] px-4 py-3">
          <p className="text-[11px] font-bold text-[#3949AB]">انتخاب رسمی</p>
          <p className="mt-1 text-2xl font-black text-[#111827]">{formal.users}</p>
          <p className="text-[10px] font-bold text-[#98A2B3]">
            کاربر · {formal.selections} انتخاب
          </p>
        </div>
      </div>
      <div dir="ltr">
        <ApexChart
          type="bar"
          height={280}
          series={[
            { name: 'شخصی‌سازی‌شده', data: personalData },
            { name: 'رسمی', data: formalData },
          ]}
          options={options}
        />
      </div>
    </div>
  );
}

function ChartCard({
  title,
  hint,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  hint: string;
  icon: typeof BarChart3;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E7E9EF] bg-white shadow-[0_8px_30px_rgba(31,41,55,.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F4] px-5 py-5 md:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF0FF] text-[#3949AB]">
            <Icon size={18} />
          </span>
          <div>
            <h2 className="font-extrabold text-[#111827]">{title}</h2>
            <p className="mt-1 text-xs text-[#98A2B3]">{hint}</p>
          </div>
        </div>
        {badge ? (
          <span className="rounded-lg bg-[#F5F6F8] px-3 py-1.5 text-xs font-bold text-[#667085]">{badge}</span>
        ) : null}
      </div>
      <div className="p-5 md:p-6">{children}</div>
    </section>
  );
}

export default function AnalyticsClient() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/admin/analytics');
        if (response.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!response.ok) throw new Error('خطا در دریافت داده‌های تحلیلی.');
        setData(await response.json());
      } catch (e) {
        const message = e instanceof Error ? e.message : 'خطای ناشناخته';
        setError(message);
        toastError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const ratingSlices = useMemo(() => {
    if (!data) return [];
    return data.ratingDistribution
      .filter((item) => item.count > 0)
      .map((item, index) => ({
        label: ratingLabels[item.rating] || String(item.rating),
        value: item.count,
        color: COLORS[index % COLORS.length],
      }));
  }, [data]);

  const genderSlices = useMemo(() => {
    if (!data) return [];
    return data.genderDistribution.map((item, index) => ({
      label: genderLabel(item.label),
      value: item.count,
      color: COLORS[index % COLORS.length],
    }));
  }, [data]);

  if (loading) {
    return (
      <AdminShell active="analytics" title="تحلیل داده‌ها">
        <div className="grid min-h-80 place-items-center rounded-3xl border border-[#E7E9EF] bg-white">
          <div className="flex items-center gap-3 text-sm font-bold text-[#667085]">
            <Loader2 className="animate-spin" size={18} />
            در حال آماده‌سازی نمودارها…
          </div>
        </div>
      </AdminShell>
    );
  }

  if (error || !data) {
    return (
      <AdminShell active="analytics" title="تحلیل داده‌ها">
        <div className="rounded-3xl border border-[#E7E9EF] bg-white p-8 text-center">
          <p className="text-[#1F2937]">{error || 'داده‌ای یافت نشد.'}</p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white"
          >
            تلاش دوباره
          </button>
        </div>
      </AdminShell>
    );
  }

  const { overview } = data;
  const timelineTotal = data.evaluationsTimeline.reduce((sum, item) => sum + item.count, 0);

  return (
    <AdminShell active="analytics" title="تحلیل داده‌ها">
      <section className="space-y-6">
        <div className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(118,132,255,.38),transparent_28%),radial-gradient(circle_at_85%_100%,rgba(93,76,210,.3),transparent_35%)]" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-indigo-200/55">
              <Sparkles size={14} />
              DATA ANALYTICS
            </div>
            <h2 className="mt-4 text-2xl font-black sm:text-3xl">نمای کلی داده‌های پروژه</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100/55">
              توزیع امتیازها، روند مشارکت، جمعیت‌شناسی کاربران و عملکرد مرحله دوم در یک داشبورد تحلیلی.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: 'کل ارزیابی‌ها',
              value: overview.totalEvaluations,
              hint: `${overview.totalStage2Evaluations} ارزیابی مرحله ۲`,
              icon: BarChart3,
              color: 'bg-indigo-50 text-indigo-600',
              accent: 'bg-indigo-500',
            },
            {
              label: 'کاربران',
              value: overview.totalParticipants,
              hint: `${overview.activeParticipants} فعال در ارزیابی`,
              icon: Users,
              color: 'bg-emerald-50 text-emerald-600',
              accent: 'bg-emerald-500',
            },
            {
              label: 'میانگین امتیاز',
              value: overview.averageRating || '—',
              hint: 'از ۵ امتیاز مرحله اول',
              icon: Star,
              color: 'bg-amber-50 text-amber-600',
              accent: 'bg-amber-500',
            },
            {
              label: 'نمونه‌های صوتی',
              value: overview.totalSamples,
              hint: `${overview.activeSamples} فعال · ${overview.totalGenres} ژانر`,
              icon: Headphones,
              color: 'bg-rose-50 text-rose-600',
              accent: 'bg-rose-500',
            },
          ].map(({ label, value, hint, icon: Icon, color, accent }) => (
            <article
              key={label}
              className="group relative overflow-hidden rounded-2xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(31,41,55,.08)]"
            >
              <span className={`absolute inset-x-0 top-0 h-0.5 ${accent}`} />
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold text-[#98A2B3]">{label}</p>
                  <p className="mt-2 text-3xl font-black tracking-tight text-[#111827]">{value}</p>
                  <p className="mt-1 text-[10px] text-[#98A2B3]">{hint}</p>
                </div>
                <span className={`grid h-11 w-11 place-items-center rounded-2xl transition group-hover:scale-105 ${color}`}>
                  <Icon size={19} />
                </span>
              </div>
            </article>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard title="روند ارزیابی‌ها" hint="تعداد ارزیابی‌های ثبت‌شده در ۳۰ روز اخیر" icon={TrendingUp} badge={`${timelineTotal} مورد`}>
            <AreaChart points={data.evaluationsTimeline} />
          </ChartCard>

          <ChartCard title="توزیع امتیازها" hint="پراکندگی امتیاز ۱ تا ۵ در ارزیابی‌ها" icon={PieChart} badge={`${overview.totalEvaluations} ارزیابی`}>
            {ratingSlices.length ? (
              <DonutChart
                slices={ratingSlices}
                centerValue={String(overview.averageRating || '—')}
                centerLabel="میانگین"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-10 text-center text-sm font-bold text-[#667085]">
                هنوز ارزیابی‌ای ثبت نشده است.
              </div>
            )}
          </ChartCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard title="امتیاز بر اساس ژانر" hint="تعداد و میانگین امتیاز در هر ژانر" icon={Activity}>
            <HorizontalBars
              items={data.ratingsByGenre.map((item) => ({
                label: item.name,
                count: item.count,
                average: item.average,
                hint: `${item.count} ارزیابی`,
              }))}
              formatValue={(item) => `${item.average} ★`}
              valueKey="average"
              labelOffsetX={28}
            />
          </ChartCard>

          <ChartCard title="پرتکرارترین نمونه‌ها" hint="نمونه‌هایی با بیشترین تعداد ارزیابی" icon={Headphones}>
            <HorizontalBars
              items={data.topSamples.map((item) => ({
                label: item.title,
                count: item.count,
                average: item.average,
                hint: `${item.genre} · میانگین ${item.average}`,
              }))}
              formatValue={(item) => `${item.count}`}
              accent="#5C6BC0"
            />
          </ChartCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard title="ترکیب جنسیتی کاربران" hint="بر اساس پروفایل تکمیل‌شده" icon={Users} badge={`${overview.totalParticipants} کاربر`}>
            {genderSlices.length ? (
              <DonutChart
                slices={genderSlices}
                centerValue={String(genderSlices.reduce((sum, s) => sum + s.value, 0))}
                centerLabel="پاسخ‌ها"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-10 text-center text-sm font-bold text-[#667085]">
                هنوز اطلاعات جنسیت ثبت نشده است.
              </div>
            )}
          </ChartCard>

          <ChartCard title="بازه سنی شرکت‌کنندگان" hint="توزیع سن کاربران" icon={BarChart3}>
            <VerticalBars items={data.ageBuckets} />
          </ChartCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard title="ژانرهای محبوب کاربران" hint="بر اساس انتخاب کاربران در پروفایل" icon={PieChart}>
            <HorizontalBars
              items={data.favoriteGenres.map((item) => ({ label: item.label, count: item.count }))}
              accent="#26A69A"
            />
          </ChartCard>

          <ChartCard title="راه‌های ارتباطی" hint="نوع تماس ثبت‌شده توسط کاربران" icon={Mic2}>
            <HorizontalBars
              items={data.contactTypes.map((item) => ({
                label: contactLabels[item.label] || item.label,
                count: item.count,
              }))}
              accent="#FFA726"
            />
          </ChartCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard
            title="میانگین ابعاد مرحله دوم"
            hint="مقایسه موسیقی، راوی و لحن بین نسخه شخصی‌سازی‌شده و نسخه رسمی"
            icon={Activity}
            badge={overview.totalStage2Evaluations ? `${overview.totalStage2Evaluations} ارزیابی` : undefined}
          >
            {overview.totalStage2Evaluations ? (
              <Stage2AspectCompare
                personalized={data.stage2Comparison.personalized}
                formal={data.stage2Comparison.formal}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-10 text-center text-sm font-bold text-[#667085]">
                هنوز ارزیابی مرحله دومی ثبت نشده است.
              </div>
            )}
          </ChartCard>

          <ChartCard title="پوشش نمونه‌ها" hint="تعداد ارزیابی هر نمونه در مرحله ۱ و ۲" icon={Headphones}>
            <SampleCoverageChart items={data.sampleCoverage} />
          </ChartCard>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'نظرات متنی', value: overview.textComments },
            { label: 'نظرات صوتی', value: overview.voiceComments },
            { label: 'راوی‌های فعال', value: overview.activeNarrators },
            { label: 'کاربران مرحله ۲', value: overview.stage2Participants },
          ].map((item) => (
            <article key={item.label} className="rounded-2xl border border-[#E7E9EF] bg-white px-5 py-4 shadow-[0_8px_30px_rgba(31,41,55,.04)]">
              <p className="text-[11px] font-bold text-[#98A2B3]">{item.label}</p>
              <p className="mt-2 text-2xl font-black text-[#111827]">{item.value}</p>
            </article>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
