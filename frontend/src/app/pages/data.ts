
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { Api, ChartData, Live, errMsg } from '../core/api';
import { renderMd } from '../core/md';
import { ChartView } from '../shared/chart-view';

const TEAL = '#10a37f';
const AMBER = '#e0a43a';

@Component({
  imports: [FormsModule, ChartView],
  template: `
    <main class="data-page">
      <header class="heading">
        <div>
          <span class="eyebrow">DATA INTELLIGENCE</span>
          <h1>Explore your data</h1>
          <p>Understand your datasets, visualize patterns and discover insights with AI.</p>
        </div>
        <div class="heading-icon">⌁</div>
      </header>

      @if (!sets().length) {
        <section class="empty-state">
          <div class="empty-icon">▤</div>
          <h2>No datasets available</h2>
          <p>Upload a CSV or XLSX file in your Library to start exploring your data.</p>
        </section>
      } @else {
        <section class="dataset-panel">
          <label class="dataset-select">
            <span class="eyebrow">CURRENT DATASET</span>
            <select [ngModel]="ds()?.id" (ngModelChange)="id.set($event); reset()">
              @for (d of sets(); track d.id) {
                <option [ngValue]="d.id">{{ d.name }}</option>
              }
            </select>
          </label>

          @if (ds(); as d) {
            <div class="dataset-stats">
              <div><span>Rows</span><strong>{{ d.meta?.rows ?? '—' }}</strong></div>
              <div><span>Columns</span><strong>{{ d.meta?.columns?.length ?? '—' }}</strong></div>
              <div><span>File size</span><strong>{{ size(d.size) }}</strong></div>
            </div>
          }
        </section>

        @if (ds(); as d) {
          <section class="panel">
            <div class="panel-heading">
              <div><span class="eyebrow">DATA PROFILE</span><h2>Column overview</h2></div>
              <span class="count">{{ cols().length }} columns</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Column</th><th>Data type</th><th>Unique</th><th>Missing</th><th>Range / sample</th></tr></thead>
                <tbody>
                  @for (c of cols(); track c.name) {
                    <tr>
                      <td><strong>{{ c.name }}</strong></td>
                      <td><span class="type-pill">{{ c.dtype }}</span></td>
                      <td>{{ c.unique }}</td>
                      <td>{{ c.nulls }}</td>
                      <td class="sample">{{ c.dtype === 'number' ? c.min + ' to ' + c.max : c.sample.join(', ') }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="panel">
            <div class="panel-heading">
              <div><span class="eyebrow">VISUAL EXPLORATION</span><h2>Build a chart</h2>
                <p>Choose the fields and aggregation to visualize your dataset.</p>
              </div>
              <span class="chart-icon">▥</span>
            </div>

            <form class="chart-controls" (ngSubmit)="draw()">
              <label>Chart type
                <select name="kind" [(ngModel)]="kind">
                  <option value="bar">Bar chart</option>
                  <option value="line">Line chart</option>
                  <option value="histogram">Histogram</option>
                  <option value="scatter">Scatter plot</option>
                </select>
              </label>
              <label>{{ kind() === 'scatter' ? 'X axis' : kind() === 'histogram' ? 'Numeric column' : 'Group by' }}
                <select name="x" [(ngModel)]="x">
                  @for (c of cols(); track c.name) { <option [value]="c.name">{{ c.name }}</option> }
                </select>
              </label>
              @if (kind() !== 'histogram') {
                <label>{{ kind() === 'scatter' ? 'Y axis' : 'Value' }}
                  <select name="y" [(ngModel)]="y">
                    <option [ngValue]="null">Count rows</option>
                    @for (c of nums(); track c.name) { <option [value]="c.name">{{ c.name }}</option> }
                  </select>
                </label>
              }
              @if (kind() === 'bar' || kind() === 'line') {
                <label>Aggregation
                  <select name="agg" [(ngModel)]="agg">
                    @for (a of aggs; track a) { <option [value]="a">{{ a }}</option> }
                  </select>
                </label>
              }
              <button class="primary-btn" [disabled]="!x()">Generate chart →</button>
            </form>

            @if (cfg(); as c) {
              <div class="chart-container">
                <app-chart [config]="c" label="Chart of the selected columns" />
              </div>
            } @else {
              <div class="chart-placeholder">
                <div>▥</div><strong>Your visualization will appear here</strong>
                <span>Choose your fields and generate a chart.</span>
              </div>
            }
          </section>

          <section class="insights-panel">
            <div class="insights-copy">
              <span class="eyebrow">AI-POWERED ANALYSIS</span>
              <h2>Find the story behind your data.</h2>
              <p>Let Cognify examine your dataset and suggest useful patterns, observations and questions to investigate.</p>
              <button class="primary-btn" (click)="getInsights()" [disabled]="busy()">
                {{ busy() ? 'Analyzing dataset...' : '✦ Generate insights' }}
              </button>
            </div>
            <div class="insights-art">✳</div>
          </section>

          @if (err()) { <p class="error" role="alert">{{ err() }}</p> }
          @if (insights()) {
            <section class="panel insight-results">
              <div class="panel-heading"><h2>Suggested insights</h2><span class="count">AI analysis</span></div>
              <article class="prose" [innerHTML]="html()"></article>
            </section>
          }
        }
      }
    </main>
  `,
  styles: [`
    .data-page{max-width:1120px;margin:auto;padding:28px 0 55px;color:var(--text)}
    .heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px}
    .eyebrow{font-size:10px;font-weight:750;letter-spacing:1.3px;color:var(--muted)}
    h1{font-size:clamp(27px,4vw,35px);letter-spacing:-1.2px;margin:8px 0}
    .heading p,.panel-heading p{font-size:13px;color:var(--muted);margin:0;line-height:1.6}
    .heading-icon,.chart-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;background:#eeedff;color:#7168d4;font-size:27px}
    .dataset-panel,.panel{border:1px solid var(--border);border-radius:15px;background:var(--surface);padding:22px;margin-bottom:18px}
    .dataset-panel{display:flex;justify-content:space-between;align-items:center;gap:20px}
    .dataset-select{display:flex;flex-direction:column;gap:9px;flex:1;max-width:450px}
    select{padding:11px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font:inherit;font-size:12px}
    .dataset-stats{display:flex;gap:30px}
    .dataset-stats div{display:flex;flex-direction:column;gap:5px}
    .dataset-stats span{font-size:11px;color:var(--muted)}
    .dataset-stats strong{font-size:20px}
    .panel-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:20px}
    h2{font-size:17px;margin:5px 0}
    .count,.type-pill{font-size:10px;padding:6px 9px;border-radius:20px;background:var(--bg);color:var(--muted)}
    .table-wrap{overflow-x:auto}
    table{border-collapse:collapse;width:100%;font-size:12px;text-align:left}
    th{font-size:10px;color:var(--muted);font-weight:650;letter-spacing:.5px}
    th,td{padding:13px 12px;border-bottom:1px solid var(--border);white-space:nowrap}
    td.sample{max-width:260px;overflow:hidden;text-overflow:ellipsis}
    .chart-controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;align-items:end}
    .chart-controls label{display:flex;flex-direction:column;gap:8px;font-size:11px;font-weight:650}
    .primary-btn{border:0;border-radius:9px;background:#6964c9;color:white;padding:12px 16px;font-weight:650;font-size:12px;cursor:pointer}
    .primary-btn:disabled{opacity:.5;cursor:not-allowed}
    .chart-container{height:330px;margin-top:25px;padding:15px;border:1px solid var(--border);border-radius:12px}
    .chart-placeholder{min-height:190px;margin-top:20px;border:1px dashed var(--border);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;color:var(--muted);font-size:12px}
    .chart-placeholder div{font-size:28px;color:#7771d8}
    .insights-panel{display:flex;justify-content:space-between;align-items:center;overflow:hidden;padding:26px;border-radius:16px;background:linear-gradient(120deg,#f0efff,#f7f7ff);color:#26234a;margin:20px 0}
    .insights-copy{max-width:550px}
    .insights-copy h2{font-size:21px;letter-spacing:-.5px}
    .insights-copy p{font-size:12px;line-height:1.7;color:#66627d}
    .insights-copy button{margin-top:10px}
    .insights-art{font-size:90px;color:#8a82e5;opacity:.55;padding:0 30px}
    .insight-results .prose{font-size:13px;line-height:1.75}
    .error{color:#c84c57;font-size:12px}
    .empty-state{text-align:center;padding:65px 20px;border:1px dashed var(--border);border-radius:15px}
    .empty-icon{font-size:35px;color:#7771d8}
    .empty-state h2{margin:12px 0 7px}
    .empty-state p{font-size:12px;color:var(--muted)}
    @media(max-width:800px){.chart-controls{grid-template-columns:repeat(2,minmax(0,1fr))}.dataset-panel{align-items:flex-start;flex-direction:column}.dataset-stats{width:100%;justify-content:space-between}}
    @media(max-width:500px){.data-page{padding-top:18px}.panel,.dataset-panel{padding:16px}.chart-controls{grid-template-columns:1fr}.insights-art{display:none}.dataset-stats{gap:12px}}
  `],
})
export class DataPage {
  private api = inject(Api);
  private live = inject(Live);

