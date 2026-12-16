import { useEffect, useState } from "react";
import { getQuestions, getTopics, type Question, type Topic } from "./api";
import { bothRight, Subjects, Tally, type Mark } from "./Progress";
import { QuestionCard } from "./QuestionCard";

const ALL = 500;

export function Quiz() {
  const [round, setRound] = useState<Question[] | null>(null);
  // Used as a key, so every round starts with fresh state.
  const [roundNumber, setRoundNumber] = useState(0);

  function begin(questions: Question[]) {
    setRound(questions);
    setRoundNumber((n) => n + 1);
  }

  return (
    <>
      <header>
        <strong>TypeScript → Python Quiz</strong>
        <a href="/cheatsheet" target="_blank">Cheat sheet</a>
      </header>
      <main>
        {round
          ? <Round key={roundNumber} questions={round} onRetry={begin} onExit={() => setRound(null)} />
          : <Start onStart={begin} />}
      </main>
    </>
  );
}

function Start({ onStart }: { onStart: (questions: Question[]) => void }) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getTopics().then(setTopics, () => setFailed(true));
  }, []);

  async function start() {
    setBusy(true);
    setFailed(false);
    try {
      onStart(await getQuestions(count, topic));
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Write it in TypeScript, then in Python</h1>
      <p>Each question asks for the same logic in both languages. Get both right to earn 1 point.</p>
      {failed && (
        <p role="alert" className="bad-text">
          Couldn't reach the quiz server. Check that it's running, then try again.
        </p>
      )}
      <div className="setup">
        <label>Topic
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics ({topics.reduce((sum, t) => sum + t.count, 0)})</option>
            {topics.map((t) => <option key={t.name} value={t.name}>{t.name} ({t.count})</option>)}
          </select>
        </label>
        <label>Questions
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[5, 10, 20, ALL].map((n) => <option key={n} value={n}>{n === ALL ? "All" : `Up to ${n}`}</option>)}
          </select>
        </label>
      </div>
      <button className="primary" disabled={busy} onClick={start}>Start quiz</button>
    </>
  );
}

function Round({ questions, onRetry, onExit }: {
  questions: Question[];
  onRetry: (missed: Question[]) => void;
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);

  if (index === questions.length) {
    const missed = questions.filter((_, i) => !bothRight(marks[i]));
    return (
      <>
        <h1>You scored {questions.length - missed.length} out of {questions.length}</h1>
        <Tally questions={questions} marks={marks} />
        <Subjects questions={questions} marks={marks} />
        {missed.length > 0
          ? <button className="primary" onClick={() => onRetry(missed)}>Retry missed questions</button>
          : <p>A perfect round.</p>}{" "}
        <button onClick={onExit}>New quiz</button>
      </>
    );
  }

  const question = questions[index];
  return (
    <>
      <p className="meta">Question {index + 1} of {questions.length} · {question.topic}</p>
      <Tally questions={questions} marks={marks} current={index} />
      {marks.length > 0 && (
        <details className="so-far">
          <summary>Strong and weak subjects so far</summary>
          <Subjects questions={questions} marks={marks} />
        </details>
      )}
      <QuestionCard
        key={question.id}
        question={question}
        isLast={index + 1 === questions.length}
        onAnswered={(mark) => setMarks([...marks, mark])}
        onNext={() => setIndex(index + 1)}
      />
    </>
  );
}
