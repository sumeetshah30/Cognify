
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, Live, Run, errMsg } from '../core/api';
import { renderMd } from '../core/md';

const LABELS: Record<string, string> = {
  list_files: 'Listing your files',
  search_documents: 'Searching documents',
  read_document: 'Reading a document',
  profile_dataset: 'Profiling a dataset',
  aggregate_dataset: 'Aggregating a dataset',
  save_report: 'Saving a report',
};

const EXAMPLES = [
  'Summarize the main obligations and deadlines across all my contracts.',
  'Which region had the highest total revenue in my sales dataset, and what do the documents say about why?',
  'Write a report on the key risks mentioned in my files and save it.',
];

@Component({
  imports: [FormsModule],
  template: `
    <main class="agent-page">
      <header class="heading">
        <div>
          <span class="eyebrow">AUTONOMOUS WORKSPACE</span>
          <h1>Meet your AI Agent</h1>
          <p>Give Cognify a goal. It can search, read, analyze and create reports using your files.</p>
        </div>
        <div class="agent-mark">✳</div>
      </header>

      <section class="agent-intro">
        <div class="intro-orb">✦</div>
        <div>
          <span class="eyebrow">YOUR PERSONAL RESEARCH ASSISTANT</span>
          <h2>What should I work on?</h2>
          <p>Describe an outcome, not just a question. I'll break it down into steps and work through your knowledge base.</p>
        </div>
      </section>

      <form class="goal-card" (ngSubmit)="start()">
        <label for="agent-goal">YOUR TASK</label>
        <textarea id="agent-goal" name="goal" rows="4" [(ngModel)]="goal"
          placeholder="Example: Review all my contracts, identify the key risks and prepare a summary..."></textarea>
        <div class="goal-footer">
          <span class="muted">Be specific about the result you want.</span>
          <button class="primary-btn" [disabled]="busy() || goal().trim().length < 5">
            {{ busy() ? 'Starting agent...' : 'Run agent →' }}
          </button>
        </div>
      </form>

      <section class="examples-section">
        <div class="section-heading"><h3>Try asking</h3><span class="muted">EXAMPLE TASKS</span></div>
        <div class="example-grid">
          @for (e of examples; track e) {
            <button class="example-card" type="button" (click)="goal.set(e)">
              <span>✦</span><span>{{ e }}</span><b>↗</b>
            </button>
          }
        </div>
      </section>

      @if (err()) { <div class="error-box" role="alert">{{ err() }}</div> }

      <section class="runs-section">
        <div class="section-heading">
          <div><span class="eyebrow">ACTIVITY</span><h2>Agent runs</h2></div>
          <span class="muted">{{ live.runs().length }} total</span>
        </div>

        <div class="agent-grid">
          <div class="runs-list">
            @for (r of live.runs(); track r.id) {
              <button class="run-item" [class.selected]="r.id === current()?.id" (click)="pick.set(r.id)">
                <span class="run-indicator" [class]="r.status"></span>
                <span class="run-copy"><strong>{{ r.goal }}</strong><small>{{ r.status }}</small></span>
                <span class="run-arrow">›</span>
              </button>
            } @empty {
              <div class="no-runs">No agent runs yet. Start with a task above.</div>
            }
          </div>

          @if (current(); as r) {
            <section class="run-detail" aria-live="polite">
              <div class="run-detail-head">
                <span class="eyebrow">EXECUTION DETAILS</span>
                <span class="run-status" [class]="r.status">{{ r.status }}</span>
              </div>
              <h3>{{ r.goal }}</h3>

              <ol class="steps">
                @for (s of r.steps; track $index) {
                  <li [class]="s.kind">
                    @if (s.kind === 'thought') {
                      <div class="thought-mark">✦</div><p>{{ s.text }}</p>
                    } @else {
                      <div class="step-content">
                        <b>{{ label(s.name) }}</b>
                        <code>{{ brief(s.input) }}</code>
                        <details><summary>View tool result</summary><pre>{{ s.output }}</pre></details>
                      </div>
                    }
                  </li>
                }
                @if (r.status === 'running') { <li class="working">Working on the next step...</li> }
              </ol>

              @if (r.result) {
                <div class="final-result">
                  <span class="eyebrow">FINAL RESULT</span>
                  <article class="prose" [class.bad]="r.status === 'failed'" [innerHTML]="html(r)"></article>
                </div>
              }
            </section>
          } @else {
            <div class="run-placeholder">
              <div>✧</div><strong>Your execution timeline will appear here</strong>
              <p>Select a previous run or start a new task.</p>
            </div>
          }
        </div>
      </section>
    </main>
  `,
  styles: [`
    .agent-page{max-width:1120px;margin:auto;padding:28px 0 55px;color:var(--text)}
    .heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:25px}
    .eyebrow{font-size:10px;font-weight:750;letter-spacing:1.3px;color:var(--muted)}
    h1{font-size:clamp(27px,4vw,35px);letter-spacing:-1.2px;margin:8px 0}
    .heading p,.agent-intro p{font-size:13px;color:var(--muted);line-height:1.65;margin:0}
    .agent-mark{font-size:42px;color:#7971d9}
    .agent-intro{display:flex;align-items:center;gap:19px;padding:23px;border-radius:16px;background:linear-gradient(110deg,#f0efff,#f8f7ff);color:#29264b;margin-bottom:15px}
    .intro-orb{width:53px;height:53px;flex-shrink:0;display:grid;place-items:center;border-radius:17px;background:#dedbff;color:#6d63d2;font-size:25px}
    .agent-intro h2{font-size:19px;margin:6px 0}
    .agent-intro p{color:#6c6882}
    .goal-card{padding:22px;border:1px solid var(--border);border-radius:15px;background:var(--surface)}
    .goal-card label{font-size:10px;font-weight:750;letter-spacing:1px;color:var(--muted)}
    textarea{display:block;width:100%;resize:vertical;min-height:105px;margin-top:12px;padding:14px;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--text);font:inherit;font-size:13px;line-height:1.6;box-sizing:border-box}
    .goal-footer{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:15px}
    .muted{font-size:11px;color:var(--muted)}
    .primary-btn{border:0;border-radius:9px;background:#6964c9;color:white;padding:12px 17px;font-size:12px;font-weight:650;cursor:pointer}
    .primary-btn:disabled{opacity:.5;cursor:not-allowed}
    .examples-section{margin:25px 0 35px}
    .section-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:13px}
    .section-heading h3,.section-heading h2{margin:5px 0;font-size:16px}
    .example-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
    .example-card{display:flex;align-items:flex-start;gap:10px;text-align:left;padding:15px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text);font:inherit;font-size:11px;line-height:1.6;cursor:pointer}
    .example-card>span:first-child{color:#7971d9}
    .example-card b{margin-left:auto;color:var(--muted)}
    .example-card:hover,.run-item:hover{border-color:#9b96e4}
    .error-box{margin:15px 0;padding:12px;border-radius:9px;background:#fff0f0;color:#bd424d;font-size:12px}
    .runs-section{margin-top:28px}
    .agent-grid{display:grid;grid-template-columns:minmax(220px,.8fr) minmax(0,2fr);gap:15px;align-items:start}
    .runs-list,.run-detail,.run-placeholder{border:1px solid var(--border);border-radius:14px;background:var(--surface);overflow:hidden}
    .run-item{width:100%;display:flex;align-items:center;gap:10px;text-align:left;padding:14px;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer}
    .run-item.selected{background:rgba(111,103,210,.08)}
    .run-indicator{width:8px;height:8px;flex-shrink:0;border-radius:50%;background:#999}
    .run-indicator.running{background:#d99b35}.run-indicator.completed{background:#15966b}.run-indicator.failed{background:#d34c58}
    .run-copy{display:flex;flex-direction:column;gap:4px;min-width:0}
    .run-copy strong{font-size:11px;line-height:1.5}
    .run-copy small{font-size:10px;color:var(--muted);text-transform:capitalize}
    .run-arrow{margin-left:auto;color:var(--muted)}
    .no-runs{padding:24px;color:var(--muted);font-size:12px;line-height:1.6}
    .run-detail{padding:20px}
    .run-detail-head{display:flex;justify-content:space-between;align-items:center}
    .run-status{font-size:10px;text-transform:capitalize;padding:6px 9px;border-radius:20px;background:var(--bg)}
    .run-status.completed{color:#16865f}.run-status.failed{color:#c84c57}.run-status.running{color:#a87521}
    .run-detail h3{font-size:15px;line-height:1.6;margin:15px 0}
    .steps{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:12px}
    .steps li{position:relative;padding:12px;border-radius:9px;background:var(--bg);font-size:12px}
    .steps li.thought{display:flex;gap:9px;background:transparent;padding:5px 0}
    .thought-mark{color:#7771d8}.steps p{margin:0;line-height:1.65}
    .step-content{display:flex;flex-direction:column;gap:8px}
    .step-content b{font-size:11px}
    code,pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px;color:var(--muted)}
    details summary{cursor:pointer;color:#7771d8;font-size:11px}
    .working{color:#a87521}
    .final-result{margin-top:22px;padding-top:18px;border-top:1px solid var(--border)}
    .prose{font-size:13px;line-height:1.75}
    .run-placeholder{min-height:250px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:20px;color:var(--muted);gap:9px}
    .run-placeholder div{font-size:32px;color:#7971d9}
    .run-placeholder strong{font-size:12px;color:var(--text)}
    .run-placeholder p{font-size:11px}
    @media(max-width:850px){.example-grid{grid-template-columns:1fr}.agent-grid{grid-template-columns:1fr}}
    @media(max-width:520px){.agent-page{padding-top:18px}.goal-card{padding:16px}.goal-footer{align-items:stretch;flex-direction:column}.primary-btn{width:100%}.agent-intro{padding:17px}.agent-mark{display:none}}
  `],
})
export class AgentPage {
  live = inject(Live);
  private api = inject(Api);

  examples = EXAMPLES;
  goal = signal('');
  busy = signal(false);
  err = signal('');
  pick = signal<number | null>(null);

  current = computed<Run | null>(() =>
    this.live.runs().find(r => r.id === this.pick()) ?? this.live.runs()[0] ?? null
  );

  label(n?: string) { return LABELS[n ?? ''] ?? n ?? 'Tool'; }

  brief(i?: Record<string, unknown>) {
    return i ? Object.values(i).map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' · ') : '';
  }

  html(r: Run) { return renderMd(r.result ?? ''); }

  start() {
    this.busy.set(true);
    this.err.set('');

    this.api.startRun(this.goal().trim()).subscribe({
      next: r => { this.pick.set(r.id); this.goal.set(''); this.busy.set(false); },
      error: e => { this.err.set(errMsg(e)); this.busy.set(false); },
    });
  }
}