  aggs = ['sum', 'mean', 'count', 'median', 'min', 'max'];
  sets = computed(() => this.live.docs().filter(d => d.kind === 'dataset' && d.status === 'ready'));
  id = signal<number | null>(null);
  ds = computed(() => this.sets().find(d => d.id === (this.id() ?? this.sets()[0]?.id)) ?? null);
  cols = computed(() => this.ds()?.meta?.columns ?? []);
  nums = computed(() => this.cols().filter(c => c.dtype === 'number'));

  kind = signal('bar');
  x = signal<string | null>(null);
  y = signal<string | null>(null);
  agg = signal('sum');
  cfg = signal<ChartConfiguration | null>(null);
  err = signal('');
  busy = signal(false);
  insights = signal('');
  html = computed(() => renderMd(this.insights()));

  size(b: number) {
    return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  }

  reset() {
    this.cfg.set(null);
    this.insights.set('');
    this.x.set(null);
    this.y.set(null);
    this.err.set('');
  }

  draw() {
    const d = this.ds();
    if (!d || !this.x()) return;
    this.err.set('');
    const kind = this.kind(), x = this.x()!, y = this.y();

    this.api.chart(d.id, { kind, x, y, agg: y ? this.agg() : 'count' }).subscribe({
      next: r => this.cfg.set(this.build(kind, x, y, r)),
      error: e => { this.err.set(errMsg(e)); this.cfg.set(null); },
    });
  }

