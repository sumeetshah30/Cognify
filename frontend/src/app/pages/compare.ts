
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, Live, errMsg } from '../core/api';
import { renderMd } from '../core/md';

@Component({
  imports: [FormsModule],
  template: `
    <main class="workspace">
      <header class="heading">
        <div>
          <span class="eyebrow">DOCUMENT INTELLIGENCE</span>
          <h1>Compare documents</h1>
          <p>Discover differences, matching information and conflicting details across your files.</p>
        </div>
        <div class="heading-icon">⇄</div>
      </header>

      <section class="compare-card">
        <div class="section-title">
          <div><h2>Choose your documents</h2><p>Select two ready documents to begin.</p></div>
          <span class="step-label">01 / SELECT</span>
        </div>

        <form (ngSubmit)="run()">
          <div class="file-grid">
            <label class="file-choice">
              <span class="field-label">DOCUMENT A</span>
              <span class="file-symbol">A</span>
              <select name="a" [(ngModel)]="a">
                <option [ngValue]="null" disabled>Choose first document</option>
                @for (d of docs(); track d.id) {
                  <option [ngValue]="d.id">{{ d.name }}</option>
                }
              </select>
            </label>

            <div class="versus">VS</div>

            <label class="file-choice">
              <span class="field-label">DOCUMENT B</span>
              <span class="file-symbol second">B</span>
              <select name="b" [(ngModel)]="b">
                <option [ngValue]="null" disabled>Choose second document</option>
                @for (d of docs(); track d.id) {
                  <option [ngValue]="d.id">{{ d.name }}</option>
                }
              </select>
            </label>
          </div>

          <label class="focus-field">
            <span class="field-label">WHAT SHOULD WE FOCUS ON? <span>(OPTIONAL)</span></span>
            <input name="focus" [(ngModel)]="focus"
              placeholder="e.g. Pricing, deadlines, liabilities, payment terms..." />
          </label>

          <div class="form-footer">
            <span class="muted">{{ docs().length }} ready documents available</span>
            <button class="primary-btn" type="submit" [disabled]="busy() || !a() || !b() || a() === b()">
              {{ busy() ? 'Comparing documents...' : 'Compare documents →' }}
            </button>
          </div>
        </form>
      </section>

      @if (err()) {
        <div class="error-box" role="alert">{{ err() }}</div>
      }

      @if (result()) {
        <section class="result-card">
          <div class="result-heading">
            <div><span class="eyebrow">ANALYSIS COMPLETE</span><h2>Comparison results</h2></div>
            <span class="complete">✓ Completed</span>
          </div>
          <article class="prose" [innerHTML]="html()"></article>
        </section>
      } @else if (!docs().length) {
        <section class="empty-state">
          <div class="empty-symbol">▤</div>
          <h3>Your documents will appear here</h3>
          <p>Upload and index at least two documents in your Library before comparing.</p>
        </section>
      } @else if (!result() && !busy()) {
        <section class="hint-card">
          <span class="hint-icon">✦</span>
          <div><strong>What can Cognify compare?</strong>
            <p>Find conflicting contract clauses, compare versions, identify pricing changes and uncover missing information.</p>
          </div>
        </section>
      }
    </main>
  `,
  styles: [`
    .workspace { max-width: 1050px; margin: auto; padding: 30px 0 60px; color: var(--text); }
    .heading { display:flex; justify-content:space-between; align-items:center; margin-bottom:30px; }
    .eyebrow,.field-label { font-size:10px; font-weight:750; letter-spacing:1.3px; color:var(--muted); }
    h1 { font-size:clamp(27px,4vw,35px); letter-spacing:-1.2px; margin:9px 0; }
    .heading p,.section-title p { color:var(--muted); margin:0; font-size:13px; line-height:1.6; }
    .heading-icon { width:52px;height:52px;display:grid;place-items:center;border-radius:15px;background:#eeedff;color:#6e65d9;font-size:27px; }
    .compare-card,.result-card { border:1px solid var(--border);border-radius:17px;background:var(--surface);padding:25px;margin-bottom:20px; }
    .section-title,.result-heading { display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:23px; }
    h2 { margin:0 0 5px;font-size:17px; }
    .step-label { font-size:10px;letter-spacing:1px;color:var(--muted); }
    .file-grid { display:grid;grid-template-columns:1fr 42px 1fr;align-items:center;gap:15px; }
    .file-choice { display:grid;grid-template-columns:38px 1fr;gap:9px;align-items:center;padding:17px;border:1px solid var(--border);border-radius:12px; }
    .field-label { grid-column:1/-1; }
    .field-label span { font-weight:400;letter-spacing:0; }
    .file-symbol { width:34px;height:38px;display:grid;place-items:center;border-radius:8px;background:#eeedff;color:#6c63d5;font-weight:750; }
    .file-symbol.second { background:#e7f5f1;color:#168a70; }
    select,input { min-width:0;width:100%;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:12px; }
    .versus { width:35px;height:35px;border-radius:50%;display:grid;place-items:center;background:var(--bg);color:var(--muted);font-size:10px;font-weight:750; }
    .focus-field { display:flex;flex-direction:column;gap:9px;margin-top:23px; }
    .form-footer { display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:24px; }
    .muted { color:var(--muted);font-size:12px; }
    .primary-btn { border:0;border-radius:9px;background:#6964c9;color:white;padding:12px 18px;font-weight:650;font-size:12px;cursor:pointer; }
    .primary-btn:disabled { opacity:.5;cursor:not-allowed; }
    .error-box { padding:13px 15px;border-radius:10px;background:#fff0f0;color:#bd424d;font-size:13px;margin:15px 0; }
    .result-card { margin-top:25px; }
    .result-heading { border-bottom:1px solid var(--border);padding-bottom:17px; }
    .complete { color:#16865f;background:#e9f7f0;padding:7px 10px;border-radius:20px;font-size:11px; }
    .prose { line-height:1.75;font-size:13px; }
    .hint-card { display:flex;gap:14px;align-items:flex-start;padding:19px;border:1px solid var(--border);border-radius:13px;margin-top:22px; }
    .hint-icon { color:#766bd8;font-size:23px; }
    .hint-card strong { font-size:13px; }
    .hint-card p { color:var(--muted);font-size:12px;line-height:1.7;margin:6px 0 0; }
    .empty-state { text-align:center;padding:55px 20px;border:1px dashed var(--border);border-radius:15px;margin-top:20px; }
    .empty-symbol { font-size:30px;color:#7771d8; }
    .empty-state h3 { font-size:15px; }
    .empty-state p { color:var(--muted);font-size:12px; }
    @media(max-width:650px) { .workspace{padding-top:18px}.file-grid{grid-template-columns:1fr}.versus{margin:auto}.form-footer{align-items:stretch;flex-direction:column}.primary-btn{width:100%}.compare-card,.result-card{padding:17px} }
  `],
})
export class ComparePage {
  private api = inject(Api);
  private live = inject(Live);

  docs = computed(() => this.live.docs().filter(d => d.status === 'ready'));
  a = signal<number | null>(null);
  b = signal<number | null>(null);
  focus = signal('');
  busy = signal(false);
  err = signal('');
  result = signal('');

  html = computed(() => renderMd(this.result()));

  run() {
    if (!this.a() || !this.b() || this.a() === this.b()) return;

    this.busy.set(true);
    this.err.set('');
    this.result.set('');

    this.api.compare(this.a()!, this.b()!, this.focus()).subscribe({
      next: r => { this.result.set(r.comparison); this.busy.set(false); },
      error: e => { this.err.set(errMsg(e)); this.busy.set(false); },
    });
  }
}
