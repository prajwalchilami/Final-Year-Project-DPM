import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { RbdBuilderComponent } from './components/rbd-builder/rbd-builder.component';
import { FailurePredictorComponent } from './components/failure-predictor/failure-predictor.component';
import { CostAnalyzerComponent } from './components/cost-analyzer/cost-analyzer.component';
import { ReportCenterComponent } from './components/report-center/report-center.component';

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'rbd-builder', component: RbdBuilderComponent },
  { path: 'failure-predictor', component: FailurePredictorComponent },
  { path: 'cost-analyzer', component: CostAnalyzerComponent },
  { path: 'report-center', component: ReportCenterComponent },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