  private build(kind: string, x: string, y: string | null, r: ChartData): ChartConfiguration {
    const grid = { color: 'rgba(128,128,128,.22)' };
    const common = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };

    if (kind === 'scatter') {
      return {
        type: 'scatter',
        data: { datasets: [{ data: r.points ?? [], backgroundColor: TEAL, pointRadius: 3 }] },
        options: { ...common, scales: { x: { title: { display: true, text: x }, grid }, y: { title: { display: true, text: y ?? '' }, grid } } },
      };
    }

    const label = kind === 'histogram' ? 'Rows' : y ? `${this.agg()} of ${y}` : 'Rows';
    return {
      type: kind === 'line' ? 'line' : 'bar',
      data: { labels: r.labels, datasets: [{ label, data: r.values ?? [], backgroundColor: TEAL, borderColor: kind === 'line' ? AMBER : TEAL, tension: .25 }] },
      options: { ...common, scales: { x: { grid: { display: false }, title: { display: true, text: x } }, y: { grid, title: { display: true, text: label } } } },
    };
  }

  getInsights() {
    const d = this.ds();
    if (!d) return;
    this.busy.set(true);
    this.err.set('');
    this.api.insights(d.id).subscribe({
      next: r => { this.insights.set(r.insights); this.busy.set(false); },
      error: e => { this.err.set(errMsg(e)); this.busy.set(false); },
    });
  }
}
