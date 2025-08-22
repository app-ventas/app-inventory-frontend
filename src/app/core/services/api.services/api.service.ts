import { Injectable } from '@angular/core';
import { RedirectService, StorageService } from '@app/core/services';
import { Client, UserAuth, DialogService, Process, LegalCase, ProcessType, StepHistory, Step, UserRole, Employee, KeyValueList } from '@app/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Subject } from 'rxjs';

export interface Color {
  color: string;
  background: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {


  //variable para controlar validación inicial de sincronizacion
  firstSyncronize = false;

  //login method
  private readonly loginSubject = new Subject<void>();
  login$ = this.loginSubject.asObservable();

  //initialize button Sync method
  private readonly initializeSyncSubject = new Subject<boolean | undefined>();
  initializeSync$ = this.initializeSyncSubject.asObservable();

  //confirm logout method
  private readonly presentAlerLogoutSubject = new Subject<void>();
  presentAlerLogout$ = this.presentAlerLogoutSubject.asObservable();

  private readonly apiLoginUrl = '/login.php';
  private readonly apiGetClientsUrl = '/get-clients.php';
  private readonly apiGetClientByIdUrl = '/get-client-by-id.php';
  private readonly apiGetLegalCaseById = '/get-legal-cases-by-id.php';
  private readonly apiGetProcessUrl = '/get-process.php';
  private readonly apiGetProcessByIdUrl = '/get-process-by-id.php';
  private readonly apiGetProcessTypesUrl = '/get-process-types.php';
  private readonly apiGetLegalCasesUrl = '/get-legal-cases.php';
  private readonly apiGetUserRolesUrl = '/get-user-roles.php';
  private readonly apiGetAgendaTemplates = '/get-agenda-templates.php';
  private readonly apiGetEmployeesUrl = '/get-employees.php';
  private readonly apiSaveClienttUrl = '/save-client.php';
  private readonly apiSaveProcessUrl = '/save-process.php';
  private readonly apiSaveStepHistoryUrl = '/save-step-history.php';
  private readonly apiSaveLegalCaseUrl = '/save-legal-case.php';
  private readonly apiGetKeyValueListUrl = '/functions/get-key-value-list.php';
  private readonly apiSaveKeyValueListUrl = '/functions/save-key-value-list.php';

  private cntUnauthorized?: Promise<void>;

  constructor(
    private readonly storageService: StorageService,
    private readonly dialogService: DialogService,
    private readonly redirectService: RedirectService,
    private readonly http: HttpClient) { }

  /* Login function for service */
  async login(email: string, passwd: string): Promise<UserAuth | undefined> {
    const data = { email, passwd };
    const configProxy = await this.storageService.getConfig();
    const url = `${configProxy}${this.apiLoginUrl}`;

    try {
      const response: any = await firstValueFrom(this.http.post(url, data));
      if (response) {
        return await this.parseUserAuth(response);
      } else {
        throw new Error('Error usuario o clave incorrectos');
      }
    } catch (error: any) {
      this.handleErrors(error);
      return undefined;
    }
  }

  handleErrors(error: any) {
    if (error.status === 401) {
      this.sessionUnauthorized();
    } else if (error.status === 504) {
      this.sessionBlocked();
    } else if (error.status === 204) {
      // Handle no content response if necessary
      throw new Error('No content available');
    } else if (JSON.stringify(error).includes('"HttpErrorResponse"')) {
      throw new Error(`No se pudo conectar al servicio: Servicio no disponible ${JSON.stringify(error)}`);
    } else {
      throw new Error(`No se pudo conectar al servicio: ${JSON.stringify(error)}`);
    }
  }

  onPresentAlerLogout() {
    this.presentAlerLogoutSubject.next();
  }

  onLogIn() {
    this.loginSubject.next();
  }

  async parseUserAuth(response: any) {
    const userAuth: UserAuth = {
      ...response,
      id: Number(response.id)
    };
    await this.storageService.setUserAuth(userAuth);
    return userAuth;
  }

  async getClients(filterName: string | undefined = undefined, filterNumber: string | undefined = undefined): Promise<Client[]> {
    const url = this.apiGetClientsUrl;
    const data = { filterName: filterName, filterNumber: filterNumber };
    return this.sendPost(url, data);
  }

  getClientById(clientId: number): Promise<Client> {
    const data = { clientId: clientId };
    const url = this.apiGetClientByIdUrl;
    return this.sendPost(url, data);
  }

  getLegalCaseById(legalCaseId: number): Promise<{ legalCase: LegalCase, stepHistories: StepHistory[] }> {
    const data = { legalCaseId: legalCaseId };
    const url = this.apiGetLegalCaseById;
    return this.sendPost(url, data);
  }

  getProcessList(): Promise<{ processList: Process[], processTypeList: ProcessType[] }> {
    const data = {};
    const url = this.apiGetProcessUrl;
    return this.sendPost(url, data);
  }

  async getProcessById(processId: number): Promise<Process> {

    const data = { processId: processId };
    const url = this.apiGetProcessByIdUrl;
    const process = await this.sendPost(url, data);

    process.stepList = this.transformSteps(process?.stepList ?? []);

    return process;
  }

  transformSteps(steps: Step[]) {

    return steps.map((step) => {

      // Parseando campos de coordenadas
      step.coords = typeof step.coords === 'string' ? JSON.parse(step.coords) : step.coords;
      step.sourceIdConnect = typeof step.sourceIdConnect === 'string' ? JSON.parse(step.sourceIdConnect) : step.sourceIdConnect;

      return step;
    });
  }

  getProcessType(): Promise<ProcessType[]> {
    const data = {};
    const url = this.apiGetProcessTypesUrl;
    return this.sendPost(url, data);
  }

  getLegalCases(): Promise<LegalCase[]> {
    const data = {};
    const url = this.apiGetLegalCasesUrl;
    return this.sendPost(url, data);
  }

  getUserRoleList(): Promise<UserRole[]> {
    const data = {};
    const url = this.apiGetUserRolesUrl;
    return this.sendPost(url, data);
  }

  getAgendaTemplates(): Promise<ProcessType[]> {
    const url = this.apiGetAgendaTemplates;
    return this.sendPost(url, {});
  }

  getEmployees(): Promise<Employee[]> {
    const url = this.apiGetEmployeesUrl;
    return this.sendPost(url, {});
  }

  saveClient(client: Client): Promise<any> {
    const data = { client: client };
    const url = this.apiSaveClienttUrl;
    return this.sendPost(url, data);
  }

  saveProcess(process: Process): Promise<any> {
    const data = { process: process };
    const url = this.apiSaveProcessUrl;
    return this.sendPost(url, data);
  }

  saveStepHistory(legalCaseId: number, stepHistory: StepHistory): Promise<any> {
    const data = { legalCaseId: legalCaseId, stepHistories: [stepHistory] };
    const url = this.apiSaveStepHistoryUrl;
    return this.sendPost(url, data);
  }

  saveLegalCase(legalCase: LegalCase): Promise<any> {
    const data = { legalCase: legalCase };
    const url = this.apiSaveLegalCaseUrl;
    return this.sendPost(url, data);
  }

  getKeyValueList(): Promise<KeyValueList[]> {
    const url = this.apiGetKeyValueListUrl;
    return this.sendPost(url, {});
  }

  saveKeyValueList(keyValueList: KeyValueList[]): Promise<any> {
    const url = this.apiSaveKeyValueListUrl;
    return this.sendPost(url, { keyValueList });
  }

  sendPost(url: string, data: any): Promise<any> {
    return this.storageService.getConfig()
      .then(configProxy => configProxy && this.buildUrl(configProxy, url))
      .then(urlServices => this.getUserAuthData(data, urlServices as string))
      .then(({ urlServices, dataConcat }) => this.postData(urlServices, dataConcat));
  }

  private buildUrl(configProxy: string, url: string): string {
    if (url.startsWith('/')) {
      return `${configProxy}${url}`;
    }
    return `${configProxy}/${url}`;
  }

  private getUserAuthData(data: any, urlServices: string): Promise<{ urlServices: string, dataConcat: any }> {
    return this.storageService.getUserAuth()
      .then(userAuth => {
        const dataConcat = { email: userAuth?.email, token: userAuth?.token, orgId: userAuth?.orgId, ...data };
        return { urlServices, dataConcat };
      });
  }

  private async postData(urlServices: string, dataConcat: any): Promise<any> {
    try {
      const response = await firstValueFrom(this.http.post(urlServices, dataConcat));
      return response;
    } catch (error) {
      this.handleError(error);
      throw error;
    }
  }

  handleError(error: any): void {
    if (error.status === 401) {
      this.sessionUnauthorized();
    }
    else if (error.status === 404) {
      throw new Error('No se encontró el servicio');
    }
    else if (error.status === 504) {
      this.sessionBlocked();
    } else if (JSON.stringify(error).includes('"HttpErrorResponse"')) {
      throw new Error('No se pudo conectar al servicio. Servicio no disponible');
    } else {
      throw new Error(`No se pudo conectar al servicio: ${JSON.stringify(error)}`);
    }
  }

  async sessionUnauthorized(): Promise<void> {

    // Si ya hay un diálogo en curso, esperar su resultado
    if (this.cntUnauthorized) {
      await this.cntUnauthorized;
      throw new Error('La sesión ha caducado');
    }

    // Crear y guardar la promesa del diálogo
    this.cntUnauthorized = new Promise<void>((resolve) => {
      this.dialogService.showErrorAlert({
        header: '⚠️ La sesión ha caducado',
        message: 'Por favor reinicia la sesión del usuario',
        backdropDismiss: false,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
            handler: () => {
              this.cntUnauthorized = undefined;
              resolve(); // liberar espera
            },
          },
          {
            text: 'Cerrar sesión',
            role: 'confirm',
            handler: () => {
              this.cntUnauthorized = undefined;
              this.redirectService.onLogIn();
              resolve(); // liberar espera
            },
          },
        ],
      }, 5000);

      this.presentAlerLogoutSubject.next();
    });

    // Esperar a que finalice la promesa del diálogo
    await this.cntUnauthorized;

    throw new Error('La sesión ha caducado');
  }


  async sessionBlocked() {
    await this.dialogService.showErrorAlert({
      header: 'Error la sesión del usuario se encuentra bloqueada',
      message: 'Por favor contacta con el administrador para restablecer el servicio',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Cerrar sesión',
          role: 'confirm',
          handler: () => {

          },
        },
      ]
    }, 5000);

    this.presentAlerLogoutSubject.next();

    throw new Error('Usuario bloqueado');
  }
 
}
