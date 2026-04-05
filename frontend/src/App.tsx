import { useEffect, useState } from "react";
import { api } from "./api/client";
import ChatPanel from "./components/ChatPanel";
import PromptSidebar from "./components/PromptSidebar";
import type { StatusData } from "./types/budget";

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  return `$${val.toLocaleString()}`;
}

export default function App() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [injectedPrompt, setInjectedPrompt] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    api.status().then(setStatus).catch(() => {});
  }, []);

  async function handleIngest() {
    setIngesting(true);
    try {
      await api.ingest();
    } finally {
      setIngesting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">NYC Budget Explorer</h1>
          <p className="text-xs text-gray-500">FY2027 Capital & Expense Budget · RAG-powered Q&A</p>
        </div>

        <div className="flex items-center gap-4">
          {status && (
            <div className="hidden sm:flex gap-4 text-xs text-gray-500">
              <span>
                <span className="font-medium text-gray-700">{status.capital_records.toLocaleString()}</span> capital records
              </span>
              <span>
                <span className="font-medium text-gray-700">{status.expense_records.toLocaleString()}</span> expense records
              </span>
              <span>
                <span className="font-medium text-gray-700">{fmtDollar(status.expense_total_adopted)}</span> total expense
              </span>
            </div>
          )}
          <button
            onClick={handleIngest}
            disabled={ingesting}
            className="text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 px-3 py-1.5 rounded-lg font-medium transition-colors"
          >
            {ingesting ? "Ingesting…" : "Ingest Data"}
          </button>
        </div>
      </header>

      {/* Body: sidebar + chat */}
      <div className="flex flex-1 overflow-hidden">
        <PromptSidebar
          onSelectPrompt={setInjectedPrompt}
          disabled={chatLoading}
        />

        <main className="flex-1 flex justify-center px-4 py-6 overflow-hidden">
          <div
            className="w-full max-w-3xl bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col"
            style={{ height: "calc(100vh - 120px)" }}
          >
            <ChatPanel
              injectedPrompt={injectedPrompt}
              onClearInjected={() => setInjectedPrompt(null)}
              onLoadingChange={setChatLoading}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
