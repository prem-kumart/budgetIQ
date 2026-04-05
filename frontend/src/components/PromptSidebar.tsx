import { useState } from "react";

interface PromptSection {
  label: string;
  tag: "expense" | "capital" | "both";
  prompts: string[];
}

const SECTIONS: PromptSection[] = [
  {
    label: "Top Agency Spending",
    tag: "expense",
    prompts: [
      "Top 10 agencies by adopted expense budget",
      "Which agency has the highest personal service (payroll) spending?",
      "Compare NYPD, FDNY, and Department of Education total budgets",
    ],
  },
  {
    label: "NYPD & Public Safety",
    tag: "expense",
    prompts: [
      "How much does the NYPD spend by object class?",
      "Show NYPD spending on holiday pay and overtime",
      "What are the NYPD's top budget codes by spending?",
    ],
  },
  {
    label: "Spending Breakdown",
    tag: "expense",
    prompts: [
      "Personal service vs other than personal service spending split",
      "What is the object class breakdown for the expense budget?",
      "What does the city spend on contractual services citywide?",
    ],
  },
  {
    label: "Agency Deep Dives",
    tag: "expense",
    prompts: [
      "What does the Department of Education spend on contractual services?",
      "Housing Preservation and Development budget by object class",
      "Mayoralty office spending by unit appropriation",
    ],
  },
  {
    label: "Top Capital Projects",
    tag: "capital",
    prompts: [
      "Which agency has the largest capital budget for FY2027?",
      "Top 10 capital budget lines by FY2027 spending",
      "Capital investment across all 4 fiscal years for the top 5 agencies",
    ],
  },
  {
    label: "Infrastructure",
    tag: "capital",
    prompts: [
      "Show all bridge rehabilitation and reconstruction projects",
      "What is the city spending on court facility improvements?",
      "Correction facility construction and equipment spending",
    ],
  },
  {
    label: "Funding Sources",
    tag: "capital",
    prompts: [
      "What is the funding source breakdown for capital projects?",
      "Show all projects funded by federal money",
      "City-funded vs state-funded capital projects by agency",
    ],
  },
  {
    label: "Education & Social Services",
    tag: "capital",
    prompts: [
      "How much is the city investing in school buildings over the next 4 years?",
      "Department for the Aging capital project investments",
      "Children's Services capital construction projects",
    ],
  },
  {
    label: "Cross-Dataset",
    tag: "both",
    prompts: [
      "Compare capital and operating investment in transportation",
      "Which agencies appear in both capital and expense budgets?",
      "Which agencies have 4-year capital plans over $100 million?",
    ],
  },
];

const TAG_STYLES: Record<PromptSection["tag"], string> = {
  expense: "bg-blue-50 text-blue-700 border border-blue-200",
  capital: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  both: "bg-violet-50 text-violet-700 border border-violet-200",
};

const TAG_LABELS: Record<PromptSection["tag"], string> = {
  expense: "Expense",
  capital: "Capital",
  both: "Both",
};

interface Props {
  onSelectPrompt: (q: string) => void;
  disabled?: boolean;
}

export default function PromptSidebar({ onSelectPrompt, disabled }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    Object.fromEntries(SECTIONS.map((s) => [s.label, true]))
  );

  function toggleSection(label: string) {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-4 px-2 bg-white border-r border-gray-200 w-10 shrink-0">
        <button
          onClick={() => setCollapsed(false)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
          title="Expand prompt library"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
        </button>
        <div className="mt-4 flex flex-col gap-2">
          {(["expense", "capital", "both"] as const).map((t) => (
            <span key={t} className={`text-[9px] font-semibold px-1 py-0.5 rounded ${TAG_STYLES[t]}`}>
              {TAG_LABELS[t][0]}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-white border-r border-gray-200 w-64 shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-100">
        <span className="text-xs font-semibold text-gray-700 tracking-wide uppercase">Prompt Library</span>
        <button
          onClick={() => setCollapsed(true)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
          title="Collapse"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      {/* Legend */}
      <div className="flex gap-1.5 px-3 py-2 border-b border-gray-100">
        {(["expense", "capital", "both"] as const).map((t) => (
          <span key={t} className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${TAG_STYLES[t]}`}>
            {TAG_LABELS[t]}
          </span>
        ))}
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto">
        {SECTIONS.map((section) => (
          <div key={section.label} className="border-b border-gray-50">
            <button
              onClick={() => toggleSection(section.label)}
              className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${TAG_STYLES[section.tag]}`}>
                  {TAG_LABELS[section.tag]}
                </span>
                <span className="text-xs font-medium text-gray-700 truncate">{section.label}</span>
              </div>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${openSections[section.label] ? "rotate-180" : ""}`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {openSections[section.label] && (
              <div className="pb-1">
                {section.prompts.map((q) => (
                  <button
                    key={q}
                    onClick={() => !disabled && onSelectPrompt(q)}
                    disabled={disabled}
                    className="w-full text-left px-3 py-2 text-xs text-gray-600 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors leading-snug"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
