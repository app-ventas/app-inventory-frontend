import { Injectable } from '@angular/core';
import { jsPlumb, jsPlumbInstance } from 'jsplumb';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class JsPlumbService {

  //Drag start method
  private readonly dragStartSubject = new Subject<any>();
  dragStart$ = this.dragStartSubject.asObservable();

  //Drag end method
  private readonly dragEndSubject = new Subject<void>();
  dragEnd$ = this.dragEndSubject.asObservable();

  jsPlumbInstance!: jsPlumbInstance;

  defaultOptions: any = {
    PaintStyle: {
      strokeWidth: 1,
      stroke: '#4caf50',
    },
    HoverPaintStyle: { strokeWidth: 2, stroke: 'orange' },
    Connector: ['Bezier', { curviness: 150 }],
    ConnectorStyle: { stroke: '#4caf50', strokeWidth: 13 },
    Endpoint: ['Dot', { radius: 6 }],
    EndpointStyle: { fill: '#4caf50' },
    Anchor: [0.5, 0.5, 1, 1],
  };
  actions = [
    { label: 'action1', color: '#8946A6' },
    { label: 'action2', color: '#086E7D' },
  ];
  nodes: any[] = [];
  
  constructor() { }

  onDragStartSubject(data: any) {
    console.log('ejecutando onDragStartSubject')
    this.dragStartSubject.next(data);
  }

  onDragEndSubject() {
    console.log('ejecutando onDragEndSubject')
    this.dragEndSubject.next();
  }

  getDefaultOptions() {
    return this.defaultOptions;
  }

  getInstance(): any {
    this.jsPlumbInstance = jsPlumb.getInstance(this.defaultOptions);
    return this.jsPlumbInstance;
  }

}
