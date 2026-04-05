import { useState } from "react";
import type { SourceRecord } from "../types/budget";

export default function SourceCards({ sources }: { sources: SourceRecord[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-1">
      <button
        onClick={() => setOpen((v) => !v)}
        className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
      >
        <span>{open ? "▾" : "▸"}</span>
        {sources.length} source{sources.length !== 1 ? "s" : ""} retrieved
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {sources.map((src, i) => (
            <div key={i} className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-500">
                  {src.metadata.dataset === "capital" ? "Capital" : "Expense"} •{" "}
                  {src.metadata.agency_name as string}
                </span>
                <span className="text-gray-400">score: {src.score}</span>
              </div>
              <p className="text-gray-600 leading-relaxed">{src.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
