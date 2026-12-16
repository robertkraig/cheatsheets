import { useState } from "react";
import { submitAnswer, type Language, type Question, type Result } from "./api";
import { HelpPanel } from "./HelpPanel";
import { Code, Inline } from "./highlight";
import { bothRight, LANGUAGES, NAMES, type Mark } from "./Progress";

type Picks = Record<Language, string>;

/** Names what went well before what needs work. */
function feedback(mark: Mark) {
  if (bothRight(mark)) return "Nice, you got both: +1 point";
  if (mark.typescript) return "You've got the TypeScript. The Python needs another look.";
  if (mark.python) return "You've got the Python. The TypeScript needs another look.";
  return "Neither one this time. Compare the answers below.";
}

const markOf = (picks: Picks, { correct }: Result): Mark => ({
  typescript: picks.typescript === correct.typescript,
  python: picks.python === correct.python,
});

/** One question: TypeScript choices, then Python choices, then the review. */
export function QuestionCard({ question, isLast, onAnswered, onNext }: {
  question: Question;
  isLast: boolean;
  onAnswered: (mark: Mark) => void;
  onNext: () => void;
}) {
  const [language, setLanguage] = useState<Language>("typescript");
  const [picks, setPicks] = useState<Picks>({ typescript: "", python: "" });
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      const graded = await submitAnswer(question.id, picks);
      setResult(graded);
      onAnswered(markOf(picks, graded));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1><Inline text={question.prompt} /></h1>
      {failed && (
        <p role="alert" className="bad-text">
          Couldn't reach the quiz server. Check that it's running, then try again.
        </p>
      )}
      {result ? (
        <>
          <Review question={question} picks={picks} result={result} />
          <button className="primary" onClick={onNext}>{isLast ? "See results" : "Next question"}</button>
        </>
      ) : (
        <>
          <fieldset disabled={busy}>
            <legend>Step {language === "typescript" ? 1 : 2} of 2: {NAMES[language]}</legend>
            {question[language].map((choice) => (
              <label key={choice.id} className="choice">
                <input
                  type="radio"
                  name={`${question.id}-${language}`}
                  checked={picks[language] === choice.id}
                  onChange={() => setPicks({ ...picks, [language]: choice.id })}
                />
                <Code source={choice.code} language={language} />
              </label>
            ))}
          </fieldset>
          {language === "typescript" ? (
            <button className="primary" disabled={!picks.typescript} onClick={() => setLanguage("python")}>
              Next: Python
            </button>
          ) : (
            <>
              <button className="primary" disabled={!picks.python || busy} onClick={submit}>Check answers</button>{" "}
              <button disabled={busy} onClick={() => setLanguage("typescript")}>Back</button>
            </>
          )}
        </>
      )}
      <HelpPanel links={question.help} />
    </>
  );
}

function Review({ question, picks, result }: { question: Question; picks: Picks; result: Result }) {
  const mark = markOf(picks, result);
  const source = (l: Language, id: string) => question[l].find((c) => c.id === id)!.code;
  return (
    <>
      <p role="status" className={bothRight(mark) ? "good-text" : "bad-text"}>
        <strong>{feedback(mark)}</strong>
      </p>
      <div className="columns">
        {LANGUAGES.map((l) => (
          <section key={l}>
            <h2>{NAMES[l]} {mark[l] ? "✓" : "✗"}</h2>
            {!mark[l] && (
              <>
                <p className="caption">Your answer</p>
                <Code className="bad" source={source(l, picks[l])} language={l} />
              </>
            )}
            <p className="caption">Correct answer</p>
            <Code className="good" source={source(l, result.correct[l])} language={l} />
          </section>
        ))}
      </div>
      <p><Inline text={result.explanation} /></p>
    </>
  );
}
