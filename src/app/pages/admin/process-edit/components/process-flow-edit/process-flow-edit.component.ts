import { Component, EventEmitter, Input, OnInit, Output, ViewChild, ElementRef } from '@angular/core';
import { Coords, Endpoint, JsPlumbService, Sources, Step } from '@app/core';
import { jsPlumb } from 'jsplumb';
import { ArrayOverlay } from '../../process-edit.page';
import { CommonModule } from '@angular/common';
import { IonContent, IonicModule } from '@ionic/angular';

export interface MenuContextCss {
  event: MouseEvent;
  step: Step;
  stepElementRef: ElementRef;
  typeEndpoint: 'source' | 'target';
  endpoint: any;
  anchor: string;
  identify: string | undefined
}
@Component({
  selector: 'app-process-flow-edit',
  templateUrl: './process-flow-edit.component.html',
  styleUrls: ['./process-flow-edit.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class ProcessFlowEditComponent implements OnInit {

  @ViewChild('containment', { static: false }) containment!: ElementRef;

  @Input() stepsCss: Step[] = [];
  @Input() endpointTargets: Endpoint[] = [];
  @Input() validityMovPositionLabel: number | undefined = undefined;
  @Input() validityMovPositionYes: number | undefined = undefined;
  @Input() validityMovPositionNo: number | undefined = undefined;

  @Output() ngSelectStep = new EventEmitter<any>();
  @Output() ngShowFormSelected = new EventEmitter<any>();
  @Output() ngContextMenu = new EventEmitter<MenuContextCss>();
  @ViewChild('container', { static: true }) container!: ElementRef;
  @ViewChild('content', { static: true }) content: IonContent | undefined;

  @Input() selectedDataParamIndex: number | undefined = undefined;

  jsPlumbInstance: any;

  endpointTargetsStyle = {
    paintStyle: { width: 15, height: 11, fill: '#0fdd1a' },
    isTarget: true,
    isSource: false
  };

  endpointSourceStyle = {
    endpoint: ['Dot', { radius: 7, cssClass: 'condition-connection' }],
    connector: ["Bezier", {
      curviness: 50
    }],
    // connector: "Straight",
    paintStyle: { fill: '#abadb5' },
    connectorStyle: { stroke: '#abadb5' },
    isSource: true,
    maxConnections: 3,
    isTarget: false,
    connectorOverlays: [
      ArrayOverlay,
      //['Plain', { length: 10, width: 10 }],
      //['Circle', { radius: 10, location: 0.5 }],
      //['Diamond', { width: 15, length: 15, location: 0.5 }]
    ]
  };
  stepSelected : Step | undefined = undefined;

  constructor(
    private readonly jsPlumbService: JsPlumbService,
    private readonly elementRef: ElementRef
  ) { }

  ngOnInit() {
    this.initializeJsPlumb();
  }

  ngOnDestroy(): void {
    if (this.jsPlumbInstance) {
      // Elimina todas las conexiones y endpoints
      this.jsPlumbInstance.reset();
    }
  }

  async initializeJsPlumb() {

    this.jsPlumbInstance = jsPlumb.getInstance(this.jsPlumbService.getDefaultOptions());
    await this.jsPlumbInstance.reset();
    await this.jsPlumbInstance.deleteEveryEndpoint();
    await this.jsPlumbInstance.deleteEveryConnection();

    this.jsPlumbInstance.bind('connection', (event: any) => {

      const targetId = Number(event.target.getAttribute('id'));
      const sourceId = Number(event.source.getAttribute('id'));

      // Capturar los anchors
      const anchorSource = event.connection.endpoints[0].anchor.type; // Anchor del source
      const anchorTarget = event.connection.endpoints[1].anchor.type; // Anchor del target

      for (let endpoint of this.endpointTargets) {

        if (endpoint.targetId == targetId && endpoint.anchorTarget == anchorTarget) {
          endpoint.targetEndpoint?.setVisible(true);
          endpoint.sourceIds = endpoint.sourceIds || [];
          if (!endpoint.sourceIds.some(e => e.sourceId == sourceId && e.anchorSource == anchorSource)) {
            endpoint.sourceIds.push({ sourceId: sourceId, anchorSource: anchorSource });
          }
        }
        else if (endpoint.sourceIds && endpoint.sourceIds.length > 0) {

          endpoint.targetEndpoint?.setVisible(true);
        }
      }
    });

    this.jsPlumbInstance.bind('connectionDrag', (event: any) => {
      const sourceId = Number(event.source.getAttribute('id'))
      this.endpointTargets.forEach((endpoint) => {
        if (endpoint.targetId != sourceId) {
          endpoint.targetEndpoint?.setVisible(true);
        }

      });
    });

    this.jsPlumbInstance.bind('connectionDragStop', (event: any) => {

      if (event.source && event.target && event.target.getAttribute('id').toLowerCase().indexOf('container') == -1) {
        for (let endpoint of this.endpointTargets) {
          if (!endpoint.sourceIds.some((sr) => { return sr.sourceId })) {
            endpoint.targetEndpoint.setVisible(false);
          }
        }
      }
      else {
        const targetId = Number(event.suspendedElementId);
        for (let endpoint of this.endpointTargets) {
          if (endpoint.targetId !== targetId && !endpoint.sourceIds || endpoint.sourceIds.length == 0) {
            endpoint.targetEndpoint?.setVisible(true);
          }
        }
      }
    });
  }

  initializeEndpointTargets() {

    this.jsPlumbInstance.ready(() => {

      this.endpointTargets.forEach((endpointOri) => {

        const endpoint = this.endpointTargets.find((ep) => { return ep.targetId == endpointOri.targetId && ep.anchorTarget == endpointOri.anchorTarget })

        if (endpoint && endpointOri.sourceIds?.length > 0) {
          endpointOri.sourceIds.forEach((source: Sources) => {
            this.jsPlumbInstance.connect({
              source: source.sourceId.toString(),
              target: endpoint.targetId.toString(),
              anchors: [source.anchorSource, endpoint.anchorTarget],
              endpoint: ['Dot', { radius: 1, cssClass: 'condition-connection' }],
              connector: ["Bezier", {
                curviness: 50
              }],
              connectorStyle: { stroke: '#abadb5' },
              overlays: [
                ArrayOverlay,
              ],
            });
            endpoint.targetEndpoint?.setVisible(true);
          });
        }

      });
    });
  }

  addStepCss(step: Step) {

    const stepElement = document.getElementById(step.id.toString());
    const endpointTargets = this.endpointTargets;

    if (stepElement) {

      const el = document.querySelector('[acDroppable]');
      this.jsPlumbInstance.draggable(stepElement, {
        containment: el,
        stop: (event: any) => {
          if (event.el) {
            const el = event.el as HTMLElement;
            step.coords.x = el.offsetLeft;
            step.coords.y = el.offsetTop;
            this.renderStepCoords(step);
          }
        },
      });
    }

    // Determinar anchorTarget y lista de anchorList desde endpointTargets
    let anchorTarget: string | undefined;
    const anchorList: string[] = [];

    if (endpointTargets && stepElement) {
      const target = endpointTargets.find(ep => ep.targetId === step.id);
      anchorTarget = target?.anchorTarget;

      for (const endpoint of endpointTargets) {
        for (const sourceObj of endpoint.sourceIds) {
          if (sourceObj.sourceId === step.id) {
            anchorList.push(sourceObj.anchorSource);
          }
        }
      }

      this.parseStepCss(step, anchorList, stepElement, anchorTarget);
    }
  }

  parseStepCss(step: Step, anchorList: string[], stepElement: any, anchorTarget: string | undefined) {
    // Configuración por tipo de step
    switch (step.keyCode) {
      case 'validity': {
        const [anchorYes, anchorNo] = anchorList.length === 2 ? anchorList : ['Right', 'Bottom'];
        this.addTargetForStep(step, stepElement, anchorTarget ?? 'Top');
        this.addSourceForStep(step, stepElement, anchorYes, 'yes');
        this.addSourceForStep(step, stepElement, anchorNo, 'no');

        if (step.validity) {
          Object.assign(step.validity, { anchorPartYes: anchorYes, anchorPartNo: anchorNo });
        }
        break;
      }
      case 'end':
        this.addTargetForStep(step, stepElement, anchorTarget ?? 'Top');
        break;

      case 'start': {
        this.addSourceForStep(step, stepElement, 'Right');
        break;
      }
      default: {
        this.addTargetForStep(step, stepElement, anchorTarget ?? 'Left');
        const defaultAnchor = anchorList[0] || 'Right';
        this.addSourceForStep(step, stepElement, defaultAnchor);
        break;
      }
    }
  }

  addTargetForStep(step: Step, stepElementRef: any, anchor: string) {

    const targetId = step.id;

    const targetEndpoint = this.jsPlumbInstance.addEndpoint(stepElementRef, {
      anchor: anchor, // Cambia la posición
      ...this.endpointTargetsStyle
    });

    targetEndpoint.setVisible(false);

    const findIndx = this.endpointTargets.findIndex(e => e.targetId == step.id);
    if (findIndx === -1) {
      this.endpointTargets.push({ anchorTarget: anchor, targetId: targetId, targetEndpoint: targetEndpoint, sourceIds: [], selfSourceEndpoints: [] });
    }

    // Permitir mover el endpoint con el mouse
    targetEndpoint.canvas.style.cursor = 'move';

    // Detectar clic derecho en el endpoint
    targetEndpoint.canvas.addEventListener('click', (event: MouseEvent) => {
      event.preventDefault(); // Evita el menú contextual del navegador
      this.ngContextMenu.emit({ event, step, stepElementRef, typeEndpoint: 'target', endpoint: targetEndpoint, anchor, identify: '' });
    });

    const endpoint = this.endpointTargets.find(e => e.targetId == targetId);
    if (endpoint) {
      endpoint.targetEndpoint = targetEndpoint;
    }

    this.jsPlumbInstance.revalidate(stepElementRef);

    return targetEndpoint;
  }

  addSourceForStep(step: Step, stepElementRef: any, anchor: any, identify: string | undefined = undefined) {

    const endpointSource = this.jsPlumbInstance.addEndpoint(
      stepElementRef,
      { anchor: anchor },
      this.endpointSourceStyle
    );

    for (let endpoint of this.endpointTargets) {
      if (endpoint.targetId === step.id) {
        endpoint.selfSourceEndpoints.push({ endpoint: endpointSource, anchor: anchor });
        break;
      }
    }

    // Permitir mover el endpoint con el mouse
    endpointSource.canvas.style.cursor = 'move';

    // Detectar clic derecho en el endpoint
    endpointSource.canvas.addEventListener('click', (event: MouseEvent) => {
      event.preventDefault(); // Evita el menú contextual del navegador
      this.ngContextMenu.emit({ event, step, stepElementRef, typeEndpoint: 'source', endpoint: endpointSource, anchor, identify });
    });

    this.jsPlumbInstance.revalidate(stepElementRef);

    return endpointSource;
  }

  makeEndpointDraggable(endpoint: any) {
    const canvas = endpoint.canvas;
    let isDragging = false;

    canvas.addEventListener('mousedown', (event: MouseEvent) => {
      isDragging = true;
      event.preventDefault();
    });

    document.addEventListener('mousemove', (event: MouseEvent) => {

      if (!isDragging || !this.container) return;

      const offsetX = event.clientX - this.container.nativeElement.getBoundingClientRect().left;
      const offsetY = event.clientY - this.container.nativeElement.getBoundingClientRect().top;


      // Mover el endpoint manualmente
      this.jsPlumbInstance.repaintEverything();
      endpoint.anchor.x = offsetX;
      endpoint.anchor.y = offsetY;
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  renderStepCoords(step: Step) {

    const stepId = step.id;
    const stepCoords = step.coords as Coords;
    const deltaX = 10;
    const deltaY = 10;

    const stepSources: Step[] = this.endpointTargets
      .filter(endpoint => endpoint.targetId === stepId)
      .flatMap(endpoint =>
        endpoint.sourceIds
          .map(src => this.stepsCss.find(n => n.id === src.sourceId))
          .filter(Boolean) as Step[]
      );

    const stepTargets: Step[] = this.endpointTargets
      .filter(endpoint => endpoint.sourceIds.some(src => src.sourceId === stepId))
      .map(endpoint => this.stepsCss.find(n => n.id === endpoint.targetId))
      .filter(Boolean) as Step[];

    // Función auxiliar para calcular dirección X
    function getDirectionX(source: Coords, target: Coords): string {
      const { x: stepX } = source;
      const { x: StepX } = target;

      if (stepX + deltaX >= StepX - deltaX && stepX - deltaX <= StepX + deltaX) {
        return 'center';
      } else if (stepX + deltaX >= StepX + deltaX && stepX - deltaX >= StepX + deltaX) {
        return 'right';
      } else if (stepX + deltaX <= StepX - deltaX && stepX - deltaX <= StepX - deltaX) {
        return 'left';
      }
      return '';
    }

    // Función auxiliar para calcular dirección Y
    function getDirectionY(source: Coords, target: Coords): string {
      const { y: stepY } = source;
      const { y: StepY } = target;

      if (stepY + deltaY >= StepY - deltaY && stepY - deltaY <= StepY + deltaY) {
        return 'center';
      } else if (stepY + deltaY >= StepY + deltaY && stepY - deltaY >= StepY + deltaY) {
        return 'down';
      } else if (stepY + deltaY <= StepY - deltaY && stepY - deltaY <= StepY - deltaY) {
        return 'up';
      }
      return '';
    }

    for (const stepSource of stepSources) {
      const directionX = getDirectionX(stepSource.coords, stepCoords);
      const directionY = getDirectionY(stepSource.coords, stepCoords);
      console.log(`stepSources..stepId: ${step.id}, sourceId: ${stepSource.id}, directionX: ${directionX}, directionY: ${directionY}`);
    }

    for (const stepTarget of stepTargets) {
      const directionX = getDirectionX(stepTarget.coords, stepCoords);
      const directionY = getDirectionY(stepTarget.coords, stepCoords);

      console.log(`stepTargets..StepId: ${step.id}, sourceId: ${stepTarget.id}, directionX: ${directionX}, directionY: ${directionY}`);
    }
  }

  changeAnchor(stepElementHtmlRef: any, anchor: string, anchorOld: string, step: Step, currentEndpoint: Endpoint, typeEndpoint: 'source' | 'target', identifySelectedByAnchor: string | undefined = undefined): void {
    // Eliminar el endpoint anterior
    this.jsPlumbInstance.deleteEndpoint(currentEndpoint);

    const isTarget = typeEndpoint === 'target';

    // Crear el nuevo endpoint con la nueva posición
    const newEndpoint = this.jsPlumbInstance.addEndpoint(stepElementHtmlRef, {
      anchor: anchor,
      ...(isTarget ? this.endpointTargetsStyle : this.endpointSourceStyle)
    });

    // Actualizar referencias internas
    if (isTarget) {
      this.updateTargetEndpoint(step, anchorOld, anchor, newEndpoint);
    } else  {
      this.updateSourceEndpoint(step, anchorOld, anchor, newEndpoint, identifySelectedByAnchor);
    }

    // Permitir mover el endpoint con el mouse
    newEndpoint.canvas.style.cursor = 'move';

    // Detectar clic derecho en el endpoint
    newEndpoint.canvas.addEventListener('click', (event: MouseEvent) => {
      event.preventDefault();
      this.ngContextMenu.emit({ event, step, stepElementRef: stepElementHtmlRef, typeEndpoint, endpoint: newEndpoint, anchor, identify: identifySelectedByAnchor });
    });

    // Actualizar visualización
    this.jsPlumbInstance.revalidate(stepElementHtmlRef);
    this.jsPlumbInstance.repaintEverything();
  }

  // Elimina y recrea una conexión
  updateConnection(sourceId: number, targetId: number, anchorSource: string, anchorTarget: string) {
    const connections = this.jsPlumbInstance.getConnections().filter((conn: any) =>
      conn.sourceId == sourceId && conn.targetId == targetId
    );

    connections.forEach((conn: any) => this.jsPlumbInstance.deleteConnection(conn));

    this.jsPlumbInstance.connect({
      source: sourceId.toString(),
      target: targetId.toString(),
      anchors: [anchorSource, anchorTarget],
      endpoint: ['Dot', { radius: 1, cssClass: 'condition-connection' }],
      connector: ["Bezier", { curviness: 50 }],
      connectorStyle: { stroke: '#abadb5' },
      overlays: [ArrayOverlay]
    });
  }

  // Actualiza los endpoints de destino (target)
  updateTargetEndpoint(step: any, anchorOld: string, anchor: string, newEndpoint: any) {
    const targetId = Number(step.id);
    const targetIndex = this.endpointTargets.findIndex(ep => ep.targetId === targetId);

    if (targetIndex !== -1) {
      this.endpointTargets[targetIndex].anchorTarget = anchor;
    }

    this.endpointTargets.forEach(endpoint => {
      if (endpoint.targetId === targetId) {
        endpoint.sourceIds.forEach(sourceObj => {
          this.updateConnection(sourceObj.sourceId, targetId, sourceObj.anchorSource, anchor);
        });
      }
    });
  }


  // Actualiza los endpoints de origen (source)
  updateSourceEndpoint(step: Step, anchorOld: string, anchor: string, newEndpoint: any, identifySelectedByAnchor: string | undefined) {

    const sourceId = step.id;

    this.endpointTargets.forEach(endpoint => {
      if (endpoint.targetId === sourceId) {
        endpoint.selfSourceEndpoints.push({ endpoint: newEndpoint, anchor: anchor });
      }

      endpoint.sourceIds.forEach(sourceObj => {
        if (sourceObj.sourceId === sourceId && sourceObj.anchorSource === anchorOld) {
          sourceObj.anchorSource = anchor;
          this.updateConnection(sourceId, endpoint.targetId, anchor, endpoint.anchorTarget);
        }
      });
    });

    if (step.validity) {
      if (identifySelectedByAnchor === 'no') {
        step.validity.anchorPartNo = anchor;
        if (anchor == 'Bottom') {
          step.validity.positionPartNo = { left: 2.5, top: 3.5 }
        }
        if (anchor == 'Top') {
          step.validity.positionPartNo = { left: -1.5, top: 2.5 }
        }
        if (anchor == 'Left') {
          step.validity.positionPartNo = { left: -2.5, top: 0.5 }
        }
        if (anchor == 'Right') {
          step.validity.positionPartNo = { left: 4, top: 0.5 }
        }
      } else if (identifySelectedByAnchor === 'yes') {
        step.validity.anchorPartYes = anchor;
        if (anchor == 'Bottom') {
          step.validity.positionPartYes = { left: 2.5, top: 3.5 }
        }
        if (anchor == 'Top') {
          step.validity.positionPartYes = { left: -1.5, top: 2.5 }
        }
        if (anchor == 'Left') {
          step.validity.positionPartYes = { left: -2.5, top: 0.5 }
        }
        if (anchor == 'Right') {
          step.validity.positionPartYes = { left: 4, top: 0.5 }
        }
      }
    }
  }

  deleteRelations(stepId: number, elementId: string, anchor: string): void {
    const connections = this.jsPlumbInstance.getConnections();

    for (const conn of connections) {
      if (Number(conn.sourceId) === stepId || Number(conn.targetId) === stepId) {
        this.jsPlumbInstance.deleteConnection(conn);
        this.reconnectEndpoints(stepId, anchor);
      }
    }

    this.jsPlumbInstance.revalidate(elementId);
    this.jsPlumbInstance.repaintEverything();
  }

  reconnectEndpoints(stepId: number, anchor: string | undefined): void {
    for (const endpoint of this.endpointTargets) {
      for (const source of endpoint.sourceIds) {
        const shouldReconnect =
          (endpoint.targetId === stepId && endpoint.anchorTarget !== anchor) ||
          (source.sourceId === stepId && source.anchorSource !== anchor);

        if (shouldReconnect) {
          this.jsPlumbInstance.connect({
            source: source.sourceId.toString(),
            target: endpoint.targetId.toString(),
            anchors: [source.anchorSource, endpoint.anchorTarget],
            endpoint: ['Dot', { radius: 1, cssClass: 'condition-connection' }],
            connector: ['Bezier', { curviness: 50 }],
            connectorStyle: { stroke: '#abadb5' },
            overlays: [ArrayOverlay],
          });
        }
      }

      if (endpoint.targetId === stepId) {
        endpoint.sourceIds = [];
      }
    }
  }

  deleteStep(stepId: number): void {
    this.jsPlumbInstance.getConnections()
      .filter((conn: any) => conn.sourceId === stepId || conn.targetId === stepId);
      
    // Eliminar conexiones relacionadas
    this.jsPlumbInstance.getConnections()
      .filter((conn: any) => conn.sourceId === stepId || conn.targetId === stepId)
      .forEach((conn: any) => this.jsPlumbInstance.deleteConnection(conn));

    // Eliminar endpoint target y sus fuentes internas
    this.endpointTargets
      .filter(endpoint => endpoint.targetId === stepId)
      .forEach(endpoint => {
        this.jsPlumbInstance.deleteEndpoint(endpoint.targetEndpoint);
        endpoint.selfSourceEndpoints.forEach(src => {
          this.jsPlumbInstance.deleteEndpoint(src.endpoint);
        });
      });
  }


  onSelectStep(event: MouseEvent, step: Step) {
    this.stepSelected = step;
    if (this.ngSelectStep) {
      this.ngSelectStep.emit({ event, step });
    }
  }

  onShowFormSelected(event: MouseEvent, Step: Step) {
    if (this.ngShowFormSelected) {
      this.ngShowFormSelected.emit({ event, Step });
    }
  }

  scrollToTop() {
    this.content?.scrollToTop(500);
  }

  cleanStepSelected(){
    this.stepSelected = undefined;
  }
}
