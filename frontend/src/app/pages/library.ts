
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api, Live, errMsg } from '../core/api';

@Component({
  template: `
    <main class="library-page">
      <header class="library-header">
        <div>
          <div class="eyebrow">KNOWLEDGE WORKSPACE</div>
          <h1>Your Library</h1>
          <p class="muted">
            Manage your documents and datasets. Upload files to make them searchable
            across your AI workspace.
          </p>
        </div>
        <div class="library-count">
          <span class="count-number">{{ live.docs().length }}</span>
          <span class="muted small">Total files</span>
        </div>
      </header>

      <section class="library-stats">
        <article class="stat-card">
          <span class="stat-label">Total files</span>
          <strong>{{ live.docs().length }}</strong>
          <span class="stat-note">In your library</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Ready</span>
          <strong class="stat-ready">{{ readyCount() }}</strong>
          <span class="stat-note">Available to query</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Processing</span>
          <strong class="stat-processing">{{ processingCount() }}</strong>
          <span class="stat-note">Being indexed</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Failed</span>
          <strong class="stat-failed">{{ failedCount() }}</strong>
          <span class="stat-note">Need attention</span>
        </article>
      </section>

      <section class="upload-panel">
        <div class="upload-heading">
          <div>
            <h2>Add documents</h2>
            <p class="muted small">Upload files to expand your knowledge base.</p>
          </div>
          <span class="upload-tag">MULTI-FILE UPLOAD</span>
        </div>

        <label
          class="upload-zone"
          [class.upload-over]="over()"
          [class.upload-busy]="busy() > 0"
          (dragover)="$event.preventDefault(); over.set(true)"
          (dragleave)="over.set(false)"
          (drop)="$event.preventDefault(); over.set(false); send($event.dataTransfer?.files)"
        >
          <input
            type="file"
            multiple
            hidden
            accept=".pdf,.docx,.txt,.md,.csv,.xlsx"
            (change)="send($any($event.target).files); $any($event.target).value = ''"
          />

          <div class="upload-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 16V4m-5 5 5-5 5 5"/>
              <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2"/>
            </svg>
          </div>

          <strong>
            {{ busy() ? 'Uploading ' + busy() + ' file(s)…' : 'Drop your files here or browse' }}
          </strong>
          <span class="muted small">
            Select files from your computer or drag and drop them here.
          </span>
          <span class="upload-browse">Choose files</span>
          <span class="muted upload-formats">
            PDF · DOCX · TXT · MD · CSV · XLSX
            <span class="format-separator">|</span>
            Up to 50 MB per file
          </span>
        </label>

        @if (err()) {
          <p class="err upload-error" role="alert">{{ err() }}</p>
        }
      </section>

      <section class="documents-section">
        <div class="documents-heading">
          <div>
            <h2>All documents</h2>
            <p class="muted small">Your uploaded files and their indexing status.</p>
          </div>
          <div class="document-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round">
              <circle cx="10.8" cy="10.8" r="6.8"/>
              <path d="m16 16 4 4"/>
            </svg>
            <input
              type="search"
              placeholder="Search documents..."
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              aria-label="Search documents"
            />
          </div>
        </div>

        @if (filteredDocs().length) {
          <div class="document-list">
            @for (d of filteredDocs(); track d.id) {
              <article class="document-row">
                <div class="file-icon" [class.dataset-icon]="d.kind === 'dataset'">
                  @if (d.kind === 'dataset') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 5.5C4 4.1 7.6 3 12 3s8 1.1 8 2.5S16.4 8 12 8 4 6.9 4 5.5Z"/>
                      <path d="M4 5.5v13C4 19.9 7.6 21 12 21s8-1.1 8-2.5v-13"/>
                      <path d="M4 12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5"/>
                    </svg>
                  } @else {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z"/>
                      <path d="M13 3v7h7M8 14h8M8 17h8"/>
                    </svg>
                  }
                </div>

                <div class="document-info">
                  <strong class="document-name">{{ d.name }}</strong>
                  <span class="muted small">
                    {{ d.kind === 'dataset' ? 'Dataset' : 'Document' }}
                    <span class="meta-dot">·</span>
                    {{ size(d.size) }}
                  </span>
                </div>

                <div class="document-status">
                  @if (d.status === 'ready') {
                    <span class="status-pill status-ready">
                      <span class="status-dot"></span>
                      Ready
                    </span>
                  } @else if (d.status === 'failed') {
                    <span class="status-pill status-failed">
                      <span class="status-dot"></span>
                      Failed
                    </span>
                    @if (d.error) {
                      <span class="muted small error-detail">{{ d.error }}</span>
                    }
                  } @else {
                    <span class="status-pill status-processing">
                      <span class="status-dot"></span>
                      {{ d.stage || 'Processing' }}
                    </span>
                    <div class="document-progress"
                      role="progressbar"
                      [attr.aria-valuenow]="d.progress"
                      aria-valuemin="0"
                      aria-valuemax="100">
                      <span [style.width.%]="d.progress"></span>
                    </div>
                    <span class="muted progress-label">{{ d.progress }}% complete</span>
                  }
                </div>

                <button
                  class="delete-button"
                  (click)="remove(d.id)"
                  [attr.aria-label]="'Delete ' + d.name"
                  title="Delete document"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/>
                  </svg>
                </button>
              </article>
            }
          </div>
        } @else {
          <div class="library-empty">
            <div class="empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z"/>
                <path d="M13 3v7h7M8 15h8"/>
              </svg>
            </div>
            <strong>{{ query() ? 'No matching documents' : 'Your library is empty' }}</strong>
            <p class="muted small">
              {{ query()
                ? 'Try a different search term.'
                : 'Upload your first document to start building your knowledge base.' }}
            </p>
          </div>
        }
      </section>
    </main>
  `,
  styles: [`
    .library-page {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px 0 56px;
    }

    .library-header, .documents-heading, .upload-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }

    .eyebrow {
      color: var(--muted, #858b9b);
      font-size: 10px;
      font-weight: 750;
      letter-spacing: 1.5px;
      margin-bottom: 10px;
    }

    .library-header h1 {
      margin: 0;
      font-size: clamp(27px, 4vw, 34px);
      letter-spacing: -1.3px;
      font-weight: 750;
    }

    .library-header p {
      margin: 9px 0 0;
      max-width: 620px;
      line-height: 1.65;
    }

    .library-count {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 3px;
      flex-shrink: 0;
    }

    .count-number {
      font-size: 28px;
      font-weight: 750;
      letter-spacing: -1px;
    }

    .library-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 13px;
      margin: 28px 0;
    }

    .stat-card {
      padding: 17px 18px;
      border: 1px solid var(--border, #e7e9ef);
      border-radius: 14px;
      background: var(--surface, #fff);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .stat-label, .stat-note {
      color: var(--muted, #858b9b);
      font-size: 12px;
    }

    .stat-card strong {
      font-size: 25px;
      line-height: 1.2;
      letter-spacing: -0.7px;
    }

    .stat-ready { color: #15966b; }
    .stat-processing { color: #b7791f; }
    .stat-failed { color: #d34c58; }

    .upload-panel, .documents-section {
      border: 1px solid var(--border, #e7e9ef);
      border-radius: 16px;
      background: var(--surface, #fff);
      padding: 22px;
      margin-bottom: 22px;
    }

    .upload-heading h2, .documents-heading h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }

    .upload-heading p, .documents-heading p {
      margin: 5px 0 0;
    }

    .upload-tag {
      font-size: 9px;
      letter-spacing: 1px;
      font-weight: 750;
      color: #6964c9;
      background: #f0efff;
      padding: 7px 10px;
      border-radius: 20px;
    }

    .upload-zone {
      min-height: 205px;
      margin-top: 20px;
      border: 1.5px dashed var(--border, #d9dce6);
      border-radius: 13px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 9px;
      cursor: pointer;
      text-align: center;
      padding: 25px 16px;
      transition: border-color .2s, background .2s;
    }

    .upload-zone:hover, .upload-over {
      border-color: #7771dc;
      background: rgba(119, 113, 220, .045);
    }

    .upload-icon {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      display: grid;
      place-items: center;
      background: rgba(112, 105, 220, .1);
      color: #7771dc;
      margin-bottom: 3px;
    }

    .upload-icon svg { width: 23px; height: 23px; }

    .upload-zone strong { font-size: 14px; }
    .upload-zone .small { font-size: 12px; }

    .upload-browse {
      color: #fff;
      background: #6964c9;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 650;
      padding: 9px 16px;
      margin-top: 4px;
    }

    .upload-formats {
      font-size: 10px !important;
      margin-top: 3px;
    }

    .format-separator { padding: 0 5px; opacity: .5; }
    .upload-error { margin: 12px 0 0; }

    .documents-heading { margin-bottom: 20px; }

    .document-search {
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid var(--border, #e7e9ef);
      border-radius: 9px;
      padding: 0 11px;
      width: min(245px, 45%);
      min-height: 38px;
      color: var(--muted, #858b9b);
    }

    .document-search svg { width: 16px; height: 16px; flex-shrink: 0; }

    .document-search input {
      width: 100%;
      min-width: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 12px;
    }

    .document-list {
      display: flex;
      flex-direction: column;
    }

    .document-row {
      min-height: 76px;
      display: grid;
      grid-template-columns: 42px minmax(0, 1fr) minmax(130px, 190px) 34px;
      align-items: center;
      gap: 14px;
      padding: 12px 4px;
      border-top: 1px solid var(--border, #e7e9ef);
    }

    .file-icon, .empty-icon {
      display: grid;
      place-items: center;
      width: 39px;
      height: 42px;
      border-radius: 10px;
      background: rgba(112, 105, 220, .09);
      color: #7771dc;
    }

    .file-icon svg { width: 21px; height: 21px; }
    .dataset-icon { color: #168b75; background: rgba(22, 139, 117, .09); }

    .document-info {
      display: flex;
      flex-direction: column;
      gap: 5px;
      min-width: 0;
    }

    .document-name {
      font-size: 13px;
      font-weight: 650;
      overflow-wrap: anywhere;
    }

    .document-info .small { font-size: 11px; }
    .meta-dot { padding: 0 4px; }

    .document-status {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 5px;
      min-width: 0;
    }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 650;
      padding: 5px 9px;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .status-ready { color: #16865f; background: rgba(22, 134, 95, .09); }
    .status-failed { color: #c84c57; background: rgba(200, 76, 87, .09); }
    .status-processing { color: #a87521; background: rgba(168, 117, 33, .1); }

    .document-progress {
      width: 100%;
      max-width: 135px;
      height: 4px;
      border-radius: 10px;
      background: var(--border, #e7e9ef);
      overflow: hidden;
    }

    .document-progress span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: #7771dc;
      transition: width .3s;
    }

    .progress-label, .error-detail {
      font-size: 10px;
      overflow-wrap: anywhere;
    }

    .delete-button {
      border: 0;
      background: transparent;
      color: var(--muted, #858b9b);
      cursor: pointer;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      transition: color .2s, background .2s;
    }

    .delete-button svg { width: 17px; height: 17px; }
    .delete-button:hover { color: #d34c58; background: rgba(211, 76, 88, .08); }

    .library-empty {
      min-height: 210px;
      border-top: 1px solid var(--border, #e7e9ef);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 9px;
      padding: 25px;
    }

    .empty-icon { width: 48px; height: 48px; margin-bottom: 3px; }
    .empty-icon svg { width: 24px; height: 24px; }
    .library-empty strong { font-size: 14px; }
    .library-empty p { margin: 0; max-width: 340px; line-height: 1.6; }

    @media (max-width: 760px) {
      .library-page { padding-top: 18px; }
      .library-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .document-row {
        grid-template-columns: 38px minmax(0, 1fr) 30px;
        gap: 10px;
      }
      .document-status {
        grid-column: 2;
        grid-row: 2;
      }
      .delete-button { grid-column: 3; grid-row: 1; }
      .documents-heading { align-items: flex-start; flex-direction: column; }
      .document-search { width: 100%; }
    }

    @media (max-width: 480px) {
      .library-header { align-items: flex-start; }
      .library-count { padding-top: 5px; }
      .upload-panel, .documents-section { padding: 16px; }
      .upload-tag { display: none; }
      .upload-zone { min-height: 190px; }
      .stat-card { padding: 14px; }
    }
  `],
})
export class LibraryPage {
  live = inject(Live);
  private api = inject(Api);

