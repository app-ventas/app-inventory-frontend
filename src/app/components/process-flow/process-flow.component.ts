import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Coords, DialogService, Endpoint, JsPlumbService, Process, Sources, Step, StepHistory } from '@app/core';
import { IonicModule } from '@ionic/angular';
import { jsPlumb } from 'jsplumb';

export interface StepCss {
  step: Step;
  coords: Coords;
  hasViewed?: boolean;
  isNextStep?: boolean;
}

const ArrayOverlay = ["Arrow", {
  location: .85,  // La flecha estará en el centro de la conexión
  width: 10,      // Ancho de la flecha
  length: 10,     // Largo de la flecha
  direction: 1,   // Dirección de la flecha (1 hacia adelante, -1 hacia atrás)
  paintStyle: {
    fill: "rgba(76, 175, 80, 0.5)",  // Color del relleno con opacidad
    stroke: "rgba(76, 175, 80, 0.5)", // Color del borde con opacidad
    strokeWidth: 2  // Grosor del borde
  }
}];
@Component({
  selector: 'app-process-flow',
  templateUrl: './process-flow.component.html',
  styleUrls: ['./process-flow.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class ProcessFlowComponent implements OnInit {

  @Input() process!: Process;
  @Input() stepsCss: StepCss[] = [];
  @Input() stepHistories: StepHistory[] = [];
  @Input() nextStepList!: Step[];
  @Input() ajustAnchor = false;
  @Output() ngSelectStep = new EventEmitter<any>();
  @Output() showFormSelected = new EventEmitter<any>();
  @Output() addStepOrFormParam = new EventEmitter<Event | number>();

  endpointTargets: Endpoint[] = [];
  jsPlumbInstance: any;
  loadingData = false;

  endpointTargetsStyle = {
    paintStyle: { width: 15, height: 11, fill: '#0fdd1a' },
    isTarget: true,
    isSource: false
  };

  endpointTargetsStyleNotAllowed = {
    paintStyle: { width: 15, height: 11, fill: '#abadb5' },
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

  endpointSourceStyleNotAllowed = {
    endpoint: ['Dot', { radius: 7, cssClass: 'condition-connection' }],
    connector: ["Bezier", {
      curviness: 50
    }],
    // connector: "Straight",
    paintStyle: { fill: 'rgb(171, 173, 181)' },
    connectorStyle: { stroke: 'rgb(171, 173, 181)' },
    isSource: true,
    maxConnections: 3,
    isTarget: false,
    connectorOverlays: [
      ArrayOverlay,
    ]
  };

  constructor(
    private readonly jsPlumbService: JsPlumbService,
    private readonly dialogService: DialogService) {
  }

  ngOnInit() {
    this.initialize();
    this.initializeJsPlumb();
    
    this.jsPlumbInstance.bind("beforeDrop", function (info: any) {
      // Evitar la creación de una nueva conexión
      // Puedes personalizar la lógica según origen y destino
      return false; // <-- esto impide la conexión
    });
  }

  ngOnDestroy(): void {
    if (this.jsPlumbInstance) {
      // Elimina todas las conexiones y endpoints
      this.jsPlumbInstance.reset();
    }
  }

  async initialize() {

    if (!this.process) return;

    const process = this.process;

    this.stepsCss = [];

    const startStep = {
      id: new Date().getTime() + 1,
      keyCode: "start",
      label: "Inicio",
      labelKey: "Inicio",
      class: "draggable-item item-end",
      state: "A",
      coords: {
        x: 26, y: 26
      }
    }


    try {

      const endpointTargetsOri = process.endpointTargets ?? [];

      if (process.stepList) {

        if (process.stepList.length == 0) {
          process.stepList = [startStep];
        }
        else if (!process.stepList.some(p => p.keyCode == 'start')) {
          process.stepList.push(startStep);
        }

        for (let step of process.stepList) {
          if (step.state == 'A') {
            this.addStepCss(step, endpointTargetsOri);
          }
        }

        this.endpointTargets = endpointTargetsOri;

        setTimeout(() => {
          this.jsPlumbInstance.ready(() => {
            endpointTargetsOri.forEach(endpointOri => this.initializeEndpoint(endpointOri));
          });

          this.loadingData = true;
          if (this.ajustAnchor) {
            this.onAjustAnchor();
          }

        }, 100);

      }

    } catch (e) {
      this.dialogService.showMessageError(JSON.stringify(e));
    }
  }

  initializeEndpoint(endpoint: Endpoint) {

    endpoint.sourceIds.forEach((source: Sources) => {
      const stepCss = this.stepsCss.find(s => s.step.id == endpoint.targetId) as StepCss;
      let strokePaintStyle: string;

      if (stepCss?.hasViewed) {
        strokePaintStyle = "lightgreen";
      } else if (stepCss?.isNextStep) {
        strokePaintStyle = "lightblue";
      } else {
        strokePaintStyle = "lightgray";
      }

      const arrow = {
        location: .85,  // La flecha estará en el centro de la conexión
        width: 10,      // Ancho de la flecha
        length: 10,     // Largo de la flecha
        direction: 1,   // Dirección de la flecha (1 hacia adelante, -1 hacia atrás)
        paintStyle: {
          fill: "rgba(76, 175, 80, 0.5)",  // Color del relleno con opacidad
          stroke: "rgba(76, 175, 80, 0.5)", // Color del borde con opacidad
          strokeWidth: 2  // Grosor del borde
        }
      };

      const hasViewed = stepCss?.hasViewed;
      const isNextStep = stepCss?.isNextStep;

      this.jsPlumbInstance.connect({
        source: source.sourceId.toString(),
        target: endpoint.targetId.toString(),
        paintStyle: {
          stroke: strokePaintStyle,
          strokeWidth: hasViewed ? 4 : 2
        },
        anchors: [source.anchorSource, endpoint.anchorTarget],
        endpoint: ['Dot', { radius: 1, cssClass: 'condition-connection' }],
        connector: ["Bezier", { curviness: 50 }],
        connectorStyle: { stroke: strokePaintStyle },
        overlays: (hasViewed || isNextStep) ? [["Arrow", arrow]] : []
      });

      endpoint.targetEndpoint?.setVisible(true);
    });
  }


  async initializeJsPlumb() {

    this.jsPlumbInstance = jsPlumb.getInstance(this.jsPlumbService.getDefaultOptions());
    await this.jsPlumbInstance.reset();
    await this.jsPlumbInstance.deleteEveryEndpoint();
    await this.jsPlumbInstance.deleteEveryConnection();


    this.jsPlumbInstance.bind('connection', (event: any) => {

      if (this.loadingData) return;

      const targetId = Number(event.target.getAttribute('id'));
      const sourceId = Number(event.source.getAttribute('id'));

      // Capturar los anchors
      const anchorSource = event.connection.endpoints[0].anchor.type; // Anchor del source
      const anchorTarget = event.connection.endpoints[1].anchor.type; // Anchor del target

      for (let endpoint of this.endpointTargets) {

        if (endpoint.targetId == targetId && endpoint.anchorTarget == anchorTarget) {
          endpoint.targetEndpoint.setVisible(true);
          endpoint.sourceIds = endpoint.sourceIds || [];
          if (!endpoint.sourceIds.some(e => e.sourceId == sourceId && e.anchorSource == anchorSource)) {
            endpoint.sourceIds.push({ sourceId: sourceId, anchorSource: anchorSource });
          }
        }
        else if (endpoint.sourceIds && endpoint.sourceIds.length > 0) {

          endpoint.targetEndpoint.setVisible(true);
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
            endpoint.targetEndpoint.setVisible(true);
          }
        }
      }
    });
  }

  async addStepCss(step: Step, endpointTargets: Endpoint[] | undefined = undefined) {

    let label = step.labelKey;

    const stepId = step.id ? step.id : Date.now();

    const hasViewed = this.stepHistories.some(h => h.stepId === step.id);
    const isNextStep = this.nextStepList.some(h => h.id === step.id);

    const stepCss: StepCss = {
      step: {
        ...step,
        class: step.class,
        subClass: step.subClass,
        targetConnect: false,
        sourceIdConnect: [],
        label: step.label || label,
        id: Number(stepId)
      },
      coords: step.coords,
      hasViewed: hasViewed,
      isNextStep: isNextStep
    };


    this.stepsCss.push(stepCss);

    // Event programming logic
    setTimeout(() => {

      const stepCssElement = document.getElementById(stepId.toString());

      if (stepCssElement) {

        let anchorTarget = undefined;
        const anchorList: string[] = [];

        if (endpointTargets?.length) {
          const target = endpointTargets.find(ep => ep.targetId === step.id);
          if (target) {
            anchorTarget = target.anchorTarget;
          }

          endpointTargets.forEach(ep => {
            ep.sourceIds.forEach(sourceObj => {
              if (sourceObj.sourceId === step.id) {
                anchorList.push(sourceObj.anchorSource);
              }
            });
          });
        }

        this.buildEndpoint(stepCss, stepCssElement, step.keyCode, anchorTarget, anchorList);
      }

    }, 100);

  }

  updateStepListsFromStepCss(step: Step, hasViewed: boolean, isNextStep: boolean): void {
    const stepId = step.id;
    const existsHistory = this.stepsCss.find(s => s.step.id === stepId);
    if (existsHistory) {
      existsHistory.hasViewed = hasViewed;
      existsHistory.isNextStep = isNextStep;
    }
  }

  buildEndpoint(stepCss: StepCss, stepCssElement: HTMLElement, keyCode: string, anchorTarget?: string, anchorList: string[] = []) {


    switch (keyCode) {
      case 'validity': {
        const [anchorPartYes = 'Right', anchorPartNo = 'Bottom'] = anchorList;

        this.addTargetForstepCss(stepCss, stepCssElement, anchorTarget ?? 'Top');
        this.addSourceForstepCss(stepCss, stepCssElement, anchorPartYes, 'yes');
        this.addSourceForstepCss(stepCss, stepCssElement, anchorPartNo, 'no');

        if (stepCss.step.validity) {
          Object.assign(stepCss.step.validity, {
            anchorPartYes,
            positionNo: anchorPartNo,
          });
        }
        break;
      }

      case 'end':
        this.addTargetForstepCss(stepCss, stepCssElement, anchorTarget ?? 'Top');
        break;

      case 'start':
        this.addSourceForstepCss(stepCss, stepCssElement, 'Right');
        break;

      default: {
        this.addTargetForstepCss(stepCss, stepCssElement, anchorTarget ?? 'Left');
        const sourceAnchor = anchorList.length >= 1 ? anchorList[0] : 'Right';
        this.addSourceForstepCss(stepCss, stepCssElement, sourceAnchor);
        break;
      }
    }
  }


  addTargetForstepCss(stepCss: StepCss, stepElementRef: any, anchor: string) {

    const step = stepCss.step;
    const allowed = stepCss.hasViewed || stepCss.isNextStep;
    const endpointTarget = allowed ? this.endpointTargetsStyle : this.endpointTargetsStyleNotAllowed;


    const targetEndpoint = this.jsPlumbInstance.addEndpoint(stepElementRef, {
      anchor: anchor, // Cambia la posición
      ...endpointTarget
    });

    targetEndpoint.setVisible(false);
    const targetId = step.id;
    const findIndx = this.endpointTargets.findIndex(e => e.targetId == step.id);
    if (findIndx !== -1) {
      this.endpointTargets.push({ anchorTarget: anchor, targetId: targetId, targetEndpoint: targetEndpoint, sourceIds: [], selfSourceEndpoints: [] });
    }

    this.jsPlumbInstance.revalidate(stepElementRef);

    return targetEndpoint;
  }

  addSourceForstepCss(stepCss: StepCss, stepElementRef: any, anchor: any, identify: string | undefined = undefined) {

    const allowed = stepCss.hasViewed || stepCss.isNextStep;
    const endpointTarget = allowed ? this.endpointSourceStyle : this.endpointSourceStyleNotAllowed;

    const endpointSource = this.jsPlumbInstance.addEndpoint(
      stepElementRef,
      { anchor: anchor },
      endpointTarget
    );

    for (let endpoint of this.endpointTargets) {
      if (endpoint.targetId === stepCss.step.id) {
        endpoint.selfSourceEndpoints.push({ endpoint: endpointSource, anchor: anchor });
        break;
      }
    }

    this.jsPlumbInstance.revalidate(stepElementRef);

    return endpointSource;
  }

  setStepCss(stepCss: StepCss[]) {
    this.stepsCss = stepCss;
  }

  onAddStepOrFormParam(data: Event | number) {
    this.addStepOrFormParam.emit(data);
  }

  onAjustAnchor(): void {
    const processFlow = Array.from(document.querySelectorAll('.stepCss'));

    for (let sibling of processFlow) {
      const currentLeft = parseInt(getComputedStyle(sibling).left || '0', 10);
      const newLeft = currentLeft + 15;
      (sibling as HTMLElement).style.left = `${newLeft}px`;
    }
  }

  onSelectStep(event: MouseEvent, stepCss: StepCss) {
    this.ngSelectStep.emit({ event, stepCss });
  }

  onShowForm(event: MouseEvent, stepCss: StepCss) {
    if (this.showFormSelected) {
      this.showFormSelected.emit({ event, stepCss });
    }
  }
}
