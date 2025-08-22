import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, Client, DialogService, LegalCase, Task, RedirectService, LegalAct, ProcessType, StorageService, ScreenSize, ScreenSizeService, Process, Step, DataFormParam, StepHistory, UserAuth, EmailService, EmailNotify } from '@app/core';
import { IonicModule } from '@ionic/angular';
import { ProcessFlowComponent } from '@app/components/process-flow/process-flow.component';
import { NewFormParamsComponent } from '@app/core/components/new-form-params/new-form-params.component';
import { format } from 'date-fns';
import { AgendaData, AgendaService } from '@app/core/services/agenda.services/agenda.service';
import { ConfigIdEntity } from '@app/core/models/config-id-entity';
import { environment } from '@env/environment';
import { NewAgendCardComponent } from '@app/core/components/new-agend-card/new-agend-card.component';
import { PreviewDataParamsComponent } from '../preview-data-params/preview-data-params.component';

interface StepCss {
  step: Step;
  stepHistoryId?: number;
  stepHistory?: StepHistory;
  dataForm?: FormGroup;
  iteration: number;
  errorMessage?: string;
}
@Component({
  selector: 'app-legal-case',
  templateUrl: './legal-case.page.html',
  styleUrls: ['./legal-case.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, ProcessFlowComponent, PreviewDataParamsComponent, NewFormParamsComponent]
})
export class LegalCasePage {

  @ViewChild('processFlow', { static: false }) processFlowComponent: ProcessFlowComponent | undefined;
  @ViewChild('newFormParams', { static: false }) newFormParamsComponent: NewFormParamsComponent | undefined;

  params!: string;
  processType!: ProcessType;
  process!: Process;
  client!: Client;
  legalCase!: LegalCase;
  nextStepList: Step[] = [];
  agendas: AgendaData[] = [];

  legalCodeForm = new FormGroup({
    legalCaseCode: new FormControl('', [Validators.required]),
    legalCaseCodePrefix: new FormControl('', [Validators.required]),
    legalCaseCodePosfit: new FormControl('', [Validators.required]),
    remark: new FormControl('', [Validators.required]),
    startDate: new FormControl('', [Validators.required]),
    state: new FormControl('', []),
    processName: new FormControl('', []),
    comments: new FormControl('', [])
  });

  loading = true;
  isLandscape = false;
  contentWidth!: number;
  tabSelected: string = 'info';
  legalActs: LegalAct[] = [];
  tasks: Task[] = [];
  formCssList: StepCss[] = [];
  stepHistories: StepHistory[] = [];
  notes = '';
  stepStart!: Step;
  newFormParamsOpen: boolean = false;
  formCssSelected: StepCss | undefined;
  formCssSelectedIndex: number | undefined;
  formCssSelectedIndexOver: number | undefined;
  stepHistorySelected: StepHistory | undefined;

  configIdEntity: ConfigIdEntity = environment.configIdEntity;
  stepHistoryList: StepCss[] = [];

  constructor(
    private readonly apiService: ApiService,
    private readonly storageServices: StorageService,
    private readonly redirectService: RedirectService,
    private readonly dialogService: DialogService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly emailService: EmailService,
    private readonly agendaService: AgendaService,
    private readonly fb: FormBuilder
  ) {

  }

  async ionViewDidEnter() {

    this.initialize();

    this.contentWidth = (document.querySelector('ion-router-outlet') as HTMLElement).clientWidth;
    this.isLandscape = window.innerWidth > 992;

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.contentWidth = (document.querySelector('ion-router-outlet') as HTMLElement).clientWidth;
      this.isLandscape = this.contentWidth > 992;
      this.isLandscape = screenSize.isLandscape;
    });
  }

  async initialize() {

    const loadingElement = await this.dialogService.showLoading();
    this.formCssList = [];
    this.notes = '';
    this.legalActs = [];
    this.tasks = [];

    const dataPage = await this.storageServices.getParamsPage();
    if (!dataPage?.data || dataPage?.page !== "legal-case") {
      await this.redirectService.goToHome();
      return;
    }

    const { data } = dataPage;

    const clientId = data['clientId'];
    const legalCaseId = data['legalCaseId'];
    const userAuth = await this.storageServices.getUserAuth() as UserAuth;

    const response = await this.apiService.getLegalCaseById(legalCaseId).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    const client = await this.apiService.getClientById(clientId).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response && client && response.legalCase && response.stepHistories) {

      this.stepHistories = response.stepHistories;
      this.client = client;
      this.legalCase = response.legalCase;
      this.legalCase.client = client;
      this.legalCase.id = legalCaseId;

      const process = await this.apiService.getProcessById(this.legalCase.processId).catch((e) => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });

      if (process) {

        let legalCaseCode = this.legalCase.legalCaseCode;

        this.initializeEntityCode(legalCaseCode, process);

        this.legalCase.process = process;

        this.stepHistories.forEach((stepHistory) => {

          const step = process.stepList?.find(s => s.id == stepHistory.stepId);
          if (step?.form?.dataParams) {

            if (!this.formCssList.find(s => s.step.id == stepHistory.stepId)) {
              this.rebuildHistory(step, step.form.dataParams, stepHistory);
            }
          }
        });

        this.process = process;

        this.initializeStart(false);
      }
    }

    const agendas = await this.agendaService.getAgendas(userAuth, clientId, '1900/01/01', '2050/12/31');
    if (agendas) {
      this.agendas = agendas;
    }

    loadingElement.dismiss();
  }

  initializeEntityCode(legalCaseCode: string, process: Process) {

    let prefix: string | undefined = undefined;
    let posfit: string | undefined = undefined;

    const parts = legalCaseCode.split('-');

    if (this.configIdEntity.posfit && this.configIdEntity.prefix && parts.length === 3) {
      prefix = parts[0];
      legalCaseCode = parts[1];
      posfit = parts[2];
    } else if (this.configIdEntity.posfit && parts.length === 2) {
      legalCaseCode = parts[0];
      posfit = parts[1];
    } else if (this.configIdEntity.prefix && parts.length >= 2) {
      prefix = parts[0];
      legalCaseCode = parts[1];
    }

    console.log('Prefix:', prefix);

    if (posfit) {
      this.legalCodeForm.get('legalCaseCodePosfit')?.setValue(posfit);
    }

    this.legalCodeForm.get('legalCaseCode')?.setValue(legalCaseCode);
    this.legalCodeForm.get('remark')?.setValue(this.legalCase?.remark ?? '');
    this.legalCodeForm.get('startDate')?.setValue(this.legalCase?.startDate ?? '');
    this.legalCodeForm.get('processName')?.setValue(process.name);
  }


  async initializeStart(requireExecute: boolean) {

    this.legalActs = [];
    this.nextStepList = [];
    this.notes = '';

    const stepStart = this.process.stepList?.find(pr => pr.keyCode === 'start') as Step;
    this.stepStart = stepStart;
    this.stepHistoryList = [];
    this.addLegalAct(stepStart);

    const stepCssStart = {
      step: stepStart,
      iteration: 1
    };

    const responseAnySave = await this.initializeChildStep(stepCssStart, requireExecute);

    if (responseAnySave) {
      await this.initialize();
    }

    setTimeout(() => { this.loading = true; }, 400);

  }

  async initializeChildStep(stepCss: StepCss, requireExecute: boolean, stepHistoryOri: StepHistory | undefined = undefined): Promise<boolean> {

    let responseSave = false;

    if (this.stepHistoryList.some(s => s.step.id == stepCss.step.id && s.iteration == stepCss.iteration)) {
      return false;
    };

    this.stepHistoryList.push(stepCss);

    const nextSteps = this.onNextStep(stepCss.step, stepHistoryOri);

    for (const nextStep of nextSteps) {

      this.nextStepList.push(nextStep);

      const stepHistory = this.stepHistories.find((sH) => sH.stepId === nextStep.id);

      if (nextStep.form?.dataParams) {
        this.rebuildHistory(nextStep, nextStep.form.dataParams, stepHistory);
      }

      if (!stepHistory) {
        if (requireExecute && await this.executeStep({ step: nextStep, iteration: 1 })) {
          responseSave = true;
        }
      } else {
        this.addLegalAct(nextStep, stepHistory);

        const stepNextCss: StepCss = { step: nextStep, iteration: 1 };
        if (await this.initializeChildStep(stepNextCss, requireExecute, stepHistory)) {
          responseSave = true;
        }
      }
    }


    return responseSave;
  }

  addLegalAct(step: Step, stepHistory: StepHistory | undefined = undefined) {

    let result: any = {}
    if (stepHistory && typeof stepHistory.result == 'string' && stepHistory.result.length > 0) {
      try {
        result = JSON.parse(stepHistory.result);
      } catch (error) {
        console.log(error)
      }
    }

    const name = this.resolveStepName(step, result);

    const startDate = this.legalCase.startDate ?? '';
    const comments = step.comments ?? '';

    this.legalActs.push({
      name: name,
      startDate: startDate,
      comments: comments,
      stepId: step.id,
      step: step
    });

    this.notes += `${startDate} - ${name} ${comments.length > 0 ? '-' : ''} ${comments}\n`;

    this.legalCodeForm.get('comments')?.setValue(this.notes);
  }

  private resolveStepName(step: Step, result: any): string {
    const { keyCode, label } = step;

    switch (keyCode) {
      case 'start':
        return label || 'Inicio del caso';
      case 'notify':
        return label.toLowerCase().includes('notifica') ? label : `Notificación enviada: ${label}`;
      case 'agenda':
        return `Agenda programada: ${label}`;
      case 'validity':
        if (result && typeof result === 'object') {
          const action = result.validity ? 'Verdadero' : 'Falso';
          return `resultado de la validacion${action}`;
        }
        break;
    }

    return label;
  }

  onNextStep(step: Step, stepHistoryOri: StepHistory | undefined = undefined): Step[] {

    const process = this.process;
    const stepStartid = step.id;
    const stepCssList: Step[] = [];

    if (process.endpointTargets) {

      const anchor = stepHistoryOri ? this.getAnchorFromHistory(step, stepHistoryOri) : null;

      const nextEndpoints = process.endpointTargets.filter(endpoint => {
        return endpoint.sourceIds.some(sour => {
          if (anchor && step.validity) {

            const expectedAnchor = anchor === 'anchorYes' ? step.validity.anchorPartYes : step.validity.anchorPartNo;
            return sour.sourceId === stepStartid && sour.anchorSource == expectedAnchor;
          }
          return sour.sourceId === stepStartid;
        });
      });


      if (nextEndpoints && nextEndpoints.length > 0) {

        for (let endpoint of nextEndpoints) {
          const targetId = endpoint.targetId;
          const stepChild = process.stepList?.find((st) => { return st.id == targetId });
          if (stepChild) {
            stepCssList.push(stepChild);
          }
        }
      }
    }

    return stepCssList;
  }

  getAnchorFromHistory(step: Step, stepHistoryOri: StepHistory): string | undefined {
    if (!step.validity) return undefined;

    try {
      const result = JSON.parse(stepHistoryOri.result);
      if (typeof result.validity === 'undefined') return undefined;
      return result.validity ? 'anchorYes' : 'anchorNo';
    } catch (e) {
      console.error('Error parsing stepHistoryOri.result:', e);
      return undefined;
    }
  }
  async executeStep(stepCss: StepCss, stepHistory: StepHistory | undefined = undefined) {

    const actions: any = {
      'validity': async () => await this.goToValidity(stepCss, stepHistory),
      'agenda': async () => await this.goToAgenda(stepCss, stepHistory),
      'notify': async () => await this.goToSendNotify(stepCss),
      'form': async () => await this.goToFormParams(stepCss, stepHistory),
      'end': async () => await this.goToEnd(stepCss)
    };

    const action = actions[stepCss.step.keyCode];
    return action ? await action() : false;
  }

  async goToEnd(stepCss: StepCss): Promise<boolean> {
    const step = stepCss.step;
    const stepHistoryId = Date.now();
    const responseSave = await this.saveStepHistory(step, '', stepHistoryId, 1);
    return responseSave;
  }

  async goToValidity(stepCss: StepCss, stepHistory: StepHistory | undefined = undefined): Promise<boolean> {
    const step = stepCss.step;
    if (step.validity && step.validity.typeSelected === 'auto') {
      const result = '{ "validity": true }';
      const stepHistoryId = stepHistory?.id ?? Number(new Date().getTime());

      const responseSave = await this.saveStepHistory(step, result, stepHistoryId, 1);
      return responseSave;
    }

    return new Promise((resolve) => {
      this.dialogService.showAlert({
        header: step.label,
        buttons: [
          {
            text: step.validity ? step.validity.labelNo : 'No',
            cssClass: "alert-button-cancel",
            role: 'cancel',
            handler: () => {

              const nextStepList = this.onFindNextStep(step, 'anchorNo');

              if (nextStepList.length === 1) {
                this.handleValidityResponse(step, false).then(resolve);
              }

            },
          },
          {
            text: step.validity ? step.validity.labelYes : 'Si',
            cssClass: 'alert-success-confirm',
            handler: () => {
              this.handleValidityResponse(step, true).then(resolve);
            },
          },
        ],
      }).then(alert => alert.present());
    });
  }

  private async handleValidityResponse(step: Step, isValid: boolean): Promise<boolean> {
    const result = `{ "validity": ${isValid} }`;
    const stepHistoryId = Date.now();

    const responseSave = await this.saveStepHistory(step, result, stepHistoryId, 1);
    if (responseSave) {
      const message = isValid
        ? 'Validación exitosa. Continúa al siguiente paso'
        : 'Finaliza el paso con la validación';
      this.dialogService.showMessageSuccess(message);
    }

    return responseSave;
  }

  async goToSendNotify(stepCss: StepCss): Promise<boolean> {
    const step = stepCss.step;
    if (!step.notify) return false;

    // Sustituye variables en destinatarios cc y cco
    let cc: string[] = Array.isArray(step.notify.cc) ? step.notify.cc : [];
    cc = cc.map(c =>
      c.replace('${cliente}', `<${this.client.name}|${this.client.email}>`)
        .replace('${abogado}', `<${this.client.name}|${this.client.email}>`)
    );

    let cco: string[] = Array.isArray(step.notify.cco) ? step.notify.cco : [];
    cco = cco.map(c =>
      c.replace('${cliente}', `<${this.client.name}|${this.client.email}>`)
        .replace('${abogado}', `<${this.client.name}|${this.client.email}>`)
    );

    const emailNotify: EmailNotify = {
      cc,
      cco,
      message: step.notify.message,
      type: 'email',
      subject: step.label,
    };

    const emailMessageFormat = this.formatEmailPreview(emailNotify);

    return new Promise<boolean>((resolve) => {
      this.dialogService.showAlert({
        header: 'Confirma el envío del correo',
        subHeader: stepCss.step.label,
        message: emailMessageFormat,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
            cssClass: 'alert-button-cancel',
            handler: () => resolve(false),
          },
          {
            text: 'Confirmar',
            cssClass: 'alert-success-confirm',
            handler: async () => {
              const result = await this.onSendNotify(stepCss, emailNotify);
              resolve(result);
            },
          },
        ],
      }).then(alert => alert.present());
    });
  }

  formatEmailPreview(email: EmailNotify): string {
    return `
    <strong>Asunto:</strong> ${email.subject}<br/>
    <strong>CC:</strong> ${email.cc.join(', ')}<br/>
    <strong>CCO:</strong> ${email.cco.join(', ')}<br/>
    <strong>Mensaje:</strong><br/>${email.message}
  `;
  }

  async onSendNotify(stepCss: StepCss, emailNotify: EmailNotify): Promise<boolean> {

    try {

      const notifyResponse = await this.emailService.sendEmail(emailNotify);
      if (notifyResponse) {
        const result = JSON.stringify({ ...notifyResponse });
        const stepHistoryId = Date.now();
        const responseSave = await this.saveStepHistory(stepCss.step, result, stepHistoryId, 1);
        return responseSave;
      }
    } catch (e) {
      this.dialogService.showMessageError(JSON.stringify(e));
    }

    return false;
  }

  async goToAgenda(stepCss: StepCss, stepHistory?: StepHistory): Promise<boolean> {
    const step = stepCss.step;
    if (!step.agenda) return false;
    this.scheduleAgenda(step);
    return true;
  }

  async sendAgenda(data: AgendaData, stepCss?: StepCss) {

    const step = stepCss?.step;

    const userAuth = await this.storageServices.getUserAuth() as UserAuth;

    const agendaData: AgendaData = {
      ...data,
      clientId: this.client.id,
      userId: userAuth.id
    };

    try {

      const agendaResponse = await this.agendaService.sendAgenda(agendaData);

      if (agendaResponse && step) {
        const result = JSON.stringify({ ...agendaResponse, ...agendaData });
        const stepHistoryId = Date.now();
        const responseSave = await this.saveStepHistory(step, result, stepHistoryId, 1);
        return responseSave;
      }

      if (agendaResponse) {
        this.dialogService.showMessageSuccess('La agenda ha sido registrada con éxito');
      }
      else {
        this.dialogService.showMessageError('No se pudo registrar la agenda. Por favor, intente nuevamente');
      }

      return agendaResponse;

    } catch (e) {
      this.dialogService.showMessageError('Ha ocurrido un error al registrar la agenda. ' + JSON.stringify(e));
    }

    return false;
  }

  scheduleAgenda(step: Step) {

    // Mostrar selector de fecha/hora manual
    this.showDateTimePicker(
      'Selecciona la fecha y hora',
      'Programación de agenda', '', step).then(data => {

        if (!data) return;

        const formattedDate = format(new Date(data.day + ' ' + data.time), 'yyyy-MM-dd HH:mm');

        this.dialogService.showAlert({
          header: step.label,
          message: `¿Confirmar programación de agenda para el día ${formattedDate}?`,
          buttons: [
            {
              text: 'Cancelar',
              cssClass: 'alert-button-cancel',
              role: 'cancel',
              handler: () => false,
            },
            {
              text: 'Aceptar',
              cssClass: 'alert-success-confirm',
              handler: () => {
                this.sendAgenda(data, { step, iteration: 1 });
              },
            },
          ],
        }).then(alert => alert.present());
      });
  }

  async showDateTimePicker(header?: string, subHeader?: string, defaultDate?: string, step: Step | undefined = undefined): Promise<AgendaData | null> {

    const modal = await this.dialogService.showModal({
      component: NewAgendCardComponent,
      componentProps: {
        header: header,
        step: step,
        subHeader: subHeader ?? '',
        defaultDate: defaultDate ?? new Date().toISOString(),
      },
    });

    await modal.present();
    const { data } = await modal.onDidDismiss();
    return data;
  }

  async goToFormParams(stepCss: StepCss, stepHistory: StepHistory | undefined = undefined) {
    const step = stepCss.step;
    this.newFormParamsOpen = true;
    this.formCssSelected = {
      iteration: 1,
      step: step
    };
    this.newFormParamsComponent?.initialize(this.formCssSelected, stepHistory);
  }

  async onCloseNewFormParam(data: any) {

    //normaliza la previsualizacion del formulario en el tab Info
    if (typeof this.formCssSelectedIndex != 'undefined') {
      this.onSelectFormLoaded(this.formCssList[this.formCssSelectedIndex], this.formCssSelectedIndex)
    };

    this.newFormParamsOpen = false;
    if (data?.action === 'confirm') {
      const _step = data.step;
      const result = data.result;
      const stepHistoryId = data.stepHistoryId ?? Number(new Date().getTime());
      const iteration = 1;
      const responseSave = await this.saveStepHistory(_step, result, stepHistoryId, iteration);
      if (responseSave) {
        this.dialogService.showMessageSuccess(`Registro guardado exitosamente`);
      }
    }
  }

  async saveStepHistory(step: Step, result: string, stepHistoryId: number, iteration: number) {

    const loadingElement = await this.dialogService.showLoading();

    const userAuth = await this.storageServices.getUserAuth() as UserAuth;
    const legalCaseId = this.legalCase.id;

    const stepHistory: StepHistory = {
      id: stepHistoryId,
      legalCaseId: legalCaseId,
      result: result,
      state: 'A',
      stepId: step.id,
      iteration: iteration || 1,
      executedBy: `${userAuth.id} - ${userAuth.name}`
    }

    const stepResponse = await this.apiService.saveStepHistory(legalCaseId, stepHistory).catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (stepResponse) {
      const responseKey = `saveStepHistory-${stepHistoryId}`;
      const data = stepResponse[responseKey]?.insert ?? stepResponse[responseKey]?.update;

      if (data) {
        stepHistory.id = Number(data.id);
        this.stepHistories.push(stepHistory);

        this.nextStepList = this.onFindNextStep(step).map(s => s.step);
        this.nextStepList.forEach(next =>
          this.processFlowComponent?.updateStepListsFromStepCss(next, false, true)
        );

        this.processFlowComponent?.updateStepListsFromStepCss(step, true, true);
        loadingElement.dismiss();

        return true;
      }
    }

    loadingElement.dismiss();

    return false;
  }

  async saveLegalCase() {

    const legalCaseCode = this.legalCodeForm.value.legalCaseCode;

    let legalCaseId = this.legalCase.id;

    const legalCase: LegalCase = {
      id: legalCaseId,
      legalCaseCode: legalCaseCode ?? '',
      clientId: this.client.id,
      remark: '',
      processTypeId: this.process.processTypeId,
      processId: this.process.id,
      lastComment: '',
      comments: '',
      state: 'A'
    }

    const response = await this.apiService.saveLegalCase(legalCase).catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response) {
      const dataResponse = response['saveLegalCase-' + legalCaseId];
      if (dataResponse) {
        const data = dataResponse['insert'] ?? dataResponse['update'];
        legalCase.id = Number(data['id']);
      }
      return legalCase;
    }

    return null;
  }

  goToLegalCaseList() {
    this.redirectService.redirectTo('legal-case-list');
  }

  rebuildHistory(step: Step, dataParams: DataFormParam[], stepHistory: StepHistory | undefined) {

    const dataForm = this.fb.group({});

    let dataFormValues = this.getDataFormValues(stepHistory)

    for (let formParams of dataParams) {

      const control = this.buildFormControl(formParams, dataFormValues);
      if (control) {
        dataForm.addControl(formParams.valueName!, control);
      }

    }

    const formCss = {
      step: step,
      dataForm: dataForm,
      stepHistoryId: stepHistory ? stepHistory.id : undefined,
      stepHistory: stepHistory,
      iteration: stepHistory ? stepHistory.iteration : 1
    };

    this.formCssList.push(formCss);

    if (!this.formCssSelectedIndexOver) {
      this.onSelectFormLoaded(formCss, 0);
    }

  }

  getDataFormValues(stepHistory: StepHistory | undefined): any {
    let dataFormValues = {}; // Inicializamos como objeto vacío

    if (stepHistory?.result && typeof stepHistory.result === 'string') {
      try {
        const parsed = JSON.parse(stepHistory.result);
        dataFormValues = parsed.dataFormValues ?? {}; // Usamos nullish coalescing en caso de que no exista 'dataFormValues'
      } catch (e) {
        console.error('Error parsing stepHistory result:', e);
      }
    }

    return dataFormValues;
  }

  private buildFormControl(param: DataFormParam, dataFormValues: any) {
    if (!param.valueName) return null;

    const value = dataFormValues[param.valueName];

    switch (param.keyCode) {
      case 'input':
      case 'textarea':
      case 'date':
        return this.fb.control(value, param.required ? Validators.required : []);
      case 'checkbox':
        if (param.checkbox?.items) {
          const selected = value ?? [];
          return this.fb.array(
            param.checkbox.items.map(item => this.fb.control(selected.includes(item))),
            param.required ? Validators.required : []
          );
        }
        return null;
      default:
        return null;
    }
  }

  onFormHasChanged(event: any, stepCss: StepCss) {
    alert('tiene cambios');
  }

  getFormattedLegalCaseCode(): string {
    const maxLength = 15;
    const name = this.client?.name ?? '';
    const spaces = '&nbsp;'.repeat(Math.max(0, maxLength - name.length));
    return name + spaces;
  }

  onPlayBtn() {
    this.initializeStart(true);
  }

  onSelectStep(data: any) {
    const stepCss: any = data.stepCss;
    const step: Step = stepCss.step;

    const stepHistory = this.stepHistories.find(s => s.stepId == step.id);
    if (!stepHistory) {
      const nextStepList = this.onFindNextStep(this.stepStart);
      const nextStep = nextStepList.find(s => s.step.id == step.id);
      if (!nextStep) {
        //return;
      }
    }

    this.executeStep(stepCss, stepHistory);
  }

  onFindNextStep(step: Step, anchor: string | undefined = undefined): StepCss[] {

    const formCssList: StepCss[] = [];
    const nextEndpoints = this.findMatchingEndpoints(step, anchor);

    if (nextEndpoints && nextEndpoints.length > 0) {

      for (let endpoint of nextEndpoints) {
        const targetId = endpoint.targetId;
        const stepChild = this.process.stepList?.find((st) => { return st.id == targetId });
        if (stepChild) {
          this.appendnextStepList(formCssList, stepChild);
        }
      }
    }

    return formCssList;
  }

  private appendnextStepList(stepCssList: StepCss[], step: Step): void {
    const existingHistory = this.stepHistories.find(s => s.stepId === step.id);

    if (!existingHistory) {
      stepCssList.push({ step, iteration: 1 });
    } else {
      const nestedSteps = this.onFindNextStep(step);
      stepCssList.push(...nestedSteps);
    }
  }

  private findMatchingEndpoints(step: Step, anchor?: string) {
    if (!this.process.endpointTargets) return [];

    return this.process.endpointTargets.filter(endpoint =>
      endpoint.sourceIds.some(({ sourceId, anchorSource }) =>
        sourceId === step.id &&
        (!anchor || anchorSource === step.validity?.anchorPartNo)
      )
    );
  }

  onEditClickForm(step: Step) {
    const stepHistory = this.stepHistories.find(s => s.id == step.id);
    this.executeStep({ step, iteration: 1 }, stepHistory);
  }

  onSelectFormLoadedOver(index: number | undefined = undefined) {
    this.formCssSelectedIndexOver = index;
  }

  onSelectFormLoaded(stepCss: StepCss | undefined = undefined, index: number | undefined = undefined) {
    this.formCssSelected = stepCss;
    if (stepCss) {
      this.stepHistorySelected = this.stepHistories.find(sH => sH.id == stepCss.stepHistoryId);
    }
    this.formCssSelectedIndex = index;
  }

  onPresenterNewAgend() {

    // Mostrar selector de fecha/hora manual
    this.showDateTimePicker(
      '📅 Programación de agenda',
      '').then(data => {

        if (!data) return;

        const formattedDate = format(new Date(`${data.day} ${data.time}`), 'yyyy-MM-dd HH:mm');

        this.dialogService.showAlert({
          header: 'label',
          message: `¿Confirmar programación de agenda para el día ${formattedDate}?`,
          buttons: [
            {
              text: 'Cancelar',
              cssClass: 'alert-button-cancel',
              role: 'cancel',
              handler: () => false,
            },
            {
              text: 'Aceptar',
              cssClass: 'alert-success-confirm',
              handler: () => {
                this.sendAgenda(data);
              },
            },
          ],
        }).then(alert => alert.present());
      });
  }

}

