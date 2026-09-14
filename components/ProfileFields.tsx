'use client';

import { useEffect, useState } from 'react';
import { FALLBACK_GENRES, GENDER_OPTIONS } from '@/lib/profile';

export type ProfileFormValues = {
  age: string;
  audiobooksListened: string;
  favoriteGenre: string;
  gender: string;
};

const selectClass =
  'h-13 w-full rounded-xl border border-[#E3E6EC] bg-white px-4 text-[#1F2937] outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/8';

export default function ProfileFields({
  values,
  onChange,
}: {
  values: ProfileFormValues;
  onChange: (next: ProfileFormValues) => void;
}) {
  const [genres, setGenres] = useState<string[]>(FALLBACK_GENRES);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/genres');
        if (!res.ok) return;
        const data = (await res.json()) as { genres?: { name: string }[] };
        const names = (data.genres || []).map((item) => item.name).filter(Boolean);
        if (names.length > 0) {
          setGenres(names.includes('سایر') ? names : [...names, 'سایر']);
        }
      } catch {
        // Keep the fallback list.
      }
    })();
  }, []);

  function update<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
      <div>
        <label htmlFor="age" className="mb-2 block text-sm font-bold text-[#263044]">
          سن<span className="mr-1 text-red-500">*</span>
        </label>
        <input
          id="age"
          type="number"
          inputMode="numeric"
          min={10}
          max={99}
          required
          value={values.age}
          onChange={(e) => update('age', e.target.value)}
          placeholder="مثلاً ۲۸"
          className={selectClass}
        />
      </div>

      <div>
        <label htmlFor="audiobooksListened" className="mb-2 block text-sm font-bold text-[#263044]">
           حدودا چند کتاب صوتی تا به‌ حال گوش داده‌اید؟
          <span className="mr-1 text-red-500">*</span>
        </label>
        <input
          id="audiobooksListened"
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          required
          value={values.audiobooksListened}
          onChange={(e) => update('audiobooksListened', e.target.value)}
          placeholder="مثلاً ۱۲"
          className={selectClass}
        />
      </div>

      <div>
        <label htmlFor="favoriteGenre" className="mb-2 block text-sm font-bold text-[#263044]">
          ژانر مورد علاقه
          <span className="mr-1 text-red-500">*</span>
        </label>
        <select
          id="favoriteGenre"
          required
          value={values.favoriteGenre}
          onChange={(e) => update('favoriteGenre', e.target.value)}
          className={selectClass}
        >
          <option value="">انتخاب کنید</option>
          {genres.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="gender" className="mb-2 block text-sm font-bold text-[#263044]">
          جنسیت
          <span className="mr-1 text-red-500">*</span>
        </label>
        <select
          id="gender"
          required
          value={values.gender}
          onChange={(e) => update('gender', e.target.value)}
          className={selectClass}
        >
          <option value="">انتخاب کنید</option>
          {GENDER_OPTIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
