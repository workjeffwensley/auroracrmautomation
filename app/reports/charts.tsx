"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyPerformance } from "../../src/lib/reports-data";

function tooltipStyle() {
  return {
    background: "rgba(10,10,25,0.9)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "0.75rem",
    color: "#e8eaf6",
  } as const;
}

export function RevenueChart({
  data,
}: {
  data: MonthlyPerformance[];
}) {
  const formatted = data.map((d) => ({
    ...d,
    label: new Date(`${d.month}-01`).toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
    }),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="repRevenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.6} />
              <stop offset="50%" stopColor="#2dd4bf" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "rgba(232,234,246,0.6)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "rgba(232,234,246,0.6)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={60}
            tickFormatter={(v: number) =>
              v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
            }
          />
          <Tooltip
            contentStyle={tooltipStyle()}
            formatter={((value: unknown) => [
              `$${Number(value ?? 0).toLocaleString()}`,
              "Revenue",
            ]) as never}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="url(#repRevenueGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyDealsChart({
  data,
}: {
  data: MonthlyPerformance[];
}) {
  const formatted = data.map((d) => ({
    ...d,
    label: new Date(`${d.month}-01`).toLocaleDateString("en-US", {
      month: "short",
    }),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "rgba(232,234,246,0.6)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "rgba(232,234,246,0.6)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={40}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={tooltipStyle()}
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
          />
          <Bar dataKey="leadsCreated" name="Leads created" fill="#7c3aed" radius={[4, 4, 0, 0]} />
          <Bar dataKey="deals" name="Deals won" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ConversionBySourceChart({
  data,
}: {
  data: { source: string; rate: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 20, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fill: "rgba(232,234,246,0.6)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="source"
            tick={{ fill: "rgba(232,234,246,0.7)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={90}
          />
          <Tooltip
            contentStyle={tooltipStyle()}
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            formatter={((value: unknown) => [`${value}%`, "Conversion"]) as never}
          />
          <Bar dataKey="rate" fill="#38bdf8" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
