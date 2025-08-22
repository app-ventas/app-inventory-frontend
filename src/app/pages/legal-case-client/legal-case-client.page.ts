import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, StorageService, RedirectService, DialogService, Client, LegalCase, Process, Step, UserAuth, StepHistory } from '@app/core';
import { IonicModule } from '@ionic/angular';
import moment = require('moment');
import { PreviewDataParamsComponent } from '../preview-data-params/preview-data-params.component';

interface PageStepCss {
  position: number;
  stepCss: StepCss;
  hasChanged?: boolean;
  stepCssList: StepCss[];
}

interface StepCss {
  step?: Step;
  stepHistoryId?: number;
  state?: string;
  iteration: number;
  dataForm?: FormGroup;
  errorMessage?: string;
}

@Component({
  selector: 'app-legal-case-client',
  templateUrl: './legal-case-client.page.html',
  styleUrls: ['./legal-case-client.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, PreviewDataParamsComponent]
})
export class LegalCaseClientPage {

  userAuth!: UserAuth;
  client!: Client;
  processId!: number;
  process!: Process;
  backUrl = '/client-list';
  errorMessage!: string;
  isNew = true;
  pageStepListCss: PageStepCss[] = [];
  pageLoading = true;

  stepHistories!: StepHistory[];

  legalCaseId = Number(new Date().getTime());
  legalCodeForm = new FormGroup({
    legalCaseCode: new FormControl('', [Validators.required])
  });

  clickForm = false;

  constructor(
    private readonly apiService: ApiService,
    private readonly storageServices: StorageService,
    private readonly redirectService: RedirectService,
    private readonly dialogService: DialogService,
    private readonly storageService: StorageService,
    private readonly fb: FormBuilder
  ) { }

  async ionViewDidEnter() {
    const loadingElement = await this.dialogService.showLoading();
    await this.initialize();
    loadingElement.dismiss();
  }

  async initialize() {

    this.isNew = true;
    this.pageStepListCss = [];

    const dataPage = await this.storageServices.getParamsPage();
    if (!dataPage?.data || dataPage?.page !== "legal-case-client") {
      await this.redirectService.goToHome();
      return;
    }


    const { data } = dataPage;
    this.userAuth = await this.storageService.getUserAuth() as UserAuth;
    this.client = data['client'];
    this.processId = data['processId'];
    this.backUrl = data['backUrl'] ?? this.backUrl;

    const process = await this.apiService.getProcessById(this.processId).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (!process) return;

    process.stepList = process.stepList?.map((pr) => {
      return pr;
    });

    this.process = process;

    if (data['legalCaseId']) {
      this.isNew = false;
      this.legalCaseId = Number(data['legalCaseId']);

      const response = await this.apiService.getLegalCaseById(this.legalCaseId).catch((e) => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });

      if (response && response.legalCase && response.stepHistories) {

        this.stepHistories = response.stepHistories;

        this.legalCodeForm.setValue({ legalCaseCode: response.legalCase.legalCaseCode });

        if (response.stepHistories.length > 0) {

          const stepStart = this.getStepStart();
          this.initializeStep(stepStart, response.stepHistories, this.pageStepListCss, undefined);

          setTimeout(() => { this.pageLoading = false; }, 400);

        }
        else {
          this.initializeStart()
        }
      }

    }
    else {
      this.initializeStart();
    }

  }

  initializeStart() {
    const stepStart = this.process.stepList?.find(pr => pr.keyCode === 'start') as Step;
    const stepCssList = this.onNextStep(stepStart);

    if (stepCssList) {
      for (const stepCss of stepCssList) {
        if (stepCss) {
          this.pageStepListCss.push({
            stepCss,
            position: 0,
            stepCssList: [stepCss]
          });
        }
      }
    }

    setTimeout(() => { this.pageLoading = false; }, 400);
  }

  initializeStep(step: Step, stepHistories: StepHistory[], pageStepListCss: PageStepCss[], pageStepCss: PageStepCss | undefined) {

    const stepCssList = this.onNextStep(step) || [];

    for (let i = 0; i < stepCssList.length; i++) {
      const stepCss = stepCssList[i];
      if (!stepCss) continue;
      const stepHistory = stepHistories.find(h => h.stepId === step.id);
      if (stepHistory) {
        this.rebuildHistory(stepHistory, stepCss);
      }

      if (i === 0 && pageStepCss) {
        pageStepCss.stepCssList.push(stepCss);
      } else {
        pageStepCss = {
          stepCss,
          position: 0,
          stepCssList: [stepCss]
        };
        pageStepListCss.push(pageStepCss);
      }

      if (stepCss.state === 'A') {
        this.searchNextStep(stepCss, stepHistories, pageStepCss, pageStepListCss, 0);
      }

      pageStepListCss.forEach(pageCss => {
        pageCss.stepCssList.forEach((css, index) => {
          pageCss.position = index;
          pageCss.stepCss = css;
          if (css.state !== 'A') return;
        });
      });
    }

  }

  async searchNextStep(stepCss: StepCss, stepHistories: StepHistory[], pageStepCss: PageStepCss, pageStepListCss: PageStepCss[], level: number) {

    if (level > 10) return; // Control de bucle infinito

    const { process } = this;
    const stepStartId = stepCss.step?.id;

    if (!process.endpointTargets) return;

    const nextEndpoints = process.endpointTargets.filter(endpoint =>
      endpoint.sourceIds.some(sour => sour.sourceId == stepStartId)
    );

    let hasFormChild = false;

    const nextStepListCss: StepCss[] = nextEndpoints.map(endpoint => {
      const nextStep = process.stepList?.find(st => st.id == endpoint.targetId);
      const nextStepCss: StepCss = { step: nextStep, errorMessage: '', iteration: 1 };
      if (nextStep?.keyCode == 'form') hasFormChild = true;
      const stepHistory = stepHistories.find(h => h.stepId === nextStepCss.step?.id);
      if (stepHistory) {
        this.rebuildHistory(stepHistory, nextStepCss);
      }
      return nextStepCss;
    });

    nextStepListCss.forEach((nextStep, index) => {
      let objPageStepCss = pageStepCss;
      if (!hasFormChild || index === 0) {
        if (!pageStepCss.stepCssList.some((stcss) => { return stcss.step?.id == nextStep.step?.id })) {
          pageStepCss.stepCssList.push(nextStep);
        }

      } else if (!pageStepListCss.some((page) => { return page.stepCssList.some((stcss) => { return stcss.step?.id == nextStep.step?.id }) })) {
        objPageStepCss = {
          position: 0,
          stepCss: nextStep,
          stepCssList: [nextStep]
        };
        pageStepListCss.push(objPageStepCss);
      }

      if (nextStep.state === 'A') {
        this.searchNextStep(nextStep, stepHistories, objPageStepCss, pageStepListCss, level + 1);
      }
    });
  }

  rebuildHistory(stepHistory: StepHistory, nextStepCss: StepCss) {
    const step = nextStepCss.step as Step;
    nextStepCss.stepHistoryId = stepHistory.stepId;
    nextStepCss.state = stepHistory.state;

    if (step.keyCode !== 'form' || !step.form?.dataParams) return;

    const dataForm = this.fb.group({});
    const dataFormValues = typeof stepHistory.result === 'string'
      ? JSON.parse(stepHistory.result).dataFormValues ?? {}
      : {};

    for (const param of step.form.dataParams) {

      const { valueName, keyCode, required, checkbox } = param;

      if (!valueName || keyCode !== 'input') continue;

      if (checkbox?.items) {
        checkbox.selectedValues = [valueName];
      } else {
        dataForm.addControl(
          valueName,
          this.fb.control(dataFormValues[valueName] ?? '', required ? Validators.required : [])
        );
      }
    }

    nextStepCss.dataForm = dataForm;
  }


  onCancel() {
    //this.modalController.dismiss();
  }

  onNextStep(step: Step) {

    const process = this.process;
    const stepStartid = step.id;

    if (process.endpointTargets) {

      const nextEndpoints = process.endpointTargets.filter(endpoint => {
        return endpoint.sourceIds.some(sour => {
          return sour.sourceId == stepStartid
        })
      });

      if (nextEndpoints && nextEndpoints.length > 0) {

        const stepsCss = nextEndpoints.map((endpoint) => {

          const stepCss: StepCss = { iteration: 1 };
          const targetId = endpoint.targetId;
          const step = process.stepList?.find((st) => { return st.id == targetId })
          if (!step) return;

          stepCss.step = step;

          if (step.keyCode === 'form' && step.form?.dataParams) {
            const dataForm = this.fb.group({});

            for (const param of step.form.dataParams) {
              if (param.keyCode !== 'input' || !param.valueName) continue;

              const validatorRequired = param.required ? Validators.required : [];

              const control = param.checkbox?.items
                ? this.fb.array(
                  param.checkbox.items.map(() => this.fb.control(false)),
                  validatorRequired
                )
                : this.fb.control('', validatorRequired);

              dataForm.addControl(param.valueName, control);
            }

            stepCss.dataForm = dataForm;
          }

          return stepCss;
        });

        return stepsCss;

      }
      else {
        this.errorMessage = 'No hay siguiente paso';
      }
    }

    return null;
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      control.markAsDirty();
      if ((control as FormGroup).controls) {
        this.markFormGroupTouched(control as FormGroup); // recursivo si hay subgrupos
      }
    });
  }

  async onFormSubmit(pageStepCss: PageStepCss) {

    this.clickForm = true;
    if (!pageStepCss.stepCss.dataForm || !this.legalCodeForm) {
      return
    }

    setTimeout(() => {
      if (pageStepCss.stepCss.dataForm) {
        this.markFormGroupTouched(pageStepCss.stepCss.dataForm);
      }
    }, 100);

    if (!pageStepCss.stepCss.dataForm.valid || !this.legalCodeForm.valid) {
      return
    }


    const stepCss = pageStepCss.stepCss;

    let result = '';
    if (stepCss.dataForm) {
      result = JSON.stringify({ dataFormValues: stepCss.dataForm?.value })
    }

    this.saveStepHistory(stepCss, result);
  }

  async sendNotification(pageStepCss: PageStepCss) {

    const stepCss: StepCss = pageStepCss.stepCss;

    if (stepCss.step && pageStepCss.stepCss.state == 'A') {
      await this.searchNextStep(stepCss, this.stepHistories, pageStepCss, this.pageStepListCss, 0);
      await this.forwardStep(pageStepCss);
      return
    }

    const dateTime = moment().format('YYYY-MM-DD');
    let result = `{"state":"Enviado","sendTime":"${dateTime}"}`;
    this.saveStepHistory(stepCss, result);
  }

  async saveStepHistory(stepCss: StepCss, result: string) {

    this.pageLoading = true;

    const loadingElement = await this.dialogService.showLoading();

    const step = stepCss.step as Step;

    const legalCase = await this.saveLegalCase();

    if (legalCase) {

      const userAuth = this.userAuth;

      const legalCaseId = legalCase.id;

      const stepHistoryId = stepCss.stepHistoryId ?? Number(new Date().getTime());

      const stepHistory: StepHistory = {
        id: stepHistoryId,
        legalCaseId: legalCaseId,
        result: result,
        state: 'A',
        stepId: step.id,
        iteration: stepCss.iteration,
        executedBy: `${userAuth.id} - ${userAuth.name}`
      }

      const stepResponse = await this.apiService.saveStepHistory(this.legalCaseId, stepHistory).catch(e => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });

      if (stepResponse) {
        const dataStepHistoryResponse = stepResponse['saveStepHistory-' + stepHistoryId];
        if (dataStepHistoryResponse) {
          const dataStepHistory = dataStepHistoryResponse['insert'] ?? dataStepHistoryResponse['update'];
          stepHistory.id = Number(dataStepHistory['id']);
          stepCss.stepHistoryId = stepHistory.id;
          stepCss.state = 'A';

          this.dialogService.showMessageSuccess(`Registro guardado extósamente`);

          this.goToLegalCase(legalCase);
        }
      }
    }

    loadingElement.dismiss();
    setTimeout(() => { this.pageLoading = false; }, 400);
  }

  async saveLegalCase() {
    const legalCaseCode = this.legalCodeForm.value.legalCaseCode;
    let legalCaseId = this.legalCaseId;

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
        legalCaseId = legalCase.id;
        this.legalCaseId = legalCaseId;
      }
      return legalCase;
    }

    return null;

  }

  onFormHasChanged(event: { hasChanged: boolean }, pageStepCss: PageStepCss) {
    pageStepCss.hasChanged = event.hasChanged;
  }

  backStep(pageStepCss: PageStepCss) {
    if (pageStepCss.position >= 1) {
      pageStepCss.position--;
      pageStepCss.stepCss = pageStepCss.stepCssList[pageStepCss.position];
    }
  }

  async forwardStep(pageStepCss: PageStepCss) {
    if (pageStepCss.position < pageStepCss.stepCssList.length - 1) {
      pageStepCss.position++;
      pageStepCss.stepCss = pageStepCss.stepCssList[pageStepCss.position];
    }
  }

  getStepStart() {
    return this.process.stepList?.find(pr => pr.keyCode === 'start') as Step;
  }

  goToBackUrl() {
    this.redirectService.redirectTo(this.backUrl);
  }

  async goToLegalCaseEdit(legalCaseId: number) {
    const backUrl = this.backUrl;
    await this.redirectService.redirectTo('legal-case-client', { client: this.client, processId: this.processId, backUrl, legalCaseId });

    const loadingElement = await this.dialogService.showLoading();
    setTimeout(async () => {
      await this.initialize();
      loadingElement.dismiss();
    }, 100);

  }


  async goToLegalCase(legalCase: LegalCase) {
    const loadingElement = await this.dialogService.showLoading();
    setTimeout(async () => {
      loadingElement.dismiss();
    }, 100);
    const params = { legalCaseId: legalCase.id, clientId: legalCase.clientId, processTypeId: legalCase.processTypeId };
    this.redirectService.redirectTo('legal-case', params);
  }

}