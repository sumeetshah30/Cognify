
import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth, Chat, Hist, Live } from '../core/api';
import { Theme } from '../core/theme';
import { Icon } from './icon';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  template: `
    <div class="app" [class.nav-open]="open()">
      <div class="backdrop" (click)="open.set(false)"></div>

      <aside class="side" aria-label="Sidebar">
        <div class="side-top">
          <a class="brand" routerLink="/ask" (click)="newChat()">
            <span class="brand-mark">✳</span>
            <span>Cognify<small>INTELLIGENCE WORKSPACE</small></span>
          </a>
          <button class="icon-btn mobile-close" (click)="open.set(false)" aria-label="Close sidebar">
            <app-icon name="x" />
          </button>
          <button class="icon-btn desktop-new" (click)="newChat()" aria-label="New chat">
            <app-icon name="edit" />
          </button>
        </div>

        <button class="new-chat" (click)="newChat()">
          <app-icon name="plus" />
          <span>New conversation</span>
          <span class="shortcut">⌘ K</span>
        </button>

        <div class="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation" (click)="open.set(false)">
          @for (n of nav; track n.path) {
            <a [routerLink]="n.path" routerLinkActive="active">
              <app-icon [name]="n.icon" />
              <span>{{ n.label }}</span>
              @if (n.path === '/agent') { <span class="nav-new">AI</span> }
            </a>
          }
        </nav>

        <div class="history-area">
          <div class="history-heading">
            <span>RECENT CONVERSATIONS</span>
          </div>
          <ul class="hist-list">
            @for (h of chat.history(); track h.id) {
              <li>
                <button (click)="openChat(h)" [title]="h.question">
                  <app-icon name="chat" />
                  <span>{{ h.question }}</span>
                </button>
              </li>
            } @empty {
              <li class="hist-empty">Your conversations will appear here.</li>
            }
          </ul>
        </div>

        <div class="side-foot">
          <span class="avatar" aria-hidden="true">{{ initial() }}</span>
          <span class="who">
            <strong>{{ auth.user()?.name }}</strong>
            <small class="live" [class.on]="live.connected()">
              <span></span>{{ live.connected() ? 'Connected' : 'Reconnecting' }}
            </small>
          </span>
          <button class="icon-btn" (click)="theme.toggle()"
            [attr.aria-label]="theme.mode() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'">
            <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" />
          </button>
          <button class="icon-btn" (click)="logout()" aria-label="Sign out">
            <app-icon name="logout" />
          </button>
        </div>
      </aside>

      <div class="content">
        <header class="topbar">
          <button class="icon-btn menu-trigger" (click)="open.set(true)" aria-label="Open sidebar">
            <app-icon name="menu" />
          </button>
          <div class="topbar-title">
            <span class="topbar-brand">Cognify</span>
            <span class="topbar-divider">/</span>
            <span class="topbar-section">{{ currentSection() }}</span>
          </div>
          <button class="icon-btn topbar-new" (click)="newChat()" aria-label="New conversation">
            <app-icon name="edit" />
          </button>
        </header>

        <main class="main">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    :host{display:block;min-height:100vh}
.app{--side-width:255px;display:block;height:100vh;height:100dvh;min-height:0;background:var(--bg);color:var(--text)}    .side{position:fixed;z-index:30;left:0;top:0;bottom:0;width:var(--side-width);display:flex;flex-direction:column;padding:20px 15px 13px;background:var(--surface);border-right:1px solid var(--border);box-sizing:border-box}
    .side-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 3px 22px}
    .brand{display:flex;align-items:center;gap:10px;color:var(--text);text-decoration:none;font-size:17px;font-weight:800;letter-spacing:-.5px}
    .brand-mark{width:35px;height:35px;display:grid;place-items:center;border-radius:11px;background:#eeedff;color:#7068d1;font-size:22px}
    .brand small{display:block;font-size:8px;letter-spacing:1px;font-weight:650;color:var(--muted);margin-top:3px}
    .icon-btn{width:34px;height:34px;display:grid;place-items:center;border:0;border-radius:9px;background:transparent;color:var(--muted);cursor:pointer}
    .icon-btn:hover{background:var(--bg);color:var(--text)}
    .new-chat{display:flex;align-items:center;gap:10px;width:100%;padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);font:inherit;font-size:12px;font-weight:650;text-align:left;cursor:pointer}
    .new-chat:hover{border-color:#8982dc;background:rgba(112,105,220,.04)}
    .new-chat app-icon{color:#7169d2}
    .shortcut{margin-left:auto;font-size:9px;color:var(--muted);padding:3px 5px;border:1px solid var(--border);border-radius:5px}
    .nav-label,.history-heading{font-size:9px;font-weight:750;letter-spacing:1.2px;color:var(--muted);padding:25px 9px 9px}
    nav{display:flex;flex-direction:column;gap:4px}
    nav a{display:flex;align-items:center;gap:11px;padding:10px;border-radius:9px;text-decoration:none;color:var(--muted);font-size:12px;font-weight:550;transition:background .15s,color .15s}
    nav a:hover{background:var(--bg);color:var(--text)}
    nav a.active{background:rgba(112,105,220,.1);color:#7068d1;font-weight:700}
    nav a app-icon{width:17px;height:17px}
    .nav-new{margin-left:auto;font-size:8px;font-weight:750;letter-spacing:.5px;padding:3px 5px;border-radius:5px;background:#eeedff;color:#7068d1}
    .history-area{min-height:0;flex:1;overflow-y:auto;margin-top:8px}
    .history-heading{padding-top:19px}
    .hist-list{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:3px}
    .hist-list li button{width:100%;display:flex;align-items:center;gap:9px;padding:9px;border:0;border-radius:8px;background:transparent;color:var(--muted);font:inherit;font-size:11px;text-align:left;cursor:pointer}
    .hist-list li button:hover{background:var(--bg);color:var(--text)}
    .hist-list li button app-icon{flex-shrink:0;opacity:.65}
    .hist-list li button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .hist-empty{padding:9px;color:var(--muted);font-size:10px;line-height:1.6}
    .side-foot{display:flex;align-items:center;gap:9px;padding:13px 2px 0;border-top:1px solid var(--border)}
    .avatar{width:32px;height:32px;display:grid;place-items:center;flex-shrink:0;border-radius:50%;background:#eeedff;color:#6d65ce;font-size:12px;font-weight:750}
    .who{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
    .who strong{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .live{display:flex;align-items:center;gap:5px;font-size:9px;color:var(--muted)}
    .live span{width:6px;height:6px;border-radius:50%;background:#d99b35}
    .live.on span{background:#18a477}
    .content{margin-left:var(--side-width);min-height:100vh;min-width:0}
    .topbar{height:58px;position:sticky;top:0;z-index:15;display:flex;align-items:center;gap:12px;padding:0 27px;border-bottom:1px solid var(--border);background:var(--surface);box-sizing:border-box}
    .topbar-title{display:flex;align-items:center;gap:9px;font-size:11px}
    .topbar-brand{font-weight:750}
    .topbar-divider{color:var(--border)}
    .topbar-section{color:var(--muted)}
    .topbar-new{margin-left:auto}
    .main{padding:0 30px;min-width:0}
    .menu-trigger,.mobile-close{display:none}
    .backdrop{display:none}
    @media(max-width:800px){
      .side{transform:translateX(-100%);transition:transform .25s ease;box-shadow:none}
      .app.nav-open .side{transform:translateX(0);box-shadow:15px 0 45px rgba(0,0,0,.12)}
      .app.nav-open .backdrop{display:block;position:fixed;inset:0;z-index:25;background:rgba(15,18,35,.35)}
      .content{margin-left:0}
      .menu-trigger,.mobile-close{display:grid}
      .desktop-new{display:none}
      .topbar{padding:0 15px}
      .main{padding:0 18px}
    }
    @media(max-width:480px){.main{padding:0 14px}.topbar{height:53px}}
  `],
})
export class Shell {
  auth = inject(Auth);
  live = inject(Live);
  chat = inject(Chat);
  theme = inject(Theme);
  private router = inject(Router);

  open = signal(false);

  nav = [
    { path: '/library', label: 'Library', icon: 'folder' },
    { path: '/compare', label: 'Compare', icon: 'columns' },
    { path: '/data', label: 'Data', icon: 'chart' },
    { path: '/agent', label: 'Agent', icon: 'spark' },
    { path: '/reports', label: 'Reports', icon: 'doc' },
  ];

  currentSection() {
    const path = this.router.url.split('?')[0];
    if (path === '/ask' || path === '/') return 'Ask';
    return this.nav.find(n => path.startsWith(n.path))?.label ?? 'Workspace';
  }

  constructor() {
    effect(() => {
      if (this.auth.token()) {
        this.live.start();
        this.chat.refresh();
      }
    });
  }

  initial() {
    return (this.auth.user()?.name ?? '?').trim().charAt(0).toUpperCase();
  }

  newChat() {
    this.chat.reset();
    this.open.set(false);
    this.router.navigateByUrl('/ask');
  }

  openChat(h: Hist) {
    this.chat.open(h);
    this.open.set(false);
    this.router.navigateByUrl('/ask');
  }

  logout() {
    this.live.stop();
    this.chat.messages.set([]);
    this.chat.history.set([]);
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
