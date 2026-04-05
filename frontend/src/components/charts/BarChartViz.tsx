import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { VizPayload } from "../../types/budget";

const COLORS = [
  "#1d6fa8", "#2a8a6e", "#c45c2a", "#7c4fa0", "#b8860b",
  "#2e86ab", "#e05c4b", "#4a9e6b", "#8b6bb1", "#d4804a",
];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

export default function BarChartViz({ viz }: { viz: VizPayload }) {
  const n = viz.data.length;
  // More bars need more height and skip every other label when crowded
  const height = Math.max(300, Math.min(480, 220 + n * 12));
  const labelInterval = n > 12 ? 1 : 0;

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
          <YAxis
            tickFormatter={fmtDollar}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            width={60}
            label={
              viz.y_label
                ? { value: viz.y_label, angle: -90, position: "insideLeft", offset: -48, fontSize: 11, fill: "#9ca3af" }
                : undefined
            }
          />
          <Tooltip
            formatter={(val: number) => [fmtDollar(val), viz.y_label || "Amount"]}
            labelStyle={{ fontWeight: 600 }}
            contentStyle={{ fontSize: 13 }}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {viz.data.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