  busy = signal(0);
  over = signal(false);
  err = signal('');
  query = signal('');

  readyCount = computed(() =>
    this.live.docs().filter(d => d.status === 'ready').length
  );

  failedCount = computed(() =>
    this.live.docs().filter(d => d.status === 'failed').length
  );

  processingCount = computed(() =>
    this.live.docs().filter(d => d.status !== 'ready' && d.status !== 'failed').length
  );

  filteredDocs = computed(() => {
    const q = this.query().trim().toLowerCase();
    const docs = this.live.docs();
    return q ? docs.filter(d => d.name.toLowerCase().includes(q)) : docs;
  });

  size(b: number) {
    return b > 1048576
      ? (b / 1048576).toFixed(1) + ' MB'
      : Math.max(1, Math.round(b / 1024)) + ' KB';
  }

  async send(files?: FileList | null) {
    if (!files?.length) return;

    this.err.set('');

    for (const f of Array.from(files)) {
      this.busy.update(n => n + 1);
      try {
        await firstValueFrom(this.api.upload(f));
      } catch (e) {
        this.err.set(`\${f.name}: \${errMsg(e)}`);
      } finally {
        this.busy.update(n => n - 1);
      }
    }
  }

  remove(id: number) {
    this.api.remove(id).subscribe({
      error: e => this.err.set(errMsg(e))
    });
  }
}
