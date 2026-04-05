import type { Dataset } from "../types/budget";

const LABELS: Record<Dataset, string> = {
  capital: "Capital Budget",
  expense: "Expense Budget",
  both: "Both Datasets",
};

const COLORS: Record<Dataset, string> = {
  capital: "bg-blue-100 text-blue-700",
  expense: "bg-green-100 text-green-700",
  both: "bg-purple-100 text-purple-700",
};

export default function DatasetBadge({ dataset }: { dataset: Dataset }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${COLORS[dataset]}`}>
      {LABELS[dataset]}
    </span>
  );
}
