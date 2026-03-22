import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ApiService, HealthSummary, SensorReading } from '../../services/api.service';
import { Subscription } from 'rxjs';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('liveChart') liveChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('healthChart') healthChartRef!: ElementRef<HTMLCanvasElement>;

  health: HealthSummary | null = null;
  sensorStatus: any = null;
  maintenance: any = null;
  rbdSummary: any = null;
  loading = true;

  private wsSub?: Subscription;
  private liveChart?: Chart;
  private healthChart?: Chart;

  // Chart data arrays — shared references so Chart.js updates in place
  private liveLabels: string[] = [];
  private liveTD1: number[] = [];
  private liveTD2: number[] = [];
  private livePD1: number[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadFastData();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initLiveChart();
      this.initHealthChart();
    }, 100);
  }

  ngOnDestroy(): void {
    this.wsSub?.unsubscribe();
    this.api.disconnectWebSocket();
    this.liveChart?.destroy();
    this.healthChart?.destroy();
  }

  loadFastData(): void {
    this.loading = true;

    // Fast: sensor status
    this.api.getSensorStatus().subscribe({
      next: s => { this.sensorStatus = s; },
      error: () => {}
    });

    // Fast: last 60 readings for chart seed
    this.api.getLatestReadings(60).subscribe({
      next: readings => {
        this.seedChart(readings);
        // Start WS after chart is seeded
        setTimeout(() => this.connectLiveFeed(), 800);
      },
      error: () => {}
    });

    // Fast: RBD graph traversal
    this.api.getRBDAnalysis().subscribe({
      next: r => { this.rbdSummary = r.summary; this.loading = false; },
      error: () => { this.loading = false; }
    });

    // Delayed: health summary (runs AR model on backend — give it time)
    setTimeout(() => {
      this.api.getHealthSummary().subscribe({
        next: h => { this.health = h; this.updateHealthChart(); },
        error: () => {}
      });
    }, 1500);

    // Most delayed: maintenance schedule
    setTimeout(() => {
      this.api.getMaintenanceSchedule().subscribe({
        next: m => { this.maintenance = m; },
        error: () => {}
      });
    }, 3000);
  }

  initLiveChart(): void {
    if (!this.liveChartRef?.nativeElement) return;
    this.liveChart = new Chart(this.liveChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: this.liveLabels,
        datasets: [
          { label: 'TD1 (°C)', data: this.liveTD1, borderColor: '#00e5a0', backgroundColor: 'rgba(0,229,160,0.07)', tension: 0.4, fill: true, pointRadius: 0, borderWidth: 1.5 },
          { label: 'TD2 (°C)', data: this.liveTD2, borderColor: '#00aaff', backgroundColor: 'rgba(0,170,255,0.07)', tension: 0.4, fill: true, pointRadius: 0, borderWidth: 1.5 },
          { label: 'PD1×50',   data: this.livePD1, borderColor: '#ff6b35', backgroundColor: 'rgba(255,107,53,0.07)', tension: 0.4, fill: true, pointRadius: 0, borderWidth: 1.5 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,          // completely disabled — no per-frame work
        plugins: {
          legend: { labels: { color: '#e8eaf0', font: { family: 'Space Mono', size: 10 } } }
        },
        scales: {
          x: { ticks: { color: '#5a6070', maxTicksLimit: 8, font: { family: 'Space Mono', size: 9 } }, grid: { color: '#1e2535' } },
          y: { ticks: { color: '#5a6070', font: { family: 'Space Mono', size: 9 } }, grid: { color: '#1e2535' } }
        }
      }
    });
  }

  initHealthChart(): void {
    if (!this.healthChartRef?.nativeElement) return;
    this.healthChart = new Chart(this.healthChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Health', 'Risk'],
        datasets: [{ data: [75, 25], backgroundColor: ['#00e5a0', '#1e2535'], borderWidth: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '75%', animation: false,
        plugins: { legend: { display: false } }
      }
    });
  }

  updateHealthChart(): void {
    if (!this.healthChart || !this.health) return;
    const score = this.health.overallHealthScore;
    this.healthChart.data.datasets[0].data = [score, 100 - score];
    this.healthChart.update('none');
  }

  seedChart(readings: SensorReading[]): void {
    readings.forEach(r => {
      this.liveLabels.push(r.date?.slice(0, 8) || '');
      this.liveTD1.push(r.TD1);
      this.liveTD2.push(r.TD2);
      this.livePD1.push(+(r.PD1 * 50).toFixed(2));
    });
    this.liveChart?.update('none');
  }

  connectLiveFeed(): void {
    this.wsSub = this.api.connectWebSocket().subscribe(msg => {
      if (msg.type !== 'sensor_update') return;
      const d = msg.data;
      const MAX = 80;

      // Update sensor status display
      this.sensorStatus = {
        TD1: { value: d.TD1, trend: 'stable', unit: '°C' },
        TD2: { value: d.TD2, trend: 'stable', unit: '°C' },
        PD1: { value: d.PD1, trend: 'stable', unit: 'bar' },
      };

      // Append to chart arrays
      this.liveLabels.push(d.date?.slice(0, 8) || '');
      this.liveTD1.push(d.TD1);
      this.liveTD2.push(d.TD2);
      this.livePD1.push(+(d.PD1 * 50).toFixed(2));

      if (this.liveLabels.length > MAX) {
        this.liveLabels.shift();
        this.liveTD1.shift();
        this.liveTD2.shift();
        this.livePD1.shift();
      }

      // 'none' skips animation — critical for performance
      this.liveChart?.update('none');
    });
  }

  get channelEntries() { return this.health ? Object.entries(this.health.channels) : []; }
  getStatusIcon(s: string): string { return s === 'healthy' ? '✓' : s === 'warning' ? '⚠' : '✕'; }
  getUrgencyClass(u: string): string {
    const m: any = { immediate: 'critical', soon: 'warning', scheduled: 'info', routine: 'healthy' };
    return m[u] || 'healthy';
  }
}
