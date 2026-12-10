
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth, errMsg } from '../core/api';

@Component({
  imports: [FormsModule],
  template: `
    <main class="auth-page">
      <section class="auth-visual">
        <a class="brand" routerLink="/login">✳ Cognify</a>
        <div class="visual-content">
          <span class="visual-eyebrow">YOUR KNOWLEDGE. CONNECTED.</span>
          <h1>Make sense of<br/>everything you know.</h1>
          <p>One intelligent workspace for your documents, data and ideas. Find answers, uncover insights and turn information into action.</p>
          <div class="visual-art">
            <div class="art-orbit orbit-one"></div>
            <div class="art-orbit orbit-two"></div>
            <div class="art-core">✳</div>
            <div class="art-node node-one">▤</div>
            <div class="art-node node-two">⌁</div>
            <div class="art-node node-three">✦</div>
          </div>
        </div>
        <span class="visual-footer">AI-powered document intelligence</span>
      </section>

      <section class="auth-main">
        <div class="auth-card">
          <div class="mobile-brand">✳ Cognify</div>
          <span class="eyebrow">{{ mode() === 'login' ? 'WELCOME BACK' : 'GET STARTED' }}</span>
          <h2>{{ mode() === 'login' ? 'Sign in to Cognify' : 'Create your account' }}</h2>
          <p class="subtitle">
            {{ mode() === 'login'
              ? 'Continue exploring your knowledge workspace.'
              : 'Set up your account and build your knowledge workspace.' }}
          </p>

          <form (ngSubmit)="submit()">
            @if (mode() === 'register') {
              <label>
                <span>FULL NAME</span>
                <input name="name" [(ngModel)]="name" required autocomplete="name" placeholder="Your name" />
              </label>
            }
            <label>
              <span>EMAIL ADDRESS</span>
              <input name="email" type="email" [(ngModel)]="email" required autocomplete="email" placeholder="you@example.com" />
            </label>
            <label>
              <span>PASSWORD</span>
              <input name="pw" type="password" [(ngModel)]="password" required minlength="8"
                [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                placeholder="At least 8 characters" />
            </label>

            @if (err()) { <p class="error" role="alert">{{ err() }}</p> }

            <button class="submit-btn" [disabled]="busy()">
              {{ busy() ? 'Please wait...' : mode() === 'login' ? 'Sign in →' : 'Create account →' }}
            </button>
          </form>

          <div class="switch-mode">
            {{ mode() === 'login' ? 'New to Cognify?' : 'Already have an account?' }}
            <button type="button" (click)="switchMode()">
              {{ mode() === 'login' ? 'Create an account' : 'Sign in' }}
            </button>
          </div>
          <div class="auth-note">Your documents stay in your own workspace.</div>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100vh}
    .auth-page{min-height:100vh;display:grid;grid-template-columns:1.05fr .95fr;background:var(--surface);color:var(--text)}
    .auth-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:35px 8%;background:linear-gradient(145deg,#25244b,#39356f 55%,#625bb0);color:white}
    .brand{font-size:19px;font-weight:750;letter-spacing:-.5px;color:white;text-decoration:none}
    .visual-content{max-width:500px;margin:auto 0}
    .visual-eyebrow,.eyebrow{font-size:10px;font-weight:750;letter-spacing:1.5px;color:#a8a4f2}
    .visual-content h1{font-size:clamp(36px,5vw,58px);letter-spacing:-2.2px;line-height:1.08;margin:18px 0}
    .visual-content p{font-size:14px;line-height:1.8;color:#d0cfea;max-width:410px}
    .visual-art{height:260px;max-width:390px;position:relative;margin-top:28px;display:grid;place-items:center}
    .art-orbit{position:absolute;border:1px solid rgba(255,255,255,.2);border-radius:50%;transform:rotate(-25deg)}
    .orbit-one{width:270px;height:150px}
    .orbit-two{width:360px;height:210px;transform:rotate(35deg)}
    .art-core{width:85px;height:85px;border-radius:27px;display:grid;place-items:center;background:linear-gradient(145deg,#aaa4ff,#756cda);box-shadow:0 15px 65px #19173d;font-size:39px;z-index:2}
    .art-node{position:absolute;width:43px;height:43px;border:1px solid rgba(255,255,255,.3);border-radius:13px;background:#47427f;display:grid;place-items:center;font-size:18px}
    .node-one{top:20px;left:55px}.node-two{right:35px;top:75px}.node-three{bottom:15px;left:115px}
    .visual-footer{font-size:10px;color:#bcb9dc;letter-spacing:.5px}
    .auth-main{display:grid;place-items:center;padding:35px}
    .auth-card{width:100%;max-width:390px}
    .auth-card .eyebrow{color:#7771d8}
    .auth-card h2{font-size:27px;letter-spacing:-.8px;margin:12px 0 8px}
    .subtitle{font-size:12px;color:var(--muted);line-height:1.7;margin:0 0 30px}
    form{display:flex;flex-direction:column;gap:18px}
    label{display:flex;flex-direction:column;gap:8px}
    label span{font-size:10px;font-weight:750;letter-spacing:.8px;color:var(--muted)}
    input{width:100%;box-sizing:border-box;padding:13px;border:1px solid var(--border);border-radius:9px;background:var(--bg);color:var(--text);font:inherit;font-size:12px}
    input:focus{outline:2px solid rgba(112,105,220,.2);border-color:#7771d8}
    .submit-btn{margin-top:5px;padding:14px;border:0;border-radius:9px;background:#6964c9;color:white;font-size:13px;font-weight:650;cursor:pointer}
    .submit-btn:disabled{opacity:.5;cursor:not-allowed}
    .error{color:#c84c57;font-size:12px;margin:0}
    .switch-mode{text-align:center;margin-top:24px;font-size:12px;color:var(--muted)}
    .switch-mode button{border:0;background:transparent;color:#7068d1;font:inherit;font-weight:700;cursor:pointer}
    .auth-note{text-align:center;border-top:1px solid var(--border);margin-top:35px;padding-top:18px;font-size:10px;color:var(--muted)}
    .mobile-brand{display:none}
    @media(max-width:850px){.auth-page{grid-template-columns:1fr}.auth-visual{display:none}.auth-main{min-height:100vh}.mobile-brand{display:block;font-size:19px;font-weight:750;color:#7068d1;margin-bottom:40px}}
    @media(max-width:480px){.auth-main{padding:25px}.auth-card h2{font-size:24px}}
  `],
})
export class LoginPage {
  private auth = inject(Auth);
  private router = inject(Router);

  mode = signal<'login' | 'register'>('login');
  name = signal('');
  email = signal('');
  password = signal('');
  err = signal('');
  busy = signal(false);

  switchMode() {
    this.mode.set(this.mode() === 'login' ? 'register' : 'login');
    this.err.set('');
  }

  submit() {
    this.busy.set(true);
    this.err.set('');

    const req = this.mode() === 'login'
      ? this.auth.login(this.email(), this.password())
      : this.auth.register(this.name(), this.email(), this.password());

    req.subscribe({
      next: () => this.router.navigateByUrl('/ask'),
      error: e => {
        this.err.set(errMsg(e));
        this.busy.set(false);
      },
    });
  }
}
