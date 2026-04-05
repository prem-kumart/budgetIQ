import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { VizPayload } from "../../types/budget";

const SERIES_COLORS = ["#1d6fa8", "#2a8a6e", "#c45c2a", "#7c4fa0"];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  return `$${val.toLocaleString()}`;
}

export default function GroupedBarViz({ viz }: { viz: VizPayload }) {
  const series = viz.series ?? [];
  const n = viz.data.length;
  const height = Math.max(320, Math.min(500, 240 + n * 14));
  const labelInterval = n > 10 ? 1 : 0;

  return (
    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-semibold text-gray-800 mb-3">{viz.title}</p>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={viz.data} margin={{ top: 8, right: 24, left: 64, bottom: 72 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#6b7280" }}
            angle={-40}
            textAnchor="end"
            interval={labelInterval}
          />
          <YAxis tickFormatter={fmtDollar} tick={{ fontSize: 11, fill: "#6b7280" }} width={60} />
          <Tooltip formatter={(val: number) => fmtDollar(val)} contentStyle={{ fontSize: 13 }} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={10} />
          {series.map((key, i) => (
            <Bar
              key={key}
              dataKey={key}
              fill={SERIES_COLORS[i % SERIES_COLORS.length]}
              radius={[3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
