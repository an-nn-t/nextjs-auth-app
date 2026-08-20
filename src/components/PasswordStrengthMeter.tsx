"use client";

import { evaluatePasswordStrength } from "@/lib/passwordStrength";

const BAR_COLORS = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-lime-500", "bg-green-600"];
const TEXT_COLORS = [
  "text-red-600",
  "text-red-600",
  "text-amber-600",
  "text-lime-600",
  "text-green-700",
];

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const { score, label } = evaluatePasswordStrength(password);

  return (
    <div className="mt-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i < score ? BAR_COLORS[score] : "bg-zinc-200 dark:bg-zinc-700"
            }`}
          />
        ))}
      </div>
      <p className={`mt-1 text-xs ${TEXT_COLORS[score]}`}>強度: {label}</p>
    </div>
  );
}
