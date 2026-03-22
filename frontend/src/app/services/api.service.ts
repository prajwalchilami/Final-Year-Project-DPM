import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface Equipment {
  Id: number;
  MachineId: string;
  Description: string;
  FailureRate: number;
  MDT: number;
  AssetCost: number;
  RepairCost: number;
  type: 'node' | 'machine';
}

export interface Edge {
  Id: number;
  EdgeName: string;
  Src: string;
  Destination: string;
  GateType: number;
  SrcId: number;
  DestinationId: number;
  Cost: number;
}

export interface CostPath {
  path: number[];
  labels: string[];
  cost: number;
}

export interface RBDPath {
  steps: { ids: number[]; labels: string[]; isCombo: boolean }[];
}

export interface RBDAnalysis {
  costPaths: CostPath[];
  rbdPaths: RBDPath[];
  adjList: Record<number, { id: number; name: string }[]>;
  layers: number[][];
  riskRanking: any[];
  summary: {
    totalEquipment: number;
    totalEdges: number;
    totalCostPaths: number;
    totalRBDPaths: number;
    minCost: number;
    systemReliability: number;
    optimalPathLabels: string[];
  };
}

export interface HealthSummary {
  overallHealthScore: number;
  channels: Record<string, {
    mean: number;
    std: number;
    failureProbability: number;
    anomalyCount: number;
    status: 'healthy' | 'warning' | 'critical';
    latestValue: number;
  }>;
}

export interface SensorReading {
  date: string;
  TD1: number;
  TD2: number;
  PD1: number;
  timestamp?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private BASE = '/api';
  private wsSubject = new Subject<any>();
  private ws: WebSocket | null = null;

  constructor(private http: HttpClient) {}

  // ── Equipment ──────────────────────────────────────
  getEquipment(): Observable<Equipment[]> {
    return this.http.get<ApiResponse<Equipment[]>>(`${this.BASE}/equipment`)
      .pipe(map(r => r.data));
  }

  getEdges(): Observable<Edge[]> {
    return this.http.get<ApiResponse<Edge[]>>(`${this.BASE}/equipment/edges`)
      .pipe(map(r => r.data));
  }

  addEquipment(data: Partial<Equipment>): Observable<Equipment> {
    return this.http.post<ApiResponse<Equipment>>(`${this.BASE}/equipment`, data)
      .pipe(map(r => r.data));
  }

  updateEquipment(id: number, data: Partial<Equipment>): Observable<Equipment> {
    return this.http.put<ApiResponse<Equipment>>(`${this.BASE}/equipment/${id}`, data)
      .pipe(map(r => r.data));
  }

  deleteEquipment(id: number): Observable<Equipment> {
    return this.http.delete<ApiResponse<Equipment>>(`${this.BASE}/equipment/${id}`)
      .pipe(map(r => r.data));
  }

  addEdge(data: Partial<Edge>): Observable<Edge> {
    return this.http.post<ApiResponse<Edge>>(`${this.BASE}/equipment/edges`, data)
      .pipe(map(r => r.data));
  }

  deleteEdge(id: number): Observable<Edge> {
    return this.http.delete<ApiResponse<Edge>>(`${this.BASE}/equipment/edges/${id}`)
      .pipe(map(r => r.data));
  }

  resetEquipment(): Observable<any> {
    return this.http.post(`${this.BASE}/equipment/reset`, {});
  }

  // ── RBD ──────────────────────────────────────────
  getRBDAnalysis(): Observable<RBDAnalysis> {
    return this.http.get<ApiResponse<RBDAnalysis>>(`${this.BASE}/rbd/analyze`)
      .pipe(map(r => r.data));
  }

  getRiskRanking(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.BASE}/rbd/risk`)
      .pipe(map(r => r.data));
  }

  // ── Prediction ────────────────────────────────────
  getHealthSummary(): Observable<HealthSummary> {
    return this.http.get<ApiResponse<HealthSummary>>(`${this.BASE}/prediction/health`)
      .pipe(map(r => r.data));
  }

  getForecast(channel: string, days: number = 90): Observable<any> {
    const params = new HttpParams().set('channel', channel).set('days', days.toString());
    return this.http.get<ApiResponse<any>>(`${this.BASE}/prediction/forecast`, { params })
      .pipe(map(r => r.data));
  }

  getMaintenanceSchedule(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.BASE}/prediction/maintenance`)
      .pipe(map(r => r.data));
  }

  getAnomalies(channel: string): Observable<any> {
    const params = new HttpParams().set('channel', channel);
    return this.http.get<ApiResponse<any>>(`${this.BASE}/prediction/anomalies`, { params })
      .pipe(map(r => r.data));
  }

  // ── Sensor ────────────────────────────────────────
  getSensorStatus(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.BASE}/sensor/status`)
      .pipe(map(r => r.data));
  }

  getLatestReadings(n: number = 50): Observable<SensorReading[]> {
    const params = new HttpParams().set('n', n.toString());
    return this.http.get<ApiResponse<SensorReading[]>>(`${this.BASE}/sensor/latest`, { params })
      .pipe(map(r => r.data));
  }

  // ── Report ────────────────────────────────────────
  getReport(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.BASE}/report`)
      .pipe(map(r => r.data));
  }

  getReportDownloadUrl(): string {
    return `${this.BASE}/report/download`;
  }

  // ── WebSocket ─────────────────────────────────────
  connectWebSocket(): Observable<any> {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.hostname}:3000/ws/sensors`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onmessage = (event) => {
      try { this.wsSubject.next(JSON.parse(event.data)); } catch (e) {}
    };
    this.ws.onerror = (err) => console.error('WS error', err);
    this.ws.onclose = () => console.log('WS closed');

    return this.wsSubject.asObservable();
  }

  disconnectWebSocket(): void {
    if (this.ws) { this.ws.close(); this.ws = null; }
  }
}
