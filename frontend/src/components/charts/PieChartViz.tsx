import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { VizPayload } from "../../types/budget";

const COLORS = [
  "#1d6fa8", "#2a8a6e", "#c45c2a", "#7c4fa0",
  "#b8860b", "#2e86ab", "#e05c4b", "#4a9e6b",
];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

export default function PieChartViz({ viz }: { viz: VizPayload }) {
  const total = viz.data.reduce((s: number, d: any) => s + d.value, 0);
  // For many slices, show percent only inside label; skip label if slice < 2%
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value }: any) => {
    const pct = value / total;
    if (pct < 0.02) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
        {`${(pct * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-semibold text-gray-800 mb-3">{viz.title}</p>
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={viz.data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="45%"
            innerRadius={60}
            outerRadius={110}
            labelLine={false}
            label={renderLabel}
          >
            {viz.data.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val: number, name: string) => [fmtDollar(val), name]}
            contentStyle={{ fontSize: 13 }}
          />
          <Legend
            layout="horizontal"
            verticalAlign="bottom"
            align="center"
            iconType="circle"
            iconSize={10}
            formatter={(v) => (
              <span style={{ fontSize: 12, color: "#374151" }}>{v}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
