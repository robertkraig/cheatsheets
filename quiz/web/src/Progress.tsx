import type { Language, Question } from "./api";

export type Mark = Record<Language, boolean>;

export const LANGUAGES = ["typescript", "python"] as const;
export const NAMES: Record<Language, string> = { typescript: "TypeScript", python: "Python" };
export const bothRight = (mark: Mark) => mark.typescript && mark.python;

interface Props {
  questions: Question[];
  /** Which languages were right for each answered question, in order. */
  marks: Mark[];
}

export function Tally({ questions, marks, current }: Props & { current?: number }) {
  const score = marks.filter(bothRight).length;
  return (
    <div className="tally">
      <strong>Score: {score} / {marks.length}</strong>
      <span className="good-text">✓ {score} right</span>
      <span className="bad-text">✗ {marks.length - score} missed</span>
      <span className="marks" aria-hidden="true">
        {questions.map((q, i) => {
          const mark = marks[i];
          if (!mark) return <span key={q.id} className={i === current ? "current" : ""}>{i + 1}</span>;
          const right = bothRight(mark);
          return <span key={q.id} className={right ? "right" : "wrong"}>{right ? "✓" : "✗"}</span>;
        })}
      </span>
    </div>
  );
}

/** Results per language, then the weak and strong subjects. */
export function Subjects({ questions, marks }: Props) {
  const answered = marks.map((mark, i) => ({ mark, q: questions[i] }));
  const weak = answered.filter(({ mark }) => !bothRight(mark));
  const strong = answered.filter(({ mark }) => bothRight(mark));
  return (
    <>
      <ul className="subjects">
        {LANGUAGES.map((l) => {
          const right = marks.filter((mark) => mark[l]).length;
          const good = right / marks.length >= 0.8;
          return (
            <li key={l}>
              <strong>{NAMES[l]}: {right} of {marks.length}</strong>
              <span className={good ? "good-text" : "bad-text"}>{good ? "doing well" : "needs more practice"}</span>
            </li>
          );
        })}
      </ul>
      {weak.length > 0 && (
        <>
          <h2 className="bad-text">Needs more practice ({weak.length})</h2>
          <ul className="subjects">
            {weak.map(({ mark, q }) => (
              <li key={q.id}>
                {LANGUAGES.map((l) => (
                  <span key={l} className={`tag ${mark[l] ? "good-text" : "bad-text"}`}>
                    {mark[l] ? "strong" : "weak"} ({NAMES[l]})
                  </span>
                ))}
                <strong>{q.subject}</strong>
                {q.help.map((h) => (
                  <a key={h.slug} href={`/cheatsheet#${h.slug}`} target="_blank">{h.title.replaceAll("`", "")}</a>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
      {strong.length > 0 && (
        <>
          <h2 className="good-text">Strong understanding ({strong.length})</h2>
          <ul className="subjects">
            {strong.map(({ q }) => (
              <li key={q.id}><span className="tag good-text">strong (both)</span> {q.subject}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
