import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <app-navbar></app-navbar>
    <main class="app-main">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .app-main {
      margin-left: 240px;
      min-height: 100vh;
      background: var(--bg);
      padding: 24px;
    }
    @media (max-width: 768px) {
      .app-main { margin-left: 0; padding: 12px; }
    }
  `]
})
export class AppComponent {
  title = 'DPM AI Platform';
}
