import axios from "axios";
import type { AskResponse, StatusData, Dataset } from "../types/budget";

const BASE = "http://localhost:8000";

export const api = {
  ask: async (question: string, dataset: Dataset): Promise<AskResponse> => {
    const { data } = await axios.post(`${BASE}/api/ask`, { question, dataset });
    return data;
  },
  status: async (): Promise<StatusData> => {
    const { data } = await axios.get(`${BASE}/api/status`);
    return data;
  },
  ingest: async () => {
    const { data } = await axios.post(`${BASE}/api/ingest`);
    return data;
  },
  agencies: async (dataset: Dataset) => {
    const { data } = await axios.get(`${BASE}/api/agencies?dataset=${dataset}`);
    return data.agencies as string[];
  },
};
