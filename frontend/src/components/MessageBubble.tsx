import ChartRouter from "./charts/ChartRouter";
import SourceCards from "./SourceCards";
import DatasetBadge from "./DatasetBadge";
import type { Message } from "../types/budget";

export default function MessageBubble({ msg }: { msg: Message }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-blue-600 text-white px-4 py-2 rounded-2xl rounded-tr-sm max-w-xl text-sm">
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 max-w-2xl">
      <div className="bg-gray-50 border border-gray-200 px-4 py-3 rounded-2xl rounded-tl-sm text-sm text-gray-800 leading-relaxed">
        {msg.content}
      </div>

      {msg.viz && <ChartRouter viz={msg.viz} />}

      {msg.dataset && (
        <div className="flex items-center gap-2">
          <DatasetBadge dataset={msg.dataset} />
        </div>
      )}

      {msg.sources && msg.sources.length > 0 && (
        <SourceCards sources={msg.sources} />
      )}
    </div>
  );
}
