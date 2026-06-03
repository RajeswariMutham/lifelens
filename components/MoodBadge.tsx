interface MoodBadgeProps {
  value: number | null;
}

function getColor(value: number): string {
  if (value <= 3) return "bg-red-100 text-red-700";
  if (value <= 6) return "bg-yellow-100 text-yellow-700";
  return "bg-green-100 text-green-700";
}

export default function MoodBadge({ value }: MoodBadgeProps) {
  if (value === null) return <span className="text-slate-400 text-sm">—</span>;
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getColor(value)}`}>
      {value}
    </span>
  );
}
