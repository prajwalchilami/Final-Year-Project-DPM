import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-report-center',
  templateUrl: './report-center.component.html',
  styleUrls: ['./report-center.component.scss']
})
export class ReportCenterComponent implements OnInit {
  report: any = null;
  loading = true;
  copySuccess = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.loadReport(); }

  loadReport(): void {
    this.loading = true;
    this.api.getReport().subscribe({
      next: r => { this.report = r; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  downloadReport(): void {
    window.open(this.api.getReportDownloadUrl(), '_blank');
  }

  copyReport(): void {
    if (!this.report?.text) return;
    navigator.clipboard.writeText(this.report.text).then(() => {
      this.copySuccess = true;
      setTimeout(() => this.copySuccess = false, 2000);
    });
  }
}
