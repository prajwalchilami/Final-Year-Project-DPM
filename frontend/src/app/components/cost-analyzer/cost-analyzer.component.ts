import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-cost-analyzer',
  templateUrl: './cost-analyzer.component.html',
  styleUrls: ['./cost-analyzer.component.scss']
})
export class CostAnalyzerComponent implements OnInit, AfterViewInit {
  @ViewChild('costChart') costChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('riskChart') riskChartRef!: ElementRef<HTMLCanvasElement>;

  analysis: any = null;
  loading = true;
  private costChart?: Chart;
  private riskChart?: Chart;

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.loadData(); }
  ngAfterViewInit(): void {}

  loadData(): void {
    this.api.getRBDAnalysis().subscribe({
      next: a => {
        this.analysis = a;
        this.loading = false;
        setTimeout(() => this.buildCharts(a), 100);
      },
      error: () => { this.loading = false; }
    });
  }

  buildCharts(a: any): void {
    if (!this.costChartRef || !this.riskChartRef) return;
    this.costChart?.destroy();
    this.riskChart?.destroy();

    const barOpts: any = {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#181d2a', titleColor: '#e8eaf0', bodyColor: '#5a6070' } },
      scales: {
        x: { ticks: { color: '#5a6070', font: { family: 'Space Mono', size: 9 } }, grid: { color: '#1e2535' } },
        y: { ticks: { color: '#e8eaf0', font: { family: 'Space Mono', size: 9 } }, grid: { color: '#1e2535' } }
      }
    };

    const paths = a.costPaths.slice(0, 10);
    this.costChart = new Chart(this.costChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: paths.map((_: any, i: number) => `Path ${i + 1}`),
        datasets: [{
          data: paths.map((p: any) => p.cost),
          backgroundColor: paths.map((p: any) => p.cost === a.summary.minCost ? 'rgba(0,229,160,0.7)' : 'rgba(255,107,53,0.4)'),
          borderColor: paths.map((p: any) => p.cost === a.summary.minCost ? '#00e5a0' : '#ff6b35'),
          borderWidth: 1
        }]
      },
      options: barOpts
    });

    const risk = a.riskRanking.slice(0, 8);
    this.riskChart = new Chart(this.riskChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: risk.map((r: any) => r.MachineId),
        datasets: [{ data: risk.map((r: any) => r.riskScore), backgroundColor: 'rgba(255,204,0,0.4)', borderColor: '#ffcc00', borderWidth: 1 }]
      },
      options: barOpts
    });
  }
}
