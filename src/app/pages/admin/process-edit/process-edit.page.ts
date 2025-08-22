import { Component, ViewChild, ElementRef, OnDestroy, HostListener } from '@angular/core';
import { IonicModule, IonPopover } from '@ionic/angular';
import { ApiService, DataFormParam, DialogService, Endpoint, Process, RedirectService, ScreenSize, ScreenSizeService, Step, StorageService, UserAuth, DraggableDirective, DroppableDirective, Coords, UserRole } from '@app/core';
import { NewProcessNameComponent } from '@app/core/components/new-process-name/new-process-name.component';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MenuContextCss, ProcessFlowEditComponent } from './components/process-flow-edit/process-flow-edit.component';
import { ConfigDataFormComponent } from './components/config-data-form/config-data-form.component';
import { LayoutService } from '@app/core/services/layout.service/layout.service';
import { StepEditPanelComponent } from '@app/pages/admin/process-edit/components/step-edit-panel/step-edit-panel.component';
import { PreviewDataParamsComponent } from '@app/pages/preview-data-params/preview-data-params.component';
import { SelectTemplateComponent } from '@app/pages/admin/process-edit/components/select-template/select-template.component';

export const ArrayOverlay = ["Arrow", {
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
  selector: 'app-process-edit',
  templateUrl: './process-edit.page.html',
  styleUrls: ['./process-edit.page.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    DraggableDirective,
    DroppableDirective,
    PreviewDataParamsComponent,
    ConfigDataFormComponent,
    ProcessFlowEditComponent,
    StepEditPanelComponent
  ],
})
export class ProcessEditPage implements OnDestroy {

  @ViewChild('popoverTransaction') popoverTransaction: IonPopover | undefined;
  @ViewChild('popoverMenuEndpoint') popoverMenuEndpoint: IonPopover | undefined;

  @ViewChild(ProcessFlowEditComponent) processFlowEditComponent?: ProcessFlowEditComponent;
  @ViewChild(PreviewDataParamsComponent) previewDataFormParams!: PreviewDataParamsComponent;
  @ViewChild(PreviewDataParamsComponent) previewDataNotifyParams!: PreviewDataParamsComponent;
  @ViewChild(StepEditPanelComponent) stepEditPanel!: StepEditPanelComponent;

  userAuth!: UserAuth;
  process!: Process;
  processId!: number;
  showEditName = false;
  isNew = false;
  isOpen = false;
  isSmallScreen = false;
  loadingData = false;

  showMenuEndpoint = false;

  menuX = 0;
  menuY = 0;
  currentEndpoint!: any;
  stepElementRef !: ElementRef;
  currentTypeEndpoint!: 'source' | 'target';
  anchorSelectedKeyCode: string = '';
  stepSelectedByAnchor!: Step;
  identifySelectedByAnchor: string | undefined;
  isPanelRolesOpen = true;
  isPanelRolesClosing = false;
  dataParamsSelected: DataFormParam[] | undefined = undefined;
  dataParamSelected: DataFormParam | undefined = undefined;

  stepsCss: Step[] = [];
  endpointTargets: Endpoint[] = [];

  selectedStep: Step | undefined = undefined;
  hoverIndex: number | undefined = undefined;
  hoverFormParamIndex: number | undefined = undefined;
  selectedDataParamIndex: number | undefined = undefined;
  selectedDataParamNotifyIndex: number | undefined = undefined;

  anchorPositionsFilter!: { keyCode: string, label: string, icon: string, disabled?: boolean; }[];
  colors = ["primary", "secondary", "tertiary", "success", "warning", "danger", "light", "medium", "dark"];
  anchorPositions = [
    { "keyCode": "Top", "label": "Arriba", "icon": "arrow-up-outline" },
    { "keyCode": "Bottom", "label": "Abajo", "icon": "arrow-down-outline" },
    { "keyCode": "Left", "label": "Izquierda", "icon": "arrow-back-outline" },
    { "keyCode": "Right", "label": "Derecha", "icon": "arrow-forward-outline" }
  ];

  targetEndpointTempCache!: any;
  roleList: UserRole[] = [];
  validityMovPositionLabel: number | undefined = undefined;
  validityMovPositionYes: number | undefined = undefined;
  validityMovPositionNo: number | undefined = undefined;

