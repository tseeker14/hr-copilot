export interface Source {
  source: string;
  text: string;
  chunk_id: number;
  score: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  timestamp: number;
  isTyping?: boolean;
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
  done: boolean;
}
