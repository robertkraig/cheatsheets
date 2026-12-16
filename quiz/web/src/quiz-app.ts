import { LitElement, html, nothing } from "lit";
import {
  getQuestions, getTopics, submitAnswer,
  type Language, type Question, type Result, type Topic,
} from "./api";
import { code, inline } from "./highlight";
import "./help-panel";

type Step = "start" | Language | "result" | "done";
const LANGUAGES = ["typescript", "python"] as const;
const NAMES: Record<Language, string> = { typescript: "TypeScript", python: "Python" };
const NO_PICKS: Record<Language, string> = { typescript: "", python: "" };

/** Names what went well before what needs work. */
function feedback(mark: Record<Language, boolean>) {
  if (bothRight(mark)) return "Nice, you got both: +1 point";
  if (mark.typescript) return "You've got the TypeScript. The Python needs another look.";
  if (mark.python) return "You've got the Python. The TypeScript needs another look.";
  return "Neither one this time. Compare the answers below.";
}

const bothRight = (mark: Record<Language, boolean>) => mark.typescript && mark.python;

export class QuizApp extends LitElement {
  static properties = {
    step: { state: true },
    topics: { state: true },
    topic: { state: true },
    count: { state: true },
    questions: { state: true },
    index: { state: true },
    picks: { state: true },
    result: { state: true },
    marks: { state: true },
    busy: { state: true },
    error: { state: true },
  };

  declare step: Step;
  declare topics: Topic[];
  declare topic: string;
  declare count: number;
  declare questions: Question[];
  declare index: number;
  declare picks: Record<Language, string>;
  declare result: Result | null;
  /** Which languages were right for each answered question, in order. */
  declare marks: Record<Language, boolean>[];
  declare busy: boolean;
  declare error: string;

  constructor() {
    super();
    this.topics = [];
    this.topic = "";
    this.count = 10;
    this.busy = false;
    this.error = "";
    this.begin([]);
    this.step = "start";
    this.run(async () => { this.topics = await getTopics(); });
  }

  // Light DOM, so the page stylesheet applies.
  protected createRenderRoot() {
    return this;
  }

  private get question() {
    return this.questions[this.index];
  }

  private get score() {
    return this.marks.filter(bothRight).length;
  }

  private get missed() {
    return this.questions.filter((_, i) => this.marks[i] && !bothRight(this.marks[i]));
  }

  private async run(action: () => Promise<void>) {
    this.busy = true;
    this.error = "";
    try {
      await action();
    } catch {
      this.error = "Couldn't reach the quiz server. Check that it's running, then try again.";
    } finally {
      this.busy = false;
    }
  }

  private begin(questions: Question[]) {
    this.questions = questions;
    this.index = 0;
    this.marks = [];
    this.picks = NO_PICKS;
    this.result = null;
    this.step = "typescript";
  }

  private start = () =>
    this.run(async () => this.begin(await getQuestions(this.count, this.topic)));

  private submit = () =>
    this.run(async () => {
      const result = await submitAnswer(this.question.id, this.picks);
      this.result = result;
      this.marks = [...this.marks, {
        typescript: this.picks.typescript === result.correct.typescript,
        python: this.picks.python === result.correct.python,
      }];
      this.step = "result";
    });

  private next() {
    if (this.index + 1 === this.questions.length) {
      this.step = "done";
      return;
    }
    this.index += 1;
    this.picks = NO_PICKS;
    this.result = null;
    this.step = "typescript";
  }

  render() {
    return html`
      <header>
        <strong>TypeScript → Python Quiz</strong>
        <a href="/cheatsheet" target="_blank">Cheat sheet</a>
      </header>
      <main>
        ${this.error ? html`<p role="alert" class="bad-text">${this.error}</p>` : nothing}
        ${this.step === "start" ? this.renderStart()
          : this.step === "done" ? this.renderDone()
          : this.renderQuestion()}
      </main>
    `;
  }

  private renderStart() {
    const total = this.topics.reduce((sum, t) => sum + t.count, 0);
    return html`
      <h1>Write it in TypeScript, then in Python</h1>
      <p>Each question asks for the same logic in both languages. Get both right to earn 1 point.</p>
      <div class="setup">
        <label>Topic
          <select @change=${(e: Event) => { this.topic = (e.target as HTMLSelectElement).value; }}>
            <option value="" ?selected=${!this.topic}>All topics (${total})</option>
            ${this.topics.map((t) => html`
              <option value=${t.name} ?selected=${t.name === this.topic}>${t.name} (${t.count})</option>`)}
          </select>
        </label>
        <label>Questions
          <select @change=${(e: Event) => { this.count = Number((e.target as HTMLSelectElement).value); }}>
            ${[5, 10, 20, 500].map((n) => html`
              <option value=${n} ?selected=${n === this.count}>${n === 500 ? "All" : `Up to ${n}`}</option>`)}
          </select>
        </label>
      </div>
      <button class="primary" ?disabled=${this.busy} @click=${this.start}>Start quiz</button>
    `;
  }

  private renderQuestion() {
    const q = this.question;
    return html`
      <p class="meta">
        <span>Question ${this.index + 1} of ${this.questions.length} · ${q.topic}</span>
      </p>
      ${this.renderTally()}
      ${this.marks.length ? html`
        <details class="so-far">
          <summary>Strong and weak subjects so far</summary>
          ${this.renderSubjects()}
        </details>` : nothing}
      <h1>${inline(q.prompt)}</h1>
      ${this.step === "result" ? this.renderResult() : this.renderChoices(this.step as Language)}
      <help-panel .links=${q.help}></help-panel>
    `;
  }