  constructor(
    private readonly apiService: ApiService,
    private readonly dialogService: DialogService,
    private readonly storageService: StorageService,
    private readonly redirectService: RedirectService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly layoutService: LayoutService
  ) {
  }

  ionViewDidEnter() {
    this.initialize();
    this.initializeScreenSize();
  }

  ngOnDestroy() {
    console.log('MyComponent destroyed: Subscriptions unsubscribed.');
  }

  async initialize() {

    this.layoutService.setCompactMenu(true);

    this.userAuth = await this.storageService.getUserAuth() as UserAuth;

    const loadingElement = await this.dialogService.showLoading({ message: 'Cargando...' });
    const dataPage = await this.storageService.getParamsPage();

    let unAuthorized = false;
    const roleList = await this.apiService.getUserRoleList().catch(e => {
      unAuthorized = e.status === 401;
    });
    if (roleList) {
      this.roleList = roleList;
    }

    this.loadPage(dataPage, unAuthorized);
    this.loadingData = true;
    loadingElement.dismiss();
  }

  initializeScreenSize() {

    this.isSmallScreen = window.innerWidth < 680;

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.innerWidth < 680;
    });
  }

  async loadPage(dataPage: any, unAuthorized: boolean) {
    const startStep = {
      id: Date.now() + 1,
      keyCode: "start",
      label: "Inicio",
      labelKey: "Inicio",
      class: "draggable-item item-end",
      state: "A",
      coords: { x: 26, y: 26 }
    };

    const isNewPage = dataPage?.page === "admin/process-create" && dataPage.data?.action === "new";
    const isEditPage = dataPage?.page === "admin/process-edit";

    if (isEditPage && dataPage?.data) {
      const processId = Number(dataPage.data['processId']);
      if (processId) {
        try {
          const process = await this.apiService.getProcessById(processId);
          if (process) {
            await this.loadProcess(process, processId, startStep);
          }
        } catch (e) {
          await this.dialogService.showMessageError(JSON.stringify(e));
        }
      }

    } else if (isNewPage) {
      if (!unAuthorized) {
        this.createNewProcess(dataPage.data, startStep);
      }

    } else if (!unAuthorized) {
      this.presentNewProcess();
    }
  }

  async loadProcess(process: Process, processId: number, startStep: Step) {
    this.processId = processId;
    this.isNew = false;
    this.endpointTargets = process.endpointTargets || [];

    try {
      if (!process.stepList || process.stepList.length === 0) {
        process.stepList = [startStep];
      } else if (!process.stepList.some(p => p.keyCode === 'start')) {
        process.stepList.push(startStep);
      }

      for (const step of process.stepList) {
        if (step.state == 'A') {
          this.addStepCss(step);
        }
      }

      process.roles = process.roles || [];

      if (process.rolesList) {
        for (const roleId of process.rolesList.split(',')) {
          const role = this.roleList.find(r => r.id == Number(roleId));
          if (role) process.roles.push(role);
        }
      }

      setTimeout(() => {
        this.processFlowEditComponent?.initializeEndpointTargets()
        this.loadingData = false;
      }, 100);

      this.process = process;

    } catch (e) {
      this.dialogService.showMessageError(JSON.stringify(e));
    }
  }

  createNewProcess(data: { processTypeId: number, processName: string }, startStep: Step) {
    this.isNew = true;
    this.processId = Date.now();
    this.process = {
      id: this.processId,
      processTypeId: data.processTypeId,
      name: data.processName,
      comments: '',
      state: 'A',
      stepList: [],
      roles: [],
      rolesList: ''
    };
    this.addStepCss(startStep);
  }

  async presentChangeName() {

    let alert = await this.dialogService.showInputAlert({
      header: this.isNew ? 'Nombre del Producto' : 'Cambiar Nombre',
      subHeader: '',
      inputs: [{
        placeholder: 'Nombre',
        value: this.process.name,
        name: 'name',
        attributes: {
          maxlength: 120,
        },
      }, {
        placeholder: "Comentarios",
        name: "comments",
        value: this.process.comments,
        type: 'textarea',
      }],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          handler: data => {
            console.log('Cancel clicked.');
          }
        },
        {
          text: 'Aceptar',
          handler: data => {

            this.process.name = data.name;
            this.process.comments = data.comments;
          }
        }
      ],
    });

    await alert.present();
  }

  async onPublish() {

    const process = this.buildProcess();
    const processId = process.id;

    const response = await this.apiService.saveProcess(process).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response && process.stepList) {

      this.retrieveResponse(response, process);
      this.storageService.pushProcess(this.userAuth, process, processId);
      this.dialogService.showMessageSuccess('Proceso modificado exitósamente');
      this.redirectService.redirectTo('admin/process-edit', { processId: process.id });
    }
  }

  buildProcess() {

    const process = this.process;

    process.stepList = this.stepsCss.map((stepCss) => {
      const step: Step = {
        ...stepCss,
        coords: stepCss.coords,
      }
      return step;
    });

    process.endpointTargets = this.endpointTargets.map((endpoint) => {
      const endpointTmp = endpoint;
      delete endpointTmp.targetEndpoint;
      endpointTmp.selfSourceEndpoints = [];
      return endpointTmp;
    });

    if (this.process.roles) {
      process.rolesList = this.process.roles.map(r => r.id).join(',');
    }

    return process;
  }

  retrieveResponse(response: any, process: Process): void {
    const processId = process.id;
    const dataResponse = response[`saveProcess-${processId}`];
    if (!dataResponse || !process.stepList) return;

    const dataProcess = dataResponse.insert ?? dataResponse.update;
    process.id = Number(dataProcess.id);

    const stepListResponse = dataProcess.steps ?? {};
    const endpointTargets = process.endpointTargets ?? [];

    for (const step of process.stepList) {
      const originalStepId = step.id;
      const savedStep = stepListResponse[`saveStep-${originalStepId}`]?.insert;

      if (!savedStep) continue;

      const newStepId = Number(savedStep.id);
      step.id = newStepId;

      for (const endpoint of endpointTargets) {
        if (endpoint.targetId === originalStepId) {
          endpoint.targetId = newStepId;
        }

        endpoint.sourceIds?.forEach(source => {
          if (source.sourceId === originalStepId) {
            source.sourceId = newStepId;
          }
        });
      }
    }
  }

  onAddStepOrDataParam(event: any, indexPosition?: any) {

    if (event.data && event.data.keyCode == 'role') {
      this.addRole(event.data);
    }
    else if (event.data) {
      this.validateStep(event);
    }
    else if (event.formParamIndex >= 0 && this.selectedStep && indexPosition && indexPosition.index >= 0) {
      this.validateForm(event, indexPosition);
    }
  }

  async validateStep({ data: step, coords }: { data: Step; coords: Coords }) {
    if (!step) return;

    step.coords = coords;

    if (step.keyCode === 'process') {
      try {
        const process = await this.presenterAddProcess();
        if (!process) return;
        step.process = process;
        step.label = process.name;
      } catch (e) {
        this.dialogService.showMessageError(JSON.stringify(e));
        return;
      }
    } else if (step.keyCode === 'notify' || step.keyCode === 'form') {
      try {
        const dataParamsTemplate = await this.showTemplateSelect(step.keyCode);
        if (step.keyCode === 'notify' && step.notify && dataParamsTemplate) {
          step.notify.dataParams = dataParamsTemplate.dataParams;
          this.selectStep(new Event('custom'), step);
        } else if (step.keyCode === 'form' && dataParamsTemplate) {
          step.form = { dataParams: dataParamsTemplate };
          this.selectStep(new Event('custom'), step);
        }
      } catch (e) {
        this.dialogService.showMessageError(JSON.stringify(e));
        return;
      }
    }

    this.addStepCss(step);
  }


  validateForm(event: any, indexPosition?: any) {
    const indexOri = event.formParamIndex; // Posición inicial
    const indexFinal = indexPosition.index; // Posición final
    const list = this.selectedStep?.form?.dataParams;
    if (indexOri >= 0 && list && indexOri < list.length) {
      // Extraer el elemento de la posición original
      const itemToMove = list.splice(indexOri, 1)[0];

      // Insertarlo en la última posición
      list.splice(indexFinal, 0, itemToMove);
    }
  }

  async presenterAddProcess(): Promise<Process> {
    try {
      const response = await this.apiService.getProcessList().catch((e) =>
        this.dialogService.showMessageError(JSON.stringify(e))
      );
      const processList: Process[] = (response?.processList ?? [] as Process[])
        .filter((process: Process) => process.id !== this.processId);

      if (processList.length === 0) {
        throw new Error('No hay procesos para adicionar');
      }

      return new Promise<Process>((resolve) => {
        this.dialogService.showAlert({
          header: 'Selecciona un proceso',
          inputs: processList.map((item) => ({
            type: 'radio',
            label: item.name,
            value: item
          })),
          buttons: [
            {
              text: 'Cancelar',
              role: 'cancel'
            },
            {
              text: 'Aceptar',
              handler: (process: Process) => {
                if (process) resolve(process);
              }
            }
          ]
        });
      });

    } catch (error) {
      this.dialogService.showMessageError(JSON.stringify(error));
      throw error;
    }
  }


  async addRole(data: { labelKey: string, keyCode: string, id: number }) {

    if (!this.process.roles || typeof this.process.roles == 'number') {
      this.process.roles = [];
    }

    const exists = this.process.roles.find(r => r.id == data.id && r.state == 'A');
    if (!exists) {
      const size = this.process.roles.length;
      const role: UserRole = {
        id: data.id || Date.now() + size,
        state: 'A',
        name: data.labelKey,
        description: '',
        orgId: this.userAuth.orgId
      }
      this.process.roles.push(role);

      if (!this.isPanelRolesOpen) {
        this.togglePanelRoles();
      }
    }
  }

  async addStepCss(step: Step) {

    let label = step.labelKey;
    const stepId = step.id ? step.id : Date.now();

    const stepCss = {
      ...step,
      class: step.class,
      subClass: step.subClass,
      targetConnect: false,
      sourceIdConnect: [],
      label: step.label || label,
      id: Number(stepId),
      state: 'A'
    };

    this.stepsCss.push(stepCss);

    // Event programming logic
    setTimeout(() => {
      this.processFlowEditComponent?.addStepCss(stepCss);
    }, 100);
  }

  async showTemplateSelect(typeFile: string) {

    const modal = await this.dialogService.showModal({
      component: SelectTemplateComponent,
      componentProps: {
        typeFile: typeFile
      },
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();

    return data;
  }


  showContextMenu(data: MenuContextCss) {

    const { event, step, stepElementRef, typeEndpoint, endpoint, anchor, identify } = data;
    this.currentEndpoint = endpoint;

    if (this.popoverMenuEndpoint) this.popoverMenuEndpoint.event = event;
    this.showMenuEndpoint = true;
    this.anchorSelectedKeyCode = anchor;
    this.stepSelectedByAnchor = step;
    this.identifySelectedByAnchor = identify;
    this.currentTypeEndpoint = typeEndpoint;
    const listAncors: string[] = [];

    for (let endpoint of this.endpointTargets) {
      if (endpoint.targetId == step.id) {
        listAncors.push(endpoint.anchorTarget);
        if (typeEndpoint == 'source') {
          if (endpoint.targetEndpoint) {
            this.targetEndpointTempCache = endpoint;
          }
        }
        break;
      }
    }

    for (let endpoint of this.endpointTargets) {
      const anchor = endpoint.sourceIds.find((s) => s.sourceId == step.id)
      if (anchor) {
        listAncors.push(anchor.anchorSource);
      }
    }

    this.anchorPositionsFilter = this.anchorPositions.map((anchor => {

      return {
        keyCode: anchor.keyCode,
        label: anchor.label,
        icon: anchor.icon,
        disabled: listAncors.includes(anchor.keyCode)
      }
    }));

    this.stepElementRef = stepElementRef;
  }

  hideContextMenu() {
    this.showMenuEndpoint = false;
    if (this.targetEndpointTempCache?.targetEndpoint) {
      const isVisible = this.targetEndpointTempCache.sourceIds.length > 0;
      this.targetEndpointTempCache.targetEndpoint.setVisible(isVisible);
    }
    this.targetEndpointTempCache = undefined;
  }

  changeAnchor(stepSelectedByAnchor: Step, anchorOld: string, anchor: string, identifySelectedByAnchor: string | undefined = undefined) {

    if (!this.currentEndpoint) return;

    const step = stepSelectedByAnchor;
    const typeEndpoint = this.currentTypeEndpoint;
    const stepElementRef = this.currentEndpoint.elementId;
    const currentEndpoint = this.currentEndpoint;
    this.processFlowEditComponent?.changeAnchor(stepElementRef, anchor, anchorOld, step, currentEndpoint, typeEndpoint, identifySelectedByAnchor);
    this.hideContextMenu();
  }

  deleteRelations(step: Step, anchor: string) {
    const elementId = this.currentEndpoint.elementId;
    this.processFlowEditComponent?.deleteRelations(step.id, elementId, anchor)
    this.hideContextMenu();
  }

  async goToProcessList(disableBack?: boolean) {
    await this.redirectService.redirectTo('admin/process-list', undefined, true, disableBack);
  }

  onSelectStep(data: { event: Event, step: Step }) {
    const { event, step } = data;

    event.stopPropagation(); // Evita que se cierre el panel al hacer clic en otro lugar
    if (step.keyCode === 'start') return;
    this.selectedStep = step;
    this.dataParamsSelected = undefined;
    if (step.form?.dataParams) {
      this.dataParamsSelected = step.form.dataParams;
    }
    else if (step.notify?.dataParams) {
      this.dataParamsSelected = step.notify.dataParams;
    }
    this.dataParamSelected = undefined;
    this.hoverIndex = undefined;
  }

  selectStep(event: Event, step: Step) {
    event.stopPropagation(); // Evita que se cierre el panel al hacer clic en otro lugar
    if (step.keyCode === 'start') return;
    this.selectedStep = step;
    this.dataParamSelected = undefined;
    this.hoverIndex = undefined;
    this.dataParamsSelected = this.selectedStep?.form?.dataParams || this.selectedStep?.notify?.dataParams;
  }

  async onPresentDeleteStep(step: Step) {

    const labels: Record<string, string> = {
      form: ' el formulario',
      notify: ' la notificación',
      validity: ' la validación',
      agenda: ' la agenda',
      process: ' el proceso',
      end: ' el paso fin',
      task: ' la tarea',
      agend: ' la agenda'
    };

    const label = labels[step.keyCode] ?? '';

    let alert = await this.dialogService.showAlert({
      header: `Estás seguro que deseas eliminar ${label} ?`,
      subHeader: 'Confirma para eliminar el recurso',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          cssClass: "alert-button-cancel",
          handler: data => {
            console.log('Cancel clicked.');
          }
        },
        {
          text: 'Aceptar',
          cssClass: 'alert-delete-confirm',
          handler: data => {

            this.deleteStep(step);
          }
        }
      ],
    });

    await alert.present();
  }

  deleteStep(step: Step) {
    this.processFlowEditComponent?.deleteStep(step.id);
    step.state = 'B';
    this.onCloseStepPanel();
  }

  onCloseStepPanel() {
    this.selectedStep = undefined;
    this.dataParamsSelected = undefined;
    this.dataParamSelected = undefined;
    this.hoverIndex = undefined;
    this.processFlowEditComponent?.cleanStepSelected();
  }

  onCloseDataParam() {
    this.dataParamsSelected = undefined;
    this.onCloseDataConfigFormParam();
  }

  onCloseDataConfigFormParam() {
    this.dataParamSelected = undefined;
  }

  onDeleteDataParam(data: { index: number, dataParams: DataFormParam[] }) {
    const { index, dataParams } = data
    dataParams.splice(index, 1);
    this.onCloseDataConfigFormParam();
  }

  onLoadTemplateParam(data: { index: number, dataParams: DataFormParam[] }) {
    const { dataParams } = data;

    if (this.selectedStep?.form?.dataParams) {
      this.selectedStep.form.dataParams = dataParams;
    }
    if (this.selectedStep?.notify?.dataParams) {
      this.selectedStep.notify.dataParams = dataParams;
    }
    this.dataParamsSelected = dataParams;
    this.onCloseDataConfigFormParam();
  }

  presentPopoverAction(e: Event) {
    if (this.popoverTransaction) this.popoverTransaction.event = e;
    this.isOpen = true;
  }

  presentEnableProcess(process: Process) {

    this.closePopover();

    this.dialogService.showAlert({
      header: '¿Seguro que deseas activar el proceso?',
      subHeader: 'Confirma para activarlo',
      message: '',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Activar',
          cssClass: 'alert-success-confirm',
          handler: async () => {

            this.onModifySateProcess(process, 'A');

          },
        },
      ],
    });

  }

  presentUnableProcess(process: Process) {

    this.closePopover();

    this.dialogService.showAlert({
      header: '¿Seguro que deseas inactivar el proceso?',
      subHeader: 'Confirma para inactivarlo',
      message: '',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Inactivar',
          cssClass: 'alert-delete-confirm',
          handler: async () => {

            this.onModifySateProcess(process, 'B');

          },
        },
      ],
    });

  }

  presentDeleteProcess(process: Process) {

    this.closePopover();

    this.dialogService.showAlert({
      header: '¿Seguro que deseas eliminar el proceso?',
      subHeader: 'Confirma para eliminar',
      message: '',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Eliminar',
          cssClass: 'alert-delete-confirm',
          handler: async () => {

            this.onModifySateProcess(process, 'D');

          },
        },
      ],
    });

  }

  async onModifySateProcess(process: Process, state: string) {

    const processId = process.id;
    process.state = state;

    const response = await this.apiService.saveProcess(process).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response) {

      const dataResponse = response['saveProcess-' + processId];
      if (dataResponse) {

        const data = dataResponse['insert'] ?? dataResponse['update'];
        process.id = Number(data['id']);
        this.storageService.pushProcess(this.userAuth, process, processId);
        let action = 'borrado';
        if (state === 'A') action = 'activado';
        else if (state === 'B') action = 'inactivado';

        this.dialogService.showMessageSuccess(`Proceso ${action} exitósamente`);
        if (state == 'D') {
          await this.goToProcessList();
        }
        else {
          this.redirectService.redirectTo('admin/process-edit', { processId: process.id }, true, true);
        }
      }
    }

  }

  async presentNewProcess() {
    const modal = await this.dialogService.showModal({
      component: NewProcessNameComponent,
      componentProps: {

      },
      cssClass: 'dialog-size-xs'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      const { name, type } = data;
      this.redirectService.redirectTo('admin/process-create', { processName: name, action: 'new', processTypeId: type });
      this.initialize();
    }
  }

  onDataParamClickPreview(index: number) {
    if (this.dataParamsSelected) {
      this.dataParamSelected = this.dataParamsSelected[index];
    }
    this.selectedDataParamIndex = index;
    this.stepEditPanel?.setDataParamEditClick(index);
  }

  onDataParamClickFromStepEdit(index: number) {

    if (this.dataParamsSelected) {
      this.dataParamSelected = this.dataParamsSelected[index];
    }
    this.selectedDataParamIndex = index;
    this.previewDataFormParams?.onSelectedIndex(index);
    this.previewDataNotifyParams?.onSelectedIndex(index);
  }

  closePopover() {
    if (this.popoverTransaction) {
      this.popoverTransaction.dismiss();
    }
  }

  togglePanelRoles() {
    if (this.isPanelRolesOpen) {
      // Agregar clase de cierre
      this.isPanelRolesClosing = true;
      setTimeout(() => {
        // Desactivar ambas clases después de la animación
        this.isPanelRolesOpen = false;
        this.isPanelRolesClosing = false;
      }, 300); // Tiempo igual al de la transición CSS
    } else {
      // Abrir el panel inmediatamente
      this.isPanelRolesOpen = true;
    }
  }

  deleteRoleAssigned(index: number) {
    if (this.process.roles) {
      this.process.roles.splice(index, 1);
    }
  }

  onUndo() {

  }

  onRedoUndo() {

  }


  @HostListener('document:keydown.escape', ['$event'])
  async handleEscapeKey(event: KeyboardEvent) {
    if (this.dataParamSelected) {
      this.dataParamSelected = undefined;
    }
    else if (this.dataParamsSelected) {
      this.dataParamsSelected = undefined;
      if (this.selectedStep?.keyCode == 'form' || this.selectedStep?.keyCode == 'notify') {
        this.onCloseStepPanel();
      }
    }
    else {
      this.onCloseStepPanel();
    }
  }

  onDataParamHover(index: number | undefined) {
    this.previewDataFormParams?.onSelectedIndexHover(index);
    this.previewDataNotifyParams?.onSelectedIndexHover(index);
  }

  onStartMovingValidityPartPosition(event: { index?: number, part: string }) {
    this.validityMovPositionLabel = event.part === 'label' ? event.index : undefined;
    this.validityMovPositionYes = event.part === 'yes' ? event.index : undefined;
    this.validityMovPositionNo = event.part === 'no' ? event.index : undefined;
  }

}