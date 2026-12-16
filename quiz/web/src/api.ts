export type Language = "typescript" | "python";

export interface Choice { id: string; code: string }
export interface HelpLink { slug: string; title: string }
export interface Topic { name: string; count: number }
export interface Section extends HelpLink { level: number; markdown: string }

export interface Question {
  id: string;
  topic: string;
  subject: string;
  prompt: string;
  typescript: Choice[];
  python: Choice[];
  help: HelpLink[];
}

export interface Result {
  point: number;
  correct: Record<Language, string>;
  explanation: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

export const getTopics = () => request<Topic[]>("/api/topics");

let sheet: Promise<Section[]> | undefined;

/** The whole cheat sheet, fetched once and retried after a failure. */
export const getCheatsheet = () =>
  (sheet ??= request<Section[]>("/api/cheatsheet").catch((e) => {
    sheet = undefined;
    throw e;
  }));

export function getQuestions(count: number, topic: string) {
  const params = new URLSearchParams({ count: String(count) });
  if (topic) params.set("topic", topic);
  return request<Question[]>(`/api/questions?${params}`);
}

export const submitAnswer = (question_id: string, picks: Record<Language, string>) =>
  request<Result>("/api/answers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question_id, ...picks }),
  });
