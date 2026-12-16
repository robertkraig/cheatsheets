import { LitElement, html, nothing } from "lit";
import {
  getQuestions, getTopics, submitAnswer,
  type Language, type Question, type Result, type Topic,
} from "./api";
import { code, inline } from "./highlight";
import "./help-panel";

type Step = "start" | Language | "result" | "done";
const NAMES: Record<Language, string> = { typescript: "TypeScript", python: "Python" };
const NO_PICKS: Record<Language, string> = { typescript: "", python: "" };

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
  /** Whether each answered question earned its point, in order. */
  declare marks: boolean[];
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
    return this.marks.filter(Boolean).length;
  }

  private get missed() {
    return this.questions.filter((_, i) => this.marks[i] === false);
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
      this.marks = [...this.marks, result.point === 1];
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
        <a href="#cheatsheet" target="_blank">Cheat sheet</a>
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
            const state = mark === undefined ? (i === this.index ? "current" : "") : mark ? "right" : "wrong";
            return html`<span class=${state}>${mark === undefined ? i + 1 : mark ? "✓" : "✗"}</span>`;
          })}
        </span>
      </div>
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
        <strong>${result.point ? "Both right: +1 point" : "No point this time"}</strong>
      </p>
      <div class="columns">
        ${(["typescript", "python"] as const).map((language) => this.renderReview(language))}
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
      ${this.missed.length
        ? html`
            <h2>Worth reviewing</h2>
            <ul>
              ${this.missed.map((q) => html`<li>
                ${inline(q.prompt)}
                ${q.help.map((h) => html`<a href="#cheatsheet/${h.slug}" target="_blank">${h.title.replaceAll("`", "")}</a> `)}
              </li>`)}
            </ul>
            <button class="primary" @click=${() => this.begin(this.missed)}>Retry missed questions</button>`
        : html`<p>A perfect round.</p>`}
      <button @click=${() => { this.step = "start"; }}>New quiz</button>
    `;
  }
}

customElements.define("quiz-app", QuizApp);
