import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';


import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Components
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { RbdBuilderComponent } from './components/rbd-builder/rbd-builder.component';
import { FailurePredictorComponent } from './components/failure-predictor/failure-predictor.component';
import { CostAnalyzerComponent } from './components/cost-analyzer/cost-analyzer.component';
import { ReportCenterComponent } from './components/report-center/report-center.component';
import { NavbarComponent } from './components/shared/navbar/navbar.component';
import { StatusCardComponent } from './components/shared/status-card/status-card.component';
import { SensorGaugeComponent } from './components/shared/sensor-gauge/sensor-gauge.component';

@NgModule({
  declarations: [
    AppComponent,
    DashboardComponent,
    RbdBuilderComponent,
    FailurePredictorComponent,
    CostAnalyzerComponent,
    ReportCenterComponent,
    NavbarComponent,
    StatusCardComponent,
    SensorGaugeComponent,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    AppRoutingModule,
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}