  private renderTally() {
    const wrong = this.marks.length - this.score;
    return html`
      <div class="tally">
        <strong>Score: ${this.score} / ${this.marks.length}</strong>
        <span class="good-text">✓ ${this.score} right</span>
        <span class="bad-text">✗ ${wrong} missed</span>
        <span class="marks" aria-hidden="true">
          ${this.questions.map((_, i) => {
            const mark = this.marks[i];
            const state = mark === undefined ? (i === this.index ? "current" : "") : bothRight(mark) ? "right" : "wrong";
            return html`<span class=${state}>${mark === undefined ? i + 1 : bothRight(mark) ? "✓" : "✗"}</span>`;
          })}
        </span>
      </div>
    `;
  }

  /** One line per language, such as "Python: 7 of 10, doing well". */
  private renderLanguages() {
    const total = this.marks.length;
    return html`
      <ul class="subjects">
        ${LANGUAGES.map((l) => {
          const right = this.marks.filter((mark) => mark[l]).length;
          const strong = right / total >= 0.8;
          return html`<li>
            <strong>${NAMES[l]}: ${right} of ${total}</strong>
            <span class=${strong ? "good-text" : "bad-text"}>${strong ? "doing well" : "needs more practice"}</span>
          </li>`;
        })}
      </ul>
    `;
  }

  private renderSubjects() {
    const answered = this.marks.map((mark, i) => ({ mark, q: this.questions[i] }));
    const weak = answered.filter(({ mark }) => !bothRight(mark));
    const strong = answered.filter(({ mark }) => bothRight(mark));
    return html`
      ${this.renderLanguages()}
      ${weak.length ? html`
        <h2 class="bad-text">Needs more practice (${weak.length})</h2>
        <ul class="subjects">
          ${weak.map(({ mark, q }) => html`<li>
            ${LANGUAGES.map((l) => mark[l]
              ? html`<span class="tag good-text">strong (${NAMES[l]})</span>`
              : html`<span class="tag bad-text">weak (${NAMES[l]})</span>`)}
            <strong>${q.subject}</strong>
            ${q.help.map((h) => html`<a href="/cheatsheet#${h.slug}" target="_blank">${h.title.replaceAll("`", "")}</a> `)}
          </li>`)}
        </ul>` : nothing}
      ${strong.length ? html`
        <h2 class="good-text">Strong understanding (${strong.length})</h2>
        <ul class="subjects">
          ${strong.map(({ q }) => html`<li><span class="tag good-text">strong (both)</span> ${q.subject}</li>`)}
        </ul>` : nothing}
    `;
  }

  private renderChoices(language: Language) {
    const pick = this.picks[language];
    return html`
      <fieldset>
        <legend>${language === "typescript" ? "Step 1 of 2" : "Step 2 of 2"}: ${NAMES[language]}</legend>
        ${this.question[language].map((choice) => html`
          <label class="choice">
            <input
              type="radio"
              name=${`${this.question.id}-${language}`}
              .checked=${pick === choice.id}
              @change=${() => { this.picks = { ...this.picks, [language]: choice.id }; }}
            />
            <div class="code">${code(choice.code, language)}</div>
          </label>`)}
      </fieldset>
      ${language === "typescript"
        ? html`<button class="primary" ?disabled=${!pick} @click=${() => { this.step = "python"; }}>Next: Python</button>`
        : html`<button class="primary" ?disabled=${!pick || this.busy} @click=${this.submit}>Check answers</button>
            <button @click=${() => { this.step = "typescript"; }}>Back</button>`}
    `;
  }

  private renderResult() {
    const result = this.result!;
    const last = this.index + 1 === this.questions.length;
    return html`
      <p role="status" class=${result.point ? "good-text" : "bad-text"}>
        <strong>${feedback(this.marks[this.index])}</strong>
      </p>
      <div class="columns">
        ${LANGUAGES.map((language) => this.renderReview(language))}
      </div>
      <p>${inline(result.explanation)}</p>
      <button class="primary" @click=${this.next}>${last ? "See results" : "Next question"}</button>
    `;
  }

  private renderReview(language: Language) {
    const pick = this.picks[language];
    const correct = this.result!.correct[language];
    const snippet = (id: string) =>
      code(this.question[language].find((c) => c.id === id)!.code, language);
    return html`
      <section>
        <h2>${NAMES[language]} ${pick === correct ? "✓" : "✗"}</h2>
        ${pick === correct ? nothing
          : html`<p class="caption">Your answer</p><div class="code bad">${snippet(pick)}</div>`}
        <p class="caption">Correct answer</p>
        <div class="code good">${snippet(correct)}</div>
      </section>
    `;
  }

  private renderDone() {
    return html`
      <h1>You scored ${this.score} out of ${this.questions.length}</h1>
      ${this.renderTally()}
      ${this.renderSubjects()}
      ${this.missed.length
        ? html`<button class="primary" @click=${() => this.begin(this.missed)}>Retry missed questions</button>`
        : html`<p>A perfect round.</p>`}
      <button @click=${() => { this.step = "start"; }}>New quiz</button>
    `;
  }
}

customElements.define("quiz-app", QuizApp);
