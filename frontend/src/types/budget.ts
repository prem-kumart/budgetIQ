export type Dataset = "capital" | "expense" | "both";

export interface VizDataPoint {
  name: string;
  value?: number;
  [key: string]: string | number | undefined; // dynamic series keys for grouped_bar
}

export interface VizPayload {
  viz_type: "bar" | "pie" | "grouped_bar";
  title: string;
  unit: "dollars" | "count";
  data: VizDataPoint[];
  x_label?: string;
  y_label?: string;
  series?: string[]; // only for grouped_bar
}

export interface SourceRecord {
  text: string;
  metadata: Record<string, string | number>;
  score: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceRecord[];
  viz?: VizPayload | null;
  dataset?: Dataset;
  timestamp: Date;
}

export interface StatusData {
  capital_records: number;
  expense_records: number;
  capital_agencies: number;
  expense_agencies: number;
  capital_total_fy1: number;
  expense_total_adopted: number;
}

export interface AskResponse {
  answer: string;
  sources: SourceRecord[];
  viz: VizPayload | null;
  dataset_used: Dataset;
}
