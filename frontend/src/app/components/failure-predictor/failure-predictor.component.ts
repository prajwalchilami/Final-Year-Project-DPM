import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface ChannelHealth {
  status: string;
  failureProbability: number;
  anomalyCount: number;
  latestValue: number;
  mean: number;
  std: number;
}

@Component({
  selector: 'app-failure-predictor',
  templateUrl: './failure-predictor.component.html',
  styleUrls: ['./failure-predictor.component.scss']
})
export class FailurePredictorComponent implements OnInit, AfterViewInit {
  @ViewChild('forecastChart') chartRef!: ElementRef<HTMLCanvasElement>;

  activeChannel: 'TD1' | 'TD2' | 'PD1' = 'TD1';
  forecastDays = 90;
  forecastData: any = null;
  loading = false;
  health: any = null;
  channelEntries: [string, ChannelHealth][] = [];
  private chart?: Chart;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getHealthSummary().subscribe(h => {
      this.health = h;
      this.channelEntries = Object.entries(h.channels) as [string, ChannelHealth][];
    });
  }

  ngAfterViewInit(): void {
    this.loadForecast();
  }

  loadForecast(): void {
    this.loading = true;
    this.api.getForecast(this.activeChannel, this.forecastDays).subscribe({
      next: data => {
        this.forecastData = data;
        this.loading = false;
        setTimeout(() => this.buildChart(data), 50);
      },
      error: () => { this.loading = false; }
    });
  }

  setChannel(ch: 'TD1' | 'TD2' | 'PD1'): void {
    this.activeChannel = ch;
    this.loadForecast();
  }

  buildChart(data: any): void {
    if (!this.chartRef) return;
    this.chart?.destroy();

    const histLabels = data.historical.dates;
    const forecastLabels = data.forecast.dates;
    const allLabels = [...histLabels, ...forecastLabels];
    const historicalPadded = [...data.historical.values, ...new Array(forecastLabels.length).fill(null)];
    const forecastPadded = [...new Array(histLabels.length).fill(null), ...data.forecast.values];
    const trendPadded = [...data.historical.trend, ...new Array(forecastLabels.length).fill(null)];

    const anomalyData = new Array(allLabels.length).fill(null);
    data.anomalies.forEach((a: any) => {
      if (a.index < histLabels.length) anomalyData[a.index] = data.historical.values[a.index];
    });

    this.chart = new Chart(this.chartRef.nativeElement, {
      type: 'line',
      data: {
        labels: allLabels,
        datasets: [
          {
            label: `${this.activeChannel} Historical`,
            data: historicalPadded,
            borderColor: '#00e5a0',
            backgroundColor: 'rgba(0,229,160,0.05)',
            fill: true, tension: 0.3, pointRadius: 0, borderWidth: 1.5
          },
          {
            label: 'Trend',
            data: trendPadded,
            borderColor: '#00aaff',
            borderDash: [6, 3],
            fill: false, tension: 0.3, pointRadius: 0, borderWidth: 1
          },
          {
            label: `Forecast (${this.forecastDays}d)`,
            data: forecastPadded,
            borderColor: '#ff6b35',
            backgroundColor: 'rgba(255,107,53,0.08)',
            fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2,
            borderDash: [4, 2]
          },
          {
            label: 'Anomalies',
            data: anomalyData,
            borderColor: '#ffcc00',
            backgroundColor: '#ffcc00',
            pointRadius: 5,
            pointStyle: 'triangle',
            showLine: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: '#e8eaf0', font: { family: 'Space Mono', size: 10 } } },
          tooltip: {
            backgroundColor: '#181d2a',
            borderColor: '#1e2535',
            borderWidth: 1,
            titleColor: '#e8eaf0',
            bodyColor: '#5a6070'
          }
        },
        scales: {
          x: {
            ticks: { color: '#5a6070', maxTicksLimit: 10, font: { family: 'Space Mono', size: 9 } },
            grid: { color: '#1e2535' }
          },
          y: {
            ticks: { color: '#5a6070', font: { family: 'Space Mono', size: 9 } },
            grid: { color: '#1e2535' }
          }
        }
      }
    });
  }

  get channelUnit(): string { return this.activeChannel === 'PD1' ? 'bar' : '°C'; }
}
