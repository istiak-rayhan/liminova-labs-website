"use client";

import { useState } from "react";
import { taka } from "@/lib/finance";

export type ChartPoint = { key: string; label: string; value: number };

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** A round top value that splits evenly into halves. */
function niceMax(value: number, whole: boolean) {
  if (value <= 0) return whole ? 2 : 1000;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 5, 6, 8, 10].find((item) => item * power >= value) ?? 10;
  const top = step * power;
  return whole ? Math.max(2, Math.ceil(top / 2) * 2) : top;
}

/** One series over time. Every column shows its value on hover, tap or keyboard focus. */
export default function ColumnChart({
  title,
  hint,
  points,
  unit,
  action,
}: {
  title: string;
  hint?: string;
  points: ChartPoint[];
  unit: "taka" | "count";
  action?: React.ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const show = (value: number) => (unit === "taka" ? taka(value) : String(value));
  const tick = (value: number) =>
    unit === "taka" ? `৳${compact.format(value)}` : String(value);
  const max = niceMax(Math.max(0, ...points.map((point) => point.value)), unit === "count");
  const every = Math.ceil(points.length / 12);
  const empty = points.every((point) => point.value === 0);
  const picked = active === null ? null : points[active];

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{title}</h2>
          {hint ? <p className="mt-1 text-[0.95rem] text-slate-600">{hint}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {action}
          <button
            type="button"
            aria-pressed={table}
            onClick={() => setTable(!table)}
            className="inline-flex h-9 items-center rounded-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-ink hover:bg-slate-50"
          >
            {table ? "Show chart" : "Show table"}
          </button>
        </div>
      </div>

      {table ? (
        <table className="mt-5 w-full text-[0.95rem]">
          <tbody>
            {[...points].reverse().map((point) => (
              <tr key={point.key} className="border-t border-slate-100">
                <th scope="row" className="py-2 text-left font-normal text-slate-700">
                  {point.label}
                </th>
                <td className="py-2 text-right font-medium tabular-nums text-ink">
                  {show(point.value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : empty ? (
        <p className="mt-5 text-[0.95rem] text-slate-600">Nothing recorded in this period.</p>
      ) : (
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-3">
          <div
            aria-hidden="true"
            className="flex h-52 flex-col justify-between text-right text-[0.8125rem] leading-none tabular-nums text-slate-500"
          >
            {[max, max / 2, 0].map((value) => (
              <span key={value} className="-my-1.5">
                {tick(value)}
              </span>
            ))}
          </div>
          <div className="relative h-52" onPointerLeave={() => setActive(null)}>
            <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
              <span className="border-t border-slate-100" />
              <span className="border-t border-slate-100" />
              <span className="border-t border-slate-300" />
            </div>
            <div className="absolute inset-0 flex items-end">
              {points.map((point, index) => (
                <button
                  key={point.key}
                  type="button"
                  aria-label={`${point.label}: ${show(point.value)}`}
                  onPointerEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(index)}
                  className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center rounded-md px-px outline-none focus-visible:bg-slate-100"
                >
                  <span
                    className={`w-full max-w-7 rounded-t transition-colors ${
                      active === null || active === index ? "bg-brand" : "bg-emerald-700/45"
                    }`}
                    style={{
                      height: `${(point.value / max) * 100}%`,
                      minHeight: point.value > 0 ? 3 : 0,
                    }}
                  />
                </button>
              ))}
            </div>
            {picked && active !== null ? (
              <p
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-sm text-white shadow-lg"
                style={{
                  left: `${((active + 0.5) / points.length) * 100}%`,
                  transform: `translateX(-${Math.round(((active + 0.5) / points.length) * 100)}%)`,
                }}
              >
                <span className="font-semibold tabular-nums">{show(picked.value)}</span>{" "}
                <span className="text-slate-300">{picked.label}</span>
              </p>
            ) : null}
          </div>
          <div aria-hidden="true" className="col-start-2 mt-2 flex text-[0.8125rem] text-slate-600">
            {points.map((point, index) => (
              <span key={point.key} className="flex min-w-0 flex-1 justify-center">
                {(points.length - 1 - index) % every === 0 ? (
                  <span className="whitespace-nowrap">
                    {point.label.replace(/ (\d{2})(\d{2})$/, points.length > 6 ? "" : " $1$2")}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
