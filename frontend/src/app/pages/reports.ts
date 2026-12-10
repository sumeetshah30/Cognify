
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, Live, Report, errMsg } from '../core/api';
import { renderMd } from '../core/md';

@Component({
  imports: [FormsModule, DatePipe],
  template: `
    <main class="reports-page">
      <header class="heading">
        <div>
          <span class="eyebrow">KNOWLEDGE OUTPUTS</span>
          <h1>Your reports</h1>
          <p>Turn your documents and datasets into structured, useful reports.</p>
        </div>
        <div class="report-mark">▤</div>
      </header>

      <section class="create-panel">
        <div class="panel-heading">
          <div><span class="eyebrow">REPORT BUILDER</span><h2>Create a new report</h2>
            <p>Choose your source files and describe the outcome you need.</p>
          </div>
          <span class="builder-tag">AI POWERED</span>
        </div>

        <form (ngSubmit)="create()">
          <label class="field">
            <span>REPORT TITLE</span>
            <input name="title" [(ngModel)]="title" placeholder="e.g. Quarterly business review" />
          </label>

          <label class="field">
            <span>WHAT SHOULD THE REPORT COVER?</span>
            <textarea name="instructions" rows="4" [(ngModel)]="instructions"
              placeholder="Summarize the key findings, highlight risks and recommend next steps for the leadership team..."></textarea>
          </label>

          <div class="source-heading">
            <div><strong>Select source files</strong><p>Choose one or more ready documents.</p></div>
            <span class="muted">{{ sel().size }} selected</span>
          </div>

          <div class="source-list">
            @for (d of ready(); track d.id) {
              <button type="button" class="source-item" [class.selected]="sel().has(d.id)"
                [attr.aria-pressed]="sel().has(d.id)" (click)="toggle(d.id)">
                <span class="source-check">{{ sel().has(d.id) ? '✓' : '' }}</span>
                <span class="source-file">▤</span>
                <span class="source-name">{{ d.name }}</span>
                <span class="source-type">{{ d.kind === 'dataset' ? 'Dataset' : 'Document' }}</span>
              </button>
            } @empty {
              <p class="empty-message">No ready files available. Upload files in your Library first.</p>
            }
          </div>

          @if (err()) { <p class="error" role="alert">{{ err() }}</p> }

          <div class="form-footer">
            <span class="muted">Generated reports will appear below.</span>
            <button class="primary-btn" [disabled]="busy() || !sel().size || instructions().trim().length < 3">
              {{ busy() ? 'Generating report...' : '✦ Generate report' }}
            </button>
          </div>
        </form>
      </section>

      <section class="saved-section">
        <div class="saved-heading">
          <div><span class="eyebrow">YOUR LIBRARY</span><h2>Saved reports</h2></div>
          <span class="count">{{ reports().length }} reports</span>
        </div>

        @for (r of reports(); track r.id) {
          <article class="report-card">
            <div class="report-top">
              <div class="report-file-icon">▤</div>
              <div class="report-info">
                <h3>{{ r.title }}</h3>
                <span>{{ r.created_at | date:'medium' }}</span>
              </div>
              <div class="report-actions">
                <button class="text-btn" (click)="download(r)">↓ Download</button>
                <button class="text-btn danger" (click)="remove(r)">Delete</button>
              </div>
            </div>
            <details>
              <summary>Read report <span>⌄</span></summary>
              <div class="prose" [innerHTML]="html(r)"></div>
            </details>
          </article>
        } @empty {
          <div class="empty-state">
            <div>▤</div>
            <strong>No saved reports yet</strong>
            <p>Reports generated here and by your AI Agent will appear in this space.</p>
          </div>
        }
      </section>
    </main>
  `,
  styles: [`
    .reports-page{max-width:1080px;margin:auto;padding:28px 0 55px;color:var(--text)}
    .heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px}
    .eyebrow{font-size:10px;font-weight:750;letter-spacing:1.3px;color:var(--muted)}
    h1{font-size:clamp(27px,4vw,35px);letter-spacing:-1.2px;margin:8px 0}
    .heading p,.panel-heading p{font-size:13px;color:var(--muted);margin:0;line-height:1.6}
    .report-mark{width:50px;height:50px;display:grid;place-items:center;border-radius:15px;background:#eeedff;color:#7067d5;font-size:25px}
    .create-panel{padding:23px;border:1px solid var(--border);border-radius:16px;background:var(--surface)}
    .panel-heading,.saved-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:22px}
    h2{font-size:17px;margin:5px 0}
    .builder-tag{font-size:9px;letter-spacing:1px;font-weight:750;padding:7px 10px;border-radius:20px;background:#efeeff;color:#6c63cc}
    .field{display:flex;flex-direction:column;gap:8px;margin:16px 0}
    .field>span{font-size:10px;letter-spacing:.8px;font-weight:750;color:var(--muted)}
    input,textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--border);border-radius:9px;background:var(--bg);color:var(--text);font:inherit;font-size:12px}
    textarea{resize:vertical;line-height:1.6}
    .source-heading{display:flex;justify-content:space-between;align-items:center;margin:22px 0 12px}
    .source-heading strong{font-size:12px}
    .source-heading p{font-size:11px;color:var(--muted);margin:4px 0 0}
    .muted{font-size:11px;color:var(--muted)}
    .source-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    .source-item{display:flex;align-items:center;gap:10px;min-width:0;text-align:left;padding:11px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);cursor:pointer}
    .source-item.selected{border-color:#7770d9;background:rgba(112,105,220,.06)}
    .source-check{width:17px;height:17px;flex-shrink:0;display:grid;place-items:center;border:1px solid var(--border);border-radius:5px;font-size:11px;color:white}
    .selected .source-check{background:#7068d1;border-color:#7068d1}
    .source-file{color:#7770d9}
    .source-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;flex:1}
    .source-type{font-size:9px;color:var(--muted)}
    .empty-message{font-size:12px;color:var(--muted)}
    .form-footer{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:22px}
    .primary-btn{border:0;border-radius:9px;background:#6964c9;color:white;padding:12px 17px;font-size:12px;font-weight:650;cursor:pointer}
    .primary-btn:disabled{opacity:.5;cursor:not-allowed}
    .error{color:#c84c57;font-size:12px}
    .saved-section{margin-top:35px}
    .saved-heading{margin-bottom:14px}
    .count{font-size:10px;color:var(--muted);padding:6px 9px;background:var(--bg);border-radius:20px}
    .report-card{border:1px solid var(--border);border-radius:13px;background:var(--surface);padding:17px;margin-bottom:11px}
    .report-top{display:flex;align-items:center;gap:12px}
    .report-file-icon{width:39px;height:42px;display:grid;place-items:center;border-radius:10px;background:#eeedff;color:#7067d5;font-size:20px}
    .report-info{flex:1;min-width:0}
    .report-info h3{font-size:13px;margin:0 0 5px;overflow-wrap:anywhere}
    .report-info span{font-size:10px;color:var(--muted)}
    .report-actions{display:flex;gap:12px}
    .text-btn{border:0;background:transparent;color:#6d66ca;font-size:11px;cursor:pointer}
    .text-btn.danger{color:#c84c57}
    details{margin-top:15px;border-top:1px solid var(--border);padding-top:12px}
    summary{cursor:pointer;font-size:11px;color:var(--muted)}
    summary span{float:right}
    .prose{font-size:13px;line-height:1.75;padding-top:12px}
    .empty-state{text-align:center;padding:45px 20px;border:1px dashed var(--border);border-radius:13px}
    .empty-state div{font-size:30px;color:#7771d8}
    .empty-state strong{display:block;font-size:13px;margin:10px 0}
    .empty-state p{font-size:11px;color:var(--muted)}
    @media(max-width:650px){.reports-page{padding-top:18px}.source-list{grid-template-columns:1fr}.form-footer{align-items:stretch;flex-direction:column}.primary-btn{width:100%}.report-top{flex-wrap:wrap}.report-actions{width:100%;justify-content:flex-end}.create-panel{padding:16px}}
  `],
})
export class ReportsPage {
  private api = inject(Api);
  private live = inject(Live);

  ready = computed(() => this.live.docs().filter(d => d.status === 'ready'));
  title = signal('');
  instructions = signal('');
  sel = signal(new Set<number>());
  reports = signal<Report[]>([]);
  busy = signal(false);
  err = signal('');

  constructor() { this.load(); }

  load() { this.api.reports().subscribe(r => this.reports.set(r)); }

  toggle(id: number) {
    this.sel.update(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  html(r: Report) { return renderMd(r.body); }

  create() {
    this.busy.set(true);
    this.err.set('');

    this.api.makeReport(
      this.title().trim() || 'Untitled report',
      this.instructions().trim(),
      [...this.sel()]
    ).subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: e => {
        this.err.set(errMsg(e));
        this.busy.set(false);
      },
    });
  }

  remove(r: Report) {
    this.api.removeReport(r.id).subscribe(() => this.load());
  }

  download(r: Report) {
    const url = URL.createObjectURL(new Blob([r.body], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.title.replace(/[^\w-]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
