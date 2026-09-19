'use client';

import { useEffect, useState } from 'react';
import SelectInput from '@/components/SelectInput';
import { FALLBACK_GENRES, GENDER_OPTIONS } from '@/lib/profile';

export type ProfileFormValues = {
  age: string;
  audiobooksListened: string;
  favoriteGenre: string;
  gender: string;
};

const inputClass =
  'h-13 w-full rounded-xl border border-[#E3E6EC] bg-white px-4 text-[#1F2937] outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/8';

export default function ProfileFields({
  values,
  onChange,
  required = false,
}: {
  values: ProfileFormValues;
  onChange: (next: ProfileFormValues) => void;
  required?: boolean;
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
          سن
        </label>
        <input
          id="age"
          type="number"
          inputMode="numeric"
          min={10}
          max={99}
          required={required}
          value={values.age}
          onChange={(e) => update('age', e.target.value)}
          placeholder="مثلاً ۲۸"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="audiobooksListened" className="mb-2 block text-sm font-bold text-[#263044]">
          حدودا چند کتاب صوتی تا به‌ حال گوش داده‌اید؟
        </label>
        <input
          id="audiobooksListened"
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          required={required}
          value={values.audiobooksListened}
          onChange={(e) => update('audiobooksListened', e.target.value)}
          placeholder="مثلاً ۱۲"
          className={inputClass}
        />
      </div>

      <div>
        <SelectInput
          id="favoriteGenre"
          label="ژانر مورد علاقه"
          required={required}
          value={values.favoriteGenre}
          onChange={(e) => update('favoriteGenre', e.target.value)}
        >
          <option value="">انتخاب کنید</option>
          {genres.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </SelectInput>
      </div>

      <div>
        <SelectInput
          id="gender"
          label="جنسیت"
          required={required}
          value={values.gender}
          onChange={(e) => update('gender', e.target.value)}
        >
          <option value="">انتخاب کنید</option>
          {GENDER_OPTIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SelectInput>
      </div>
    </div>
  );
}
