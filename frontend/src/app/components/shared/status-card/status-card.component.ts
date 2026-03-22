import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-card',
  template: `
    <div class="status-card" [class]="'status-' + status">
      <div class="card-header">
        <span class="card-icon">{{ icon }}</span>
        <span class="card-label">{{ label }}</span>
        <span class="card-status-badge">{{ status }}</span>
      </div>
      <div class="card-value">{{ value }}</div>
      <div class="card-sub">{{ subtitle }}</div>
    </div>
  `,
  styles: [`
    .status-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      position: relative;
      overflow: hidden;
    }
    .status-card::before {
      content: '';
      position: absolute;
      left: 0; top: 0; bottom: 0; width: 3px;
    }
    .status-healthy::before { background: var(--accent); }
    .status-warning::before { background: var(--warn); }
    .status-critical::before { background: var(--accent3); }

    .card-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
    .card-icon { font-size: 16px; }
    .card-label { font-family: 'Space Mono', monospace; font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: var(--muted); flex: 1; }
    .card-status-badge { font-family: 'Space Mono', monospace; font-size: 9px; padding: 2px 6px; border-radius: 2px; text-transform: uppercase; font-weight: 700; }
    .status-healthy .card-status-badge { background: rgba(0,229,160,0.15); color: var(--accent); }
    .status-warning .card-status-badge { background: rgba(255,204,0,0.15); color: var(--warn); }
    .status-critical .card-status-badge { background: rgba(255,107,53,0.15); color: var(--accent3); }

    .card-value { font-family: 'Syne', sans-serif; font-size: 28px; font-weight: 800; color: var(--text); }
    .card-sub { font-family: 'Space Mono', monospace; font-size: 10px; color: var(--muted); margin-top: 2px; }
  `]
})
export class StatusCardComponent {
  @Input() label = '';
  @Input() value = '';
  @Input() subtitle = '';
  @Input() icon = '◎';
  @Input() status: 'healthy' | 'warning' | 'critical' = 'healthy';
}

// ─────────────────────────────────────────────────

@Component({
  selector: 'app-sensor-gauge',
  template: `
    <div class="gauge-wrap">
      <div class="gauge-label">{{ label }}</div>
      <div class="gauge-value">{{ value | number:'1.2-2' }}<span class="unit">{{ unit }}</span></div>
      <div class="gauge-bar">
        <div class="gauge-fill" [style.width.%]="pct" [class]="statusClass"></div>
      </div>
      <div class="gauge-range">
        <span>{{ min }}</span>
        <span class="trend" [class]="trend">{{ trendIcon }}</span>
        <span>{{ max }}</span>
      </div>
    </div>
  `,
  styles: [`
    .gauge-wrap { padding: 12px 16px; background: var(--surface2); border: 1px solid var(--border); border-radius: 6px; }
    .gauge-label { font-family: 'Space Mono', monospace; font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: var(--muted); margin-bottom: 4px; }
    .gauge-value { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; color: var(--text); }
    .unit { font-size: 12px; color: var(--muted); margin-left: 3px; }
    .gauge-bar { height: 4px; background: var(--border); border-radius: 2px; margin: 8px 0 4px; }
    .gauge-fill { height: 100%; border-radius: 2px; transition: width 0.5s ease; }
    .gauge-fill.healthy { background: var(--accent); }
    .gauge-fill.warning { background: var(--warn); }
    .gauge-fill.critical { background: var(--accent3); }
    .gauge-range { display: flex; justify-content: space-between; font-family: 'Space Mono', monospace; font-size: 9px; color: var(--muted); }
    .trend.rising { color: var(--accent3); }
    .trend.falling { color: var(--accent2); }
    .trend.stable { color: var(--accent); }
  `]
})
export class SensorGaugeComponent {
  @Input() label = '';
  @Input() value = 0;
  @Input() min = 0;
  @Input() max = 100;
  @Input() unit = '';
  @Input() trend: 'rising' | 'falling' | 'stable' = 'stable';
  @Input() status: 'healthy' | 'warning' | 'critical' = 'healthy';

  get pct(): number {
    return Math.min(100, Math.max(0, ((this.value - this.min) / (this.max - this.min)) * 100));
  }

  get statusClass(): string { return this.status; }

  get trendIcon(): string {
    return this.trend === 'rising' ? '↑' : this.trend === 'falling' ? '↓' : '→';
  }
}
