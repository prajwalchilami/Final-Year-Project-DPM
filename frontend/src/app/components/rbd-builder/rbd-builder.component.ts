import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ApiService, Equipment, Edge, RBDAnalysis } from '../../services/api.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-rbd-builder',
  templateUrl: './rbd-builder.component.html',
  styleUrls: ['./rbd-builder.component.scss']
})
export class RbdBuilderComponent implements OnInit, AfterViewInit {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  equipment: Equipment[] = [];
  edges: Edge[] = [];
  analysis: RBDAnalysis | null = null;
  loading = false;
  selectedNode: Equipment | null = null;
  highlightedPathIdx: number | null = null;
  activeTab: 'nodes' | 'edges' | 'add' = 'nodes';
  private ctx!: CanvasRenderingContext2D;
  private nodePositions: Record<number, { x: number; y: number }> = {};

  addEquipForm: FormGroup;
  addEdgeForm: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder) {
    this.addEquipForm = this.fb.group({
      MachineId: ['', Validators.required],
      Description: ['', Validators.required],
      FailureRate: [0], MDT: [0], AssetCost: [0], RepairCost: [0]
    });
    this.addEdgeForm = this.fb.group({
      EdgeName: [''],
      Src: ['', Validators.required],
      Destination: ['', Validators.required],
      GateType: [2], Cost: [0]
    });
  }

  ngOnInit(): void { this.loadData(); }

  ngAfterViewInit(): void {
    const c = this.canvasRef.nativeElement;
    this.ctx = c.getContext('2d')!;
    window.addEventListener('resize', () => this.drawCanvas());
  }

  loadData(): void {
    this.loading = true;
    this.api.getEquipment().subscribe(e => { this.equipment = e; });
    this.api.getEdges().subscribe(e => { this.edges = e; });
    this.api.getRBDAnalysis().subscribe({
      next: a => { this.analysis = a; this.loading = false; setTimeout(() => this.drawCanvas(), 100); },
      error: () => { this.loading = false; }
    });
  }

  runAnalysis(): void {
    this.loading = true;
    this.api.getRBDAnalysis().subscribe({
      next: a => { this.analysis = a; this.loading = false; this.drawCanvas(); },
      error: () => { this.loading = false; }
    });
  }

  drawCanvas(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas || !this.ctx) return;
    const container = canvas.parentElement!;
    canvas.width = container.clientWidth;
    canvas.height = Math.max(400, container.clientHeight);
    const ctx = this.ctx;

    // Background
    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = 'rgba(30,37,53,0.8)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke(); }
    for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); ctx.stroke(); }

    if (!this.analysis) return;
    const positions = this.computePositions(canvas.width, canvas.height);
    this.nodePositions = positions;

    // Highlighted path glow
    if (this.highlightedPathIdx !== null && this.analysis.costPaths[this.highlightedPathIdx]) {
      const path = this.analysis.costPaths[this.highlightedPathIdx].path;
      ctx.strokeStyle = 'rgba(255,107,53,0.2)';
      ctx.lineWidth = 24;
      ctx.beginPath();
      path.forEach((id, i) => {
        const pos = positions[id];
        if (!pos) return;
        if (i === 0) ctx.moveTo(pos.x, pos.y); else ctx.lineTo(pos.x, pos.y);
      });
      ctx.stroke();
    }

    // Draw edges
    this.edges.forEach(e => {
      const s = positions[e.SrcId], d = positions[e.DestinationId];
      if (!s || !d) return;
      const inPath = this.isEdgeInPath(e);
      const dx = d.x - s.x, dy = d.y - s.y;
      const cx = s.x + dx * 0.5, cy = s.y + dy * 0.5 - (Math.abs(dy) < 10 ? 25 : 0);

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(cx, cy, d.x, d.y);
      ctx.strokeStyle = inPath ? '#ff6b35' : e.GateType === 1 ? 'rgba(255,107,53,0.4)' : 'rgba(0,170,255,0.3)';
      ctx.lineWidth = inPath ? 2.5 : 1.5;
      if (!inPath) ctx.setLineDash([4, 4]); else ctx.setLineDash([]);
      ctx.stroke();
      ctx.setLineDash([]);

      const angle = Math.atan2(d.y - cy, d.x - cx);
      ctx.save();
      ctx.translate(d.x - Math.cos(angle) * 22, d.y - Math.sin(angle) * 22);
      ctx.rotate(angle);
      ctx.fillStyle = inPath ? '#ff6b35' : e.GateType === 1 ? 'rgba(255,107,53,0.6)' : 'rgba(0,170,255,0.5)';
      ctx.beginPath(); ctx.moveTo(6,0); ctx.lineTo(-5,4); ctx.lineTo(-5,-4); ctx.fill();
      ctx.restore();

      ctx.fillStyle = e.GateType === 1 ? '#ff6b35' : '#ffcc00';
      ctx.font = '9px Space Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(e.GateType === 1 ? 'AND' : 'OR', (s.x + d.x) / 2, (s.y + d.y) / 2 - 8);
    });

    // Draw nodes
    this.equipment.forEach(eq => {
      const pos = positions[eq.Id];
      if (!pos) return;
      const isNode = eq.type === 'node';
      const isSelected = this.selectedNode?.Id === eq.Id;
      const inPath = this.isNodeInPath(eq.Id);
      const W = isNode ? 44 : 84, H = isNode ? 44 : 38;

      if (inPath || isSelected) { ctx.shadowColor = isNode ? '#00aaff' : '#00e5a0'; ctx.shadowBlur = 18; }
      ctx.fillStyle = inPath ? (isNode ? '#00aaff' : '#00e5a0') : isNode ? 'rgba(0,170,255,0.1)' : 'rgba(0,229,160,0.08)';
      ctx.strokeStyle = inPath ? (isNode ? '#00aaff' : '#00e5a0') : isNode ? '#00aaff' : 'rgba(0,229,160,0.5)';
      ctx.lineWidth = isSelected ? 2.5 : 1.5;

      if (isNode) { ctx.beginPath(); ctx.arc(pos.x, pos.y, W / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      else { this.roundRect(ctx, pos.x - W/2, pos.y - H/2, W, H, 4); ctx.fill(); ctx.stroke(); }
      ctx.shadowBlur = 0;

      ctx.fillStyle = inPath ? '#000' : '#e8eaf0';
      ctx.font = 'bold 11px Syne, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(eq.MachineId, pos.x, pos.y - (isNode ? 0 : 4));
      if (!isNode) {
        ctx.fillStyle = inPath ? 'rgba(0,0,0,0.7)' : 'rgba(90,96,112,1)';
        ctx.font = '8px Space Mono, monospace';
        ctx.fillText(`FR:${eq.FailureRate}`, pos.x, pos.y + 10);
      }
    });
  }

  computePositions(w: number, h: number): Record<number, { x: number; y: number }> {
    if (!this.analysis?.layers) return {};
    const layers = this.analysis.layers;
    const mx = 80, my = 60;
    const pos: Record<number, { x: number; y: number }> = {};
    layers.forEach((layer, li) => {
      const x = mx + (li / Math.max(layers.length - 1, 1)) * (w - mx * 2);
      layer.forEach((nodeId, ni) => {
        pos[nodeId] = { x, y: my + ((ni + 1) / (layer.length + 1)) * (h - my * 2) };
      });
    });
    return pos;
  }

  isEdgeInPath(edge: Edge): boolean {
    if (this.highlightedPathIdx === null || !this.analysis) return false;
    const path = this.analysis.costPaths[this.highlightedPathIdx]?.path || [];
    const i = path.indexOf(edge.SrcId);
    return i >= 0 && path[i + 1] === edge.DestinationId;
  }

  isNodeInPath(id: number): boolean {
    if (this.highlightedPathIdx === null || !this.analysis) return false;
    return (this.analysis.costPaths[this.highlightedPathIdx]?.path || []).includes(id);
  }

  highlightPath(idx: number): void {
    this.highlightedPathIdx = this.highlightedPathIdx === idx ? null : idx;
    this.drawCanvas();
  }

  onCanvasClick(event: MouseEvent): void {
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    for (const [id, pos] of Object.entries(this.nodePositions)) {
      if (Math.hypot(x - pos.x, y - pos.y) < 32) {
        this.selectedNode = this.equipment.find(e => e.Id === +id) || null;
        this.drawCanvas();
        return;
      }
    }
    this.selectedNode = null;
    this.drawCanvas();
  }

  roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x+r, y); ctx.lineTo(x+w-r, y); ctx.arcTo(x+w,y,x+w,y+r,r);
    ctx.lineTo(x+w, y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
    ctx.lineTo(x+r, y+h); ctx.arcTo(x,y+h,x,y+h-r,r);
    ctx.lineTo(x, y+r); ctx.arcTo(x,y,x+r,y,r); ctx.closePath();
  }

  addEquipment(): void {
    if (this.addEquipForm.invalid) return;
    this.api.addEquipment(this.addEquipForm.value).subscribe(() => {
      this.addEquipForm.reset({ FailureRate: 0, MDT: 0, AssetCost: 0, RepairCost: 0 });
      this.loadData();
    });
  }

  addEdge(): void {
    if (this.addEdgeForm.invalid) return;
    this.api.addEdge(this.addEdgeForm.value).subscribe(() => {
      this.addEdgeForm.reset({ GateType: 2, Cost: 0 });
      this.loadData();
    });
  }

  deleteEquipment(id: number): void {
    if (!confirm('Delete this equipment and its edges?')) return;
    this.api.deleteEquipment(id).subscribe(() => this.loadData());
  }

  deleteEdge(id: number): void {
    this.api.deleteEdge(id).subscribe(() => this.loadData());
  }

  resetSystem(): void {
    this.api.resetEquipment().subscribe(() => this.loadData());
  }
}
