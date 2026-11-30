'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApexOptions } from 'apexcharts';
import {
  Activity,
  BarChart3,
  BookOpen,
  Crown,
  Headphones,
  Loader2,
  Mic2,
  PieChart,
  Printer,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import { genderLabel } from '@/lib/profile';
import { formatFaNumber, toFaDigits } from '@/lib/fa-digits';
import { toastError } from '@/components/ToastHost';

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type Stage2SideStats = {
  music: number;
  narrator: number;
  narrative: number;
  overall: number;
  users: number;
  selections: number;
};

type AnalyticsPayload = {
  overview: {
    totalEvaluations: number;
    totalStage2Evaluations: number;
    totalParticipants: number;
    activeParticipants: number;
    stage2Participants: number;
    stage2AssignedParticipants: number;
    averageRating: number;
    averageStage2Rating: number;
    averageStage2Free: number;
    averageStage2Premium: number;
    totalSamples: number;
    activeSamples: number;
    stage1Samples: number;
    stage2Samples: number;
    totalStage2Groups: number;
    activeStage2Groups: number;
    totalGenres: number;
    totalNarrators: number;
    activeNarrators: number;
    voiceComments: number;
    textComments: number;
    stage2Comments: number;
    voiceCharacterCount: number;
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
    personalized: Stage2SideStats;
    formal: Stage2SideStats;
  };
  stage2Preference: { personalized: number; formal: number };
  stage2Timeline: { date: string; count: number }[];
  stage2ScoreDistribution: { rating: number; free: number; premium: number }[];
  stage2AspectDeltas: {
    key: 'music' | 'narrator' | 'narrative';
    label: string;
    freeAverage: number;
    premiumAverage: number;
    delta: number;
    premiumWins: number;
    freeWins: number;
    ties: number;
  }[];
  stage2ByGroup: {
    title: string;
    genre: string;
    evaluations: number;
    premiumSelections: number;
    freeSelections: number;
    premiumShare: number;
    freeAverage: number;
    premiumAverage: number;
  }[];
  stage2ByGenre: {
    name: string;
    premium: number;
    free: number;
    total: number;
    premiumShare: number;
    freeAverage: number;
    premiumAverage: number;
  }[];
  stage2ScoreLeads: { premium: number; free: number; tie: number };
  voiceCharacters: { label: string; count: number }[];
  samplesByStage: { label: string; count: number }[];
  sampleCoverage: {
    title: string;
    genre: string;
    stage: number;
    evaluations: number;
    stage2Evaluations: number;
  }[];
  stage2GroupCoverage: {
    title: string;
    genre: string;
    assignments: number;
    evaluations: number;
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

const chartFont =
  'var(--font-vazirmatn), Vazirmatn, Tahoma, sans-serif';

const baseChart: ApexOptions = {
  chart: {
    fontFamily: chartFont,
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: true, speed: 650 },
    print: { enabled: true, width: 680 },
  },
  grid: { borderColor: '#EEF0F4', strokeDashArray: 0 },
  dataLabels: { enabled: false },
  tooltip: {
    theme: 'light',
    style: { fontSize: '12px', fontFamily: chartFont },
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
            value: {
              show: true,
              fontSize: '24px',
              fontWeight: 900,
              color: '#111827',
              offsetY: -8,
              formatter: (value) => toFaDigits(value),
            },
            total: {
              show: true,
              label: centerLabel,
              fontSize: '11px',
              fontWeight: 700,
              color: '#98A2B3',
              formatter: () => toFaDigits(centerValue),
            },
          },
        },
      },
    },
    tooltip: {
      ...baseChart.tooltip,
      y: { formatter: (value) => toFaDigits(value) },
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
            <span className="shrink-0 font-black text-[#111827]">{toFaDigits(slice.value)}</span>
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
  const displayValues = items.map((item) => {
    const raw = formatValue
      ? formatValue(item)
      : String(valueKey === 'average' ? item.average || 0 : item.count);
    return toFaDigits(raw);
  });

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
        formatter: (value) => toFaDigits(Math.round(value)),
        style: { colors: '#98A2B3', fontSize: '10px' },
      },
    },
    tooltip: {
      ...baseChart.tooltip,
      x: {
        formatter: (_value, opts) => categories[opts?.dataPointIndex ?? 0] || '',
      },
      y: { formatter: (value) => toFaDigits(value), title: { formatter: () => 'ارزیابی' } },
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
      formatter: (value) => toFaDigits(value),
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
      y: { formatter: (value) => toFaDigits(value), title: { formatter: () => 'کاربر' } },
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
    colors: ['#3949AB'],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        borderRadiusApplication: 'end',
        barHeight: '52%',
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (value) => (Number(value) > 0 ? toFaDigits(value) : ''),
      style: {
        colors: ['#FFFFFF'],
        fontSize: '10px',
        fontWeight: 800,
      },
      dropShadow: { enabled: false },
    },
    legend: { show: false },
    xaxis: {
      categories: items.map((item) => item.title),
      labels: {
        formatter: (value) => toFaDigits(Math.round(Number(value))),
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
        formatter: (value) => toFaDigits(value),
        title: { formatter: () => 'ارزیابی' },
      },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={Math.max(280, items.length * 48)}
        series={[{ name: 'ارزیابی', data: items.map((item) => item.evaluations) }]}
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
      formatter: (value) => toFaDigits(Number(value).toFixed(2)),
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
        formatter: (value) => toFaDigits(Number(value).toFixed(2)),
      },
    },
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#F6F3FC] px-4 py-3">
          <p className="text-[11px] font-bold text-[#7E57C2]">انتخاب شخصی‌سازی‌شده</p>
          <p className="mt-1 text-2xl font-black text-[#111827]">{toFaDigits(personalized.users)}</p>
          <p className="text-[10px] font-bold text-[#98A2B3]">
            کاربر · {toFaDigits(personalized.selections)} انتخاب · میانگین{' '}
            {formatFaNumber(personalized.overall || null)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#F4F6FF] px-4 py-3">
          <p className="text-[11px] font-bold text-[#3949AB]">انتخاب رسمی</p>
          <p className="mt-1 text-2xl font-black text-[#111827]">{toFaDigits(formal.users)}</p>
          <p className="text-[10px] font-bold text-[#98A2B3]">
            کاربر · {toFaDigits(formal.selections)} انتخاب · میانگین{' '}
            {formatFaNumber(formal.overall || null)}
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

function Stage2ScoreDistChart({
  items,
}: {
  items: AnalyticsPayload['stage2ScoreDistribution'];
}) {
  if (!items.some((item) => item.free + item.premium > 0)) {
    return <EmptyState message="هنوز امتیاز مرحله دومی ثبت نشده است." />;
  }

  const options: ApexOptions = {
    ...baseChart,
    colors: ['#3949AB', '#7E57C2'],
    plotOptions: {
      bar: {
        borderRadius: 8,
        borderRadiusApplication: 'end',
        columnWidth: '55%',
      },
    },
    dataLabels: { enabled: false },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      labels: { colors: '#475467' },
      markers: { size: 5 },
    },
    xaxis: {
      categories: items.map((item) => ratingLabels[item.rating] || String(item.rating)),
      labels: { style: { colors: '#667085', fontSize: '10px', fontWeight: 700 } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (value) => toFaDigits(Math.round(value)),
        style: { colors: '#98A2B3', fontSize: '10px' },
      },
    },
    tooltip: {
      ...baseChart.tooltip,
      y: { formatter: (value) => toFaDigits(value), title: { formatter: (name) => `${name}: ` } },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={260}
        series={[
          { name: 'رسمی', data: items.map((item) => item.free) },
          { name: 'شخصی‌سازی‌شده', data: items.map((item) => item.premium) },
        ]}
        options={options}
      />
    </div>
  );
}

function Stage2GenrePrefChart({ items }: { items: AnalyticsPayload['stage2ByGenre'] }) {
  if (!items.length) return <EmptyState message="هنوز ارزیابی مرحله دومی ثبت نشده است." />;

  const options: ApexOptions = {
    ...baseChart,
    colors: ['#7E57C2', '#3949AB'],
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
      formatter: (value) => (Number(value) > 0 ? toFaDigits(value) : ''),
      style: { colors: ['#FFFFFF'], fontSize: '10px', fontWeight: 800 },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      labels: { colors: '#475467' },
      markers: { size: 5 },
    },
    xaxis: {
      categories: items.map((item) => item.name),
      labels: {
        formatter: (value) => toFaDigits(Math.round(Number(value))),
        style: { colors: '#98A2B3', fontSize: '10px' },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        maxWidth: 110,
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
      y: { formatter: (value) => toFaDigits(value), title: { formatter: (name) => `${name}: ` } },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={Math.max(240, items.length * 52)}
        series={[
          { name: 'شخصی‌سازی‌شده', data: items.map((item) => item.premium) },
          { name: 'رسمی', data: items.map((item) => item.free) },
        ]}
        options={options}
      />
    </div>
  );
}

function Stage2GroupCoverageChart({
  items,
}: {
  items: AnalyticsPayload['stage2GroupCoverage'];
}) {
  if (!items.length) return <EmptyState message="گروه مرحله دومی ثبت نشده است." />;

  const options: ApexOptions = {
    ...baseChart,
    colors: ['#26A69A', '#7E57C2'],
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
      formatter: (value) => (Number(value) > 0 ? toFaDigits(value) : ''),
      style: { colors: ['#FFFFFF'], fontSize: '10px', fontWeight: 800 },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '11px',
      fontWeight: 700,
      labels: { colors: '#475467' },
      markers: { size: 5 },
    },
    xaxis: {
      categories: items.map((item) => item.title),
      labels: {
        formatter: (value) => toFaDigits(Math.round(Number(value))),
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
      y: { formatter: (value) => toFaDigits(value), title: { formatter: (name) => `${name}: ` } },
    },
  };

  return (
    <div dir="ltr">
      <ApexChart
        type="bar"
        height={Math.max(280, items.length * 52)}
        series={[
          { name: 'تخصیص', data: items.map((item) => item.assignments) },
          { name: 'ارزیابی', data: items.map((item) => item.evaluations) },
        ]}
        options={options}
      />
    </div>
  );
}

function Stage2AspectDeltas({
  items,
}: {
  items: AnalyticsPayload['stage2AspectDeltas'];
}) {
  if (!items.length) return <EmptyState message="هنوز ارزیابی مرحله دومی ثبت نشده است." />;

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-[#F8F9FB] px-3 py-2.5 text-[11px] leading-6 font-bold text-[#667085]">
        برای هر بُعد: میانگین دو نسخه، اختلاف آن‌ها، و اینکه در چند ارزیابی کدام نسخه امتیاز بالاتری گرفته است.
      </p>
      {items.map((item) => {
        const total = item.premiumWins + item.freeWins + item.ties || 1;
        const premiumPct = Math.round((item.premiumWins / total) * 100);
        const freePct = Math.round((item.freeWins / total) * 100);
        const tiePct = Math.max(0, 100 - premiumPct - freePct);
        const deltaPositive = item.delta > 0;
        const deltaNegative = item.delta < 0;
        const deltaText = deltaPositive
          ? `شخصی‌سازی‌شده به‌طور میانگین ${formatFaNumber(item.delta)} امتیاز بالاتر`
          : deltaNegative
            ? `رسمی به‌طور میانگین ${formatFaNumber(Math.abs(item.delta))} امتیاز بالاتر`
            : 'میانگین دو نسخه برابر است';

        return (
          <article key={item.key} className="rounded-2xl border border-[#EEF0F4] bg-white p-4">
            <p className="text-sm font-extrabold text-[#111827]">{item.label}</p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F4F6FF] px-3 py-3">
                <p className="text-[10px] font-bold text-[#3949AB]">نسخه رسمی</p>
                <p className="mt-1 text-xl font-black text-[#111827]">{formatFaNumber(item.freeAverage)}</p>
                <p className="mt-0.5 text-[10px] font-bold text-[#98A2B3]">میانگین از ۵</p>
              </div>
              <div className="rounded-xl bg-[#F6F3FC] px-3 py-3">
                <p className="text-[10px] font-bold text-[#7E57C2]">نسخه شخصی‌سازی‌شده</p>
                <p className="mt-1 text-xl font-black text-[#111827]">{formatFaNumber(item.premiumAverage)}</p>
                <p className="mt-0.5 text-[10px] font-bold text-[#98A2B3]">میانگین از ۵</p>
              </div>
            </div>

            <p
              className={`mt-3 rounded-xl px-3 py-2 text-[11px] font-extrabold ${
                deltaPositive
                  ? 'bg-[#F6F3FC] text-[#7E57C2]'
                  : deltaNegative
                    ? 'bg-[#F4F6FF] text-[#3949AB]'
                    : 'bg-[#F5F6F8] text-[#667085]'
              }`}
            >
              {deltaText}
            </p>

            <div className="mt-3">
              <p className="text-[10px] font-bold text-[#98A2B3]">در چند ارزیابی امتیاز بالاتر بوده؟</p>
              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-[#E7E9EF]">
                <span className="bg-[#7E57C2]" style={{ width: `${premiumPct}%` }} title="شخصی‌سازی‌شده" />
                <span className="bg-[#C9CDD6]" style={{ width: `${tiePct}%` }} title="مساوی" />
                <span className="bg-[#3949AB]" style={{ width: `${freePct}%` }} title="رسمی" />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[#F6F3FC] px-2 py-2 text-center">
                  <p className="text-sm font-black text-[#7E57C2]">{toFaDigits(item.premiumWins)}</p>
                  <p className="mt-0.5 text-[9px] leading-4 font-bold text-[#98A2B3]">برتری شخصی</p>
                </div>
                <div className="rounded-lg bg-[#F5F6F8] px-2 py-2 text-center">
                  <p className="text-sm font-black text-[#667085]">{toFaDigits(item.ties)}</p>
                  <p className="mt-0.5 text-[9px] leading-4 font-bold text-[#98A2B3]">مساوی</p>
                </div>
                <div className="rounded-lg bg-[#F4F6FF] px-2 py-2 text-center">
                  <p className="text-sm font-black text-[#3949AB]">{toFaDigits(item.freeWins)}</p>
                  <p className="mt-0.5 text-[9px] leading-4 font-bold text-[#98A2B3]">برتری رسمی</p>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Stage2GroupTable({ items }: { items: AnalyticsPayload['stage2ByGroup'] }) {
  if (!items.length) return <EmptyState message="هنوز ارزیابی مرحله دومی ثبت نشده است." />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-right text-sm">
        <thead>
          <tr className="border-b border-[#EEF0F4] text-[11px] font-bold text-[#98A2B3]">
            <th className="px-2 py-2 font-bold">گروه</th>
            <th className="px-2 py-2 font-bold">ژانر</th>
            <th className="px-2 py-2 font-bold">ارزیابی</th>
            <th className="px-2 py-2 font-bold">ترجیح شخصی</th>
            <th className="px-2 py-2 font-bold">میانگین رسمی</th>
            <th className="px-2 py-2 font-bold">میانگین شخصی</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={`${item.title}-${item.genre}`} className="border-b border-[#F5F6F8]">
              <td className="max-w-40 truncate px-2 py-3 font-extrabold text-[#111827]">{item.title}</td>
              <td className="px-2 py-3 text-xs font-bold text-[#667085]">{item.genre}</td>
              <td className="px-2 py-3 font-black text-[#111827]">{toFaDigits(item.evaluations)}</td>
              <td className="px-2 py-3">
                <span className="rounded-lg bg-[#F6F3FC] px-2 py-1 text-xs font-black text-[#7E57C2]">
                  {toFaDigits(item.premiumShare)}٪
                </span>
              </td>
              <td className="px-2 py-3 font-bold text-[#3949AB]">{formatFaNumber(item.freeAverage)}</td>
              <td className="px-2 py-3 font-bold text-[#7E57C2]">{formatFaNumber(item.premiumAverage)}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
    <section className="analytics-print-card rounded-2xl border border-[#E7E9EF] bg-white shadow-[0_8px_30px_rgba(31,41,55,.04)]">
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

function printAnalyticsReport() {
  const previousTitle = document.title;
  const stamp = new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    numberingSystem: 'latn',
  }).format(new Date());
  document.title = `گزارش تحلیل داده‌ها - ${stamp}`;
  window.print();
  document.title = previousTitle;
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
  const stage2TimelineTotal = data.stage2Timeline.reduce((sum, item) => sum + item.count, 0);
  const stage2PreferenceTotal =
    data.stage2Preference.personalized + data.stage2Preference.formal;
  const stage2PreferenceSlices = [
    {
      label: 'شخصی‌سازی‌شده',
      value: data.stage2Preference.personalized,
      color: '#7E57C2',
    },
    {
      label: 'رسمی',
      value: data.stage2Preference.formal,
      color: '#3949AB',
    },
  ].filter((slice) => slice.value > 0);

  return (
    <AdminShell active="analytics" title="تحلیل داده‌ها">
      <section id="analytics-report" className="analytics-print-root space-y-6">
        <div className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8 print:bg-white print:text-[#111827] print:shadow-none print:border print:border-[#D0D5DD]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(118,132,255,.38),transparent_28%),radial-gradient(circle_at_85%_100%,rgba(93,76,210,.3),transparent_35%)] print:hidden" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-indigo-200/55 print:text-[#667085]">
                <Sparkles size={14} />
                DATA ANALYTICS
              </div>
              <h2 className="mt-4 text-2xl font-black sm:text-3xl">نمای کلی داده‌های پروژه</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100/55 print:text-[#667085]">
                توزیع امتیازها، روند مشارکت، جمعیت‌شناسی کاربران و عملکرد مرحله دوم در یک داشبورد تحلیلی.
              </p>
            </div>
            <button
              type="button"
              onClick={printAnalyticsReport}
              className="analytics-print-hide inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#273273] shadow-[0_10px_28px_rgba(0,0,0,.18)] transition hover:bg-[#EEF0FF]"
            >
              <Printer size={17} />
              چاپ PDF همه گزارش‌ها
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-2">
          {[
            {
              label: 'کل ارزیابی‌ها',
              value: formatFaNumber(overview.totalEvaluations, { maximumFractionDigits: 0 }),
              hint: `${toFaDigits(overview.totalStage2Evaluations)} ارزیابی مرحله ۲`,
              icon: BarChart3,
              color: 'bg-indigo-50 text-indigo-600',
              accent: 'bg-indigo-500',
            },
            {
              label: 'کاربران',
              value: formatFaNumber(overview.totalParticipants, { maximumFractionDigits: 0 }),
              hint: `${toFaDigits(overview.activeParticipants)} فعال در ارزیابی`,
              icon: Users,
              color: 'bg-emerald-50 text-emerald-600',
              accent: 'bg-emerald-500',
            },
            {
              label: 'میانگین امتیاز',
              value: formatFaNumber(overview.averageRating || null),
              hint: 'از ۵ امتیاز مرحله اول',
              icon: Star,
              color: 'bg-amber-50 text-amber-600',
              accent: 'bg-amber-500',
            },
            {
              label: 'نمونه‌های صوتی',
              value: formatFaNumber(overview.totalSamples, { maximumFractionDigits: 0 }),
              hint: `${toFaDigits(overview.activeSamples)} فعال · ${toFaDigits(overview.totalGenres)} ژانر`,
              icon: Headphones,
              color: 'bg-rose-50 text-rose-600',
              accent: 'bg-rose-500',
            },
          ].map(({ label, value, hint, icon: Icon, color, accent }) => (
            <article
              key={label}
              className="analytics-print-card group relative overflow-hidden rounded-2xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(31,41,55,.08)]"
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
          <ChartCard title="روند ارزیابی‌ها" hint="تعداد ارزیابی‌های ثبت‌شده در ۳۰ روز اخیر" icon={TrendingUp} badge={`${toFaDigits(timelineTotal)} مورد`}>
            <AreaChart points={data.evaluationsTimeline} />
          </ChartCard>

          <ChartCard title="توزیع امتیازها" hint="پراکندگی امتیاز ۱ تا ۵ در ارزیابی‌ها" icon={PieChart} badge={`${toFaDigits(overview.totalEvaluations)} ارزیابی`}>
            {ratingSlices.length ? (
              <DonutChart
                slices={ratingSlices}
                centerValue={formatFaNumber(overview.averageRating || null)}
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
          <ChartCard title="ترکیب جنسیتی کاربران" hint="بر اساس پروفایل تکمیل‌شده" icon={Users} badge={`${toFaDigits(overview.totalParticipants)} کاربر`}>
            {genderSlices.length ? (
              <DonutChart
                slices={genderSlices}
                centerValue={toFaDigits(genderSlices.reduce((sum, s) => sum + s.value, 0))}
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

        <ChartCard title="پوشش نمونه‌ها" hint="تعداد ارزیابی هر نمونه در مرحله ۱" icon={Headphones}>
          <SampleCoverageChart items={data.sampleCoverage} />
        </ChartCard>

        <section className="space-y-6 rounded-4xl border border-[#E7E9EF] bg-[#FBFCFE] p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.18em] text-[#7E57C2]">
                <Crown size={14} />
                STAGE 2 ANALYTICS
              </div>
              <h2 className="mt-2 text-xl font-black text-[#111827]">تحلیل نتایج مرحله دوم</h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[#667085]">
                ترجیح نسخه، اختلاف امتیاز ابعاد، عملکرد گروه‌ها و شخصیت‌های صوتی حاصل از ارزیابی‌ها.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'ارزیابی', value: overview.totalStage2Evaluations },
                { label: 'کاربران', value: overview.stage2Participants },
                { label: 'گروه‌ها', value: overview.totalStage2Groups },
                { label: 'نظرات', value: overview.stage2Comments },
              ].map((item) => (
                <article
                  key={item.label}
                  className="min-w-24 rounded-2xl border border-[#E7E9EF] bg-white px-3 py-3 text-center"
                >
                  <p className="text-[10px] font-bold text-[#98A2B3]">{item.label}</p>
                  <p className="mt-1 text-xl font-black text-[#111827]">{toFaDigits(item.value)}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'میانگین شخصی‌سازی‌شده',
                value: formatFaNumber(overview.averageStage2Premium || null),
                hint: 'از تمام ابعاد نسخه شخصی',
              },
              {
                label: 'میانگین رسمی',
                value: formatFaNumber(overview.averageStage2Free || null),
                hint: 'از تمام ابعاد نسخه رسمی',
              },
              {
                label: 'ترجیح شخصی‌سازی‌شده',
                value: stage2PreferenceTotal
                  ? `${toFaDigits(Math.round((data.stage2Preference.personalized / stage2PreferenceTotal) * 100))}٪`
                  : '—',
                hint: `${toFaDigits(data.stage2Preference.personalized)} از ${toFaDigits(stage2PreferenceTotal)} انتخاب`,
              },
              {
                label: 'کاربران تخصیص‌داده‌شده',
                value: toFaDigits(overview.stage2AssignedParticipants),
                hint: `${toFaDigits(overview.stage2Participants)} نفر حداقل یک ارزیابی دارند`,
              },
            ].map((item) => (
              <article
                key={item.label}
                className="rounded-2xl border border-[#E7E9EF] bg-white px-5 py-4 shadow-[0_8px_30px_rgba(31,41,55,.03)]"
              >
                <p className="text-[11px] font-bold text-[#98A2B3]">{item.label}</p>
                <p className="mt-2 text-2xl font-black text-[#111827]">{item.value}</p>
                <p className="mt-1 text-[10px] font-bold text-[#98A2B3]">{item.hint}</p>
              </article>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="میانگین ابعاد مرحله دوم"
              hint="مقایسه موسیقی، راوی و لحن بین نسخه شخصی‌سازی‌شده و نسخه رسمی"
              icon={Activity}
              badge={overview.totalStage2Evaluations ? `${toFaDigits(overview.totalStage2Evaluations)} ارزیابی` : undefined}
            >
              {overview.totalStage2Evaluations ? (
                <Stage2AspectCompare
                  personalized={data.stage2Comparison.personalized}
                  formal={data.stage2Comparison.formal}
                />
              ) : (
                <EmptyState message="هنوز ارزیابی مرحله دومی ثبت نشده است." />
              )}
            </ChartCard>

            <ChartCard
              title="توزیع ترجیح نسخه"
              hint="کدام نسخه بیشتر به‌عنوان ترجیح نهایی انتخاب شده است"
              icon={PieChart}
              badge={stage2PreferenceTotal ? `${toFaDigits(stage2PreferenceTotal)} انتخاب` : undefined}
            >
              {stage2PreferenceSlices.length ? (
                <div className="space-y-4">
                  <DonutChart
                    slices={stage2PreferenceSlices}
                    centerValue={toFaDigits(stage2PreferenceTotal)}
                    centerLabel="انتخاب"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'امتیاز بالاتر شخصی', value: data.stage2ScoreLeads.premium, color: 'text-[#7E57C2]' },
                      { label: 'مساوی', value: data.stage2ScoreLeads.tie, color: 'text-[#667085]' },
                      { label: 'امتیاز بالاتر رسمی', value: data.stage2ScoreLeads.free, color: 'text-[#3949AB]' },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl bg-[#F8F9FB] px-3 py-3 text-center">
                        <p className={`text-lg font-black ${item.color}`}>{toFaDigits(item.value)}</p>
                        <p className="mt-1 text-[10px] font-bold text-[#98A2B3]">{item.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState message="هنوز ارزیابی مرحله دومی ثبت نشده است." />
              )}
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="روند ارزیابی مرحله دوم"
              hint="تعداد ارزیابی‌های مرحله دوم در ۳۰ روز اخیر"
              icon={TrendingUp}
              badge={`${toFaDigits(stage2TimelineTotal)} مورد`}
            >
              <AreaChart points={data.stage2Timeline} />
            </ChartCard>

            <ChartCard
              title="توزیع امتیاز ابعاد"
              hint="فراوانی امتیاز ۱ تا ۵ برای ابعاد رسمی و شخصی‌سازی‌شده"
              icon={BarChart3}
            >
              <Stage2ScoreDistChart items={data.stage2ScoreDistribution} />
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="مقایسه امتیاز هر بُعد"
              hint="میانگین نسخه رسمی و شخصی‌سازی‌شده، اختلاف آن‌ها، و تعداد دفعات برتری هر نسخه"
              icon={Crown}
            >
              <Stage2AspectDeltas items={data.stage2AspectDeltas} />
            </ChartCard>

            <ChartCard
              title="ترجیح نسخه بر اساس ژانر"
              hint="انتخاب شخصی‌سازی‌شده در برابر رسمی در هر ژانر"
              icon={BookOpen}
            >
              <Stage2GenrePrefChart items={data.stage2ByGenre} />
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="پوشش گروه‌های مرحله دوم"
              hint="تعداد تخصیص و ارزیابی ثبت‌شده برای هر گروه"
              icon={Headphones}
            >
              <Stage2GroupCoverageChart items={data.stage2GroupCoverage} />
            </ChartCard>

            <ChartCard
              title="شخصیت‌های صوتی"
              hint="توزیع شخصیت‌های حاصل از اتمام مرحله دوم"
              icon={Sparkles}
              badge={overview.voiceCharacterCount ? `${toFaDigits(overview.voiceCharacterCount)} کاربر` : undefined}
            >
              <HorizontalBars
                items={data.voiceCharacters.map((item) => ({ label: item.label, count: item.count }))}
                accent="#7E57C2"
              />
            </ChartCard>
          </div>

          <ChartCard
            title="عملکرد گروه‌های مقایسه"
            hint="میانگین امتیاز و سهم ترجیح شخصی‌سازی‌شده در هر گروه"
            icon={Activity}
            badge={data.stage2ByGroup.length ? `${toFaDigits(data.stage2ByGroup.length)} گروه` : undefined}
          >
            <Stage2GroupTable items={data.stage2ByGroup} />
          </ChartCard>
        </section>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-2">
          {[
            { label: 'نظرات متنی مرحله ۱', value: overview.textComments },
            { label: 'نظرات صوتی', value: overview.voiceComments },
            { label: 'راوی‌های فعال', value: overview.activeNarrators },
            { label: 'گروه‌های فعال مرحله ۲', value: overview.activeStage2Groups },
          ].map((item) => (
            <article key={item.label} className="analytics-print-card rounded-2xl border border-[#E7E9EF] bg-white px-5 py-4 shadow-[0_8px_30px_rgba(31,41,55,.04)]">
              <p className="text-[11px] font-bold text-[#98A2B3]">{item.label}</p>
              <p className="mt-2 text-2xl font-black text-[#111827]">{toFaDigits(item.value)}</p>
            </article>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
