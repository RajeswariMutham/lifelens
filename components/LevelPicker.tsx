"use client";

interface LevelPickerProps {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  lowLabel: string;
  highLabel: string;
  colorClass: string;
}

export default function LevelPicker({
  label,
  value,
  onChange,
  lowLabel,
  highLabel,
  colorClass,
}: LevelPickerProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-2">
        {label}
        {value !== null && (
          <span className={`ml-2 text-xs font-semibold px-2 py-0.5 rounded-full ${colorClass}`}>
            {value}/10
          </span>
        )}
      </label>
      <div className="flex gap-1.5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`w-8 h-8 rounded-md text-xs font-semibold transition-all ${
              value === n
                ? "bg-indigo-600 text-white shadow-sm scale-110"
                : "bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-slate-400">{lowLabel}</span>
        <span className="text-xs text-slate-400">{highLabel}</span>
      </div>
    </div>
  );
}
