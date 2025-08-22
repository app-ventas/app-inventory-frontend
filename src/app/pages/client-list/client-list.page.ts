import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonPopover, ModalController, IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { NewClientCardComponent } from '@app/pages/client-list/components/new-client-card/new-client-card.component';
import { ApiService, Client, DialogService, Process, RedirectService, ScreenSize, ScreenSizeService, UserAuth, filterAnimation } from '@app/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

export interface SortState {
  direction: string;
  field: string;
}

@Component({
  selector: 'app-client-list',
  templateUrl: './client-list.page.html',
  styleUrls: ['./client-list.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule],
  animations: [filterAnimation],
})
export class ClientListPage implements OnInit {
  @ViewChild('content', { static: true }) content: IonContent | undefined;
  @ViewChild('popoverNewProcess') popoverNewProcess: IonPopover | undefined;

  _clientsFilter: Client[] = [];
  clients: Client[] = [];
  clientSelected!: Client;
  clientsTotal = -1;
  loading = true;
  isSmallScreen = false;
  queryFilter = '';
  showButton = false;
  isNewProcessOpen = false;
  processList: Process[] = [];
  userAuth!: UserAuth;
  sortState: SortState = { field: 'clientName', direction: 'desc' };

  constructor(
    private readonly dialogService: DialogService,
    private readonly redirectService: RedirectService,
    private readonly apiService: ApiService,
    private readonly route: ActivatedRoute,
    private readonly modalController: ModalController,
    private readonly screenSizeService: ScreenSizeService
  ) { }

  ngOnInit() {
    this.initialize();
    this.setupScreenSizeListeners();
    this.getQyertParams();
  }

    
  async initialize() {

    const loadingElement = await this.dialogService.showLoading();

    const clients = await this.apiService.getClients().catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    let legalCases = await this.apiService.getLegalCases().catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    const response = await this.apiService.getProcessList().catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response?.processList) {
      this.processList = response.processList;
    }

    this.clients = clients as Client[];

    if (legalCases) {
      legalCases = legalCases.map(lc => ({
        ...lc,
        process: this.processList.find(pr => pr.id === lc.processId),
      }));

      this.clients = this.clients.map(cl => ({
        ...cl,
        legalCases: legalCases?.filter(lc => lc.clientId === cl.id),
      }));
    }

    this.loading = false;
    this.renderSort();

    loadingElement.dismiss();
  }

  setupScreenSizeListeners() {
    this.isSmallScreen = this.screenSizeService.isSmallScreen;

    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.isSmallScreen;
    });
  }

  async getQyertParams() {

    this.route.queryParams.subscribe(({ msg }) => {
      if (msg) {
        this.dialogService.showAlert({ header: msg });
      }
    });
  }

  findClient(event: any) {
    const query = (event.target.value ?? '').trim().toLowerCase();
    let clientsList = query ? this.clients?.filter(client => client?.name?.toLowerCase().includes(query)) : this.clients;
    clientsList = clientsList || [];

    this._clientsFilter = clientsList;
    this.clientsTotal = query && this._clientsFilter ? this._clientsFilter.length : -1;
  }

  changeSort(field: string) {
    if (this.sortState.field === field) {
      this.sortState.direction = this.sortState.direction === 'desc' ? 'asc' : 'desc';
    } else {
      this.sortState.field = field;
      this.sortState.direction = 'desc';
    }
    this.renderSort();
  }

  renderSort() {
    const { direction, field } = this.sortState;

    const sortFunction = (a: any, b: any) => {
      if (field === 'warehouse') {
        const wareA = a.client?.warehouse?.name ?? '';
        const wareB = b.client?.warehouse?.name ?? '';
        return direction === 'asc' ? wareA.localeCompare(wareB) : wareB.localeCompare(wareA);
      } else if (field === 'balance') {
        return direction === 'asc'
          ? (a.client.balance ?? 0) - (b.client.balance ?? 0)
          : (b.client.balance ?? 0) - (a.client.balance ?? 0);
      } else if (field === 'name') {
        return direction === 'asc'
          ? a.client.name.localeCompare(b.client.name ?? '')
          : b.client.name.localeCompare(a.client.name ?? '');
      } else if (field === 'state') {
        return a.client.state === 'B' ? 1 : 0;
      }
      return 0;
    };

    this._clientsFilter = this.clients?.filter(cl => {
      const query = this.queryFilter.toLowerCase().trim();
      return query.length === 0 || cl.name.toLowerCase().trim() === query;
    }).sort(sortFunction);
  }

  async goToNewClient() {
    const modal = await this.modalController.create({
      component: NewClientCardComponent,
      componentProps: {},
      cssClass: 'dialog-size-medium',
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();

    if (data?.action === 'confirm') {
      const client = data.client;
      
      if (data.processId) {
        const processId = Number(data.processId);
        await this.addProcessToClient(client, processId);
      }
      this.initialize();
    }
  }

  openNewProcess(event: Event, client: Client) {
    this.clientSelected = client;
    if (this.popoverNewProcess) this.popoverNewProcess.event = event;
    this.isNewProcessOpen = true;
  }

  closePopover() {
    this.popoverNewProcess?.dismiss();
  }

  goToLegalCase(client: Client, legalCaseId: number, processId: number) {
    const params = { legalCaseId, clientId: client.id };
    this.redirectService.redirectTo('legal-case', params);
  }

  onScroll(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.showButton = scrollTop > 15;
  }

  scrollToTop() {
    this.content?.scrollToTop(500);
  }

  async addProcessToClient(client: Client, processId: number) {
    this.closePopover();
    this.redirectService.redirectTo('legal-case-client', { client, processId });
  }
}
