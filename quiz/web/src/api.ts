import { z } from "zod";

// Checked against every response. Keep in step with app/schemas.py.
const Topic = z.object({ name: z.string(), count: z.number().int() });
const Choice = z.object({ id: z.string(), code: z.string() });
const HelpLink = z.object({ slug: z.string(), title: z.string() });
const Section = HelpLink.extend({ level: z.number().int(), markdown: z.string() });
const ChoiceIds = z.object({ typescript: z.string(), python: z.string() });

const Question = z.object({
  id: z.string(),
  topic: z.string(),
  subject: z.string(),
  prompt: z.string(),
  typescript: z.array(Choice),
  python: z.array(Choice),
  help: z.array(HelpLink),
});

const Result = z.object({
  point: z.number().int(),
  correct: ChoiceIds,
  explanation: z.string(),
});

export type Topic = z.infer<typeof Topic>;
export type HelpLink = z.infer<typeof HelpLink>;
export type Section = z.infer<typeof Section>;
export type Question = z.infer<typeof Question>;
export type Result = z.infer<typeof Result>;
export type ChoiceIds = z.infer<typeof ChoiceIds>;
export type Language = keyof ChoiceIds;

/** Fetches JSON and checks its shape. Errors carry a message fit to show on the page. */
async function request<T>(schema: z.ZodType<T>, url: string, init?: RequestInit): Promise<T> {
  let body: unknown;
  try {
    const response = await fetch(url, init);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    body = await response.json();
  } catch (cause) {
    throw new Error("Couldn't get an answer from the quiz server. Check that it's running, then try again.", { cause });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    console.error(`Unexpected data from ${url}\n${z.prettifyError(parsed.error)}`);
    throw new Error("The server sent data this page doesn't understand. The browser console has the details.");
  }
  return parsed.data;
}

export const getTopics = () => request(z.array(Topic), "/api/topics");

let sheet: Promise<Section[]> | undefined;

/** The whole cheat sheet, fetched once and retried after a failure. */
export const getCheatsheet = () =>
  (sheet ??= request(z.array(Section), "/api/cheatsheet").catch((e) => {
    sheet = undefined;
    throw e;
  }));

export function getQuestions(count: number, topic: string) {
  const params = new URLSearchParams({ count: String(count) });
  if (topic) params.set("topic", topic);
  return request(z.array(Question), `/api/questions?${params}`);
}

export const submitAnswer = (question_id: string, picks: ChoiceIds) =>
  request(Result, "/api/answers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question_id, ...picks }),
  });
