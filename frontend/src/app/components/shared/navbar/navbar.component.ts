import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {
  currentRoute = '';

  navItems = [
    { path: '/dashboard',          icon: '⬡', label: 'Dashboard',         sublabel: 'Overview' },
    { path: '/rbd-builder',        icon: '◈', label: 'RBD Builder',        sublabel: 'Diagram Editor' },
    { path: '/failure-predictor',  icon: '◎', label: 'Failure Predictor',  sublabel: 'AI Forecasting' },
    { path: '/cost-analyzer',      icon: '◆', label: 'Cost Analyzer',      sublabel: 'Repair Paths' },
    { path: '/report-center',      icon: '▤', label: 'Report Center',      sublabel: 'Export & Docs' },
  ];

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => this.currentRoute = e.url);
    this.currentRoute = this.router.url;
  }

  isActive(path: string): boolean {
    return this.currentRoute.startsWith(path);
  }
}
