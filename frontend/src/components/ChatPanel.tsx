import { useState, useRef, useEffect } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { api } from "../api/client";
import MessageBubble from "./MessageBubble";
import type { Dataset, Message } from "../types/budget";

const SUGGESTED: Record<Dataset, string[]> = {
  capital: [
    "Which agency has the largest capital budget for FY2027?",
    "Show me all projects funded by federal money",
    "Capital investment across fiscal years for top agencies",
    "What is the funding source breakdown for capital projects?",
    "Which agencies have 4-year capital plans over $100 million?",
  ],
  expense: [
    "Top 10 agencies by adopted expense budget",
    "What is the object class breakdown for the expense budget?",
    "Personal service vs other than personal service spending split",
    "How much does the NYPD spend by object class?",
    "What does the Department of Education spend on contractual services?",
  ],
  both: [
    "Compare capital and operating investment in transportation",
    "Which agencies appear in both capital and expense budgets?",
  ],
};

interface Props {
  injectedPrompt?: string | null;
  onClearInjected?: () => void;
  onLoadingChange?: (loading: boolean) => void;
}

export default function ChatPanel({ injectedPrompt, onClearInjected, onLoadingChange }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [dataset, setDataset] = useState<Dataset>("expense");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Fire injected prompts from the sidebar
  useEffect(() => {
    if (injectedPrompt) {
      sendMessage(injectedPrompt);
      onClearInjected?.();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [injectedPrompt]);

  async function sendMessage(question: string) {
    if (!question.trim() || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    onLoadingChange?.(true);

    try {
      const res = await api.ask(question, dataset);
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: res.answer,
        sources: res.sources,
        viz: res.viz,
        dataset: res.dataset_used,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Failed to get a response. Make sure the backend is running.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
      onLoadingChange?.(false);
    }
  }

  async function exportPDF() {
    if (!messagesRef.current || messages.length === 0) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(messagesRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW;
      const imgH = (canvas.height * imgW) / canvas.width;
      let y = 0;
      while (y < imgH) {
        if (y > 0) pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, -y, imgW, imgH);
        y += pageH;
      }
      const timestamp = new Date().toISOString().slice(0, 16).replace("T", "_").replace(":", "-");
      pdf.save(`nyc-budget-chat-${timestamp}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Dataset selector */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 bg-white">
        <div className="flex gap-2">
          {(["capital", "expense", "both"] as Dataset[]).map((d) => (
            <button
              key={d}
              onClick={() => setDataset(d)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                dataset === d
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {d === "capital" ? "Capital" : d === "expense" ? "Expense" : "Both"}
            </button>
          ))}
        </div>
        {messages.length > 0 && (
          <button
            onClick={exportPDF}
            disabled={exporting}
            className="flex items-center gap-1.5 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 px-3 py-1.5 rounded-lg font-medium transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            {exporting ? "Exporting…" : "Export PDF"}
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={messagesRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-400 text-center mt-8">
              Ask a question about the NYC FY2027 budget
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {SUGGESTED[dataset].map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1.5 text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {loading && (
          <div className="flex gap-1 px-4 py-3">
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 px-4 py-3 border-t border-gray-100 bg-white"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about the NYC budget..."
          disabled={loading}
          className="flex-1 text-sm border border-gray-200 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm px-4 py-2 rounded-xl font-medium transition-colors"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
