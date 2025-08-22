import { Component, OnInit, ViewChild } from '@angular/core';
import { IonContent, IonicModule, IonPopover } from '@ionic/angular';
import { ActivatedRoute } from '@angular/router';
import { ApiService, DialogService, filterAnimation, LegalCase, RedirectService, ScreenSize, ScreenSizeService } from '@app/core';
import { SortState } from '../client-list/client-list.page';  // Importar de donde corresponda
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SortHeader, SortTableComponent } from '@app/core/components';

@Component({
  selector: 'app-legal-case-list',
  templateUrl: './legal-case-list.page.html',
  styleUrls: ['./legal-case-list.page.scss'],
  standalone: true,  // Establecer como standalone
  animations: [filterAnimation],
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, SortTableComponent]

})
export class LegalCaseListPage implements OnInit {

  @ViewChild('content', { static: true }) content: IonContent | undefined;
  @ViewChild('popoverLegalCase') popoverLegalCase: IonPopover | undefined;

  _legalCasesFilter: LegalCase[] = [];
  legalCases: LegalCase[] = [];
  legalsCaseTotal = -1;
  newLegalCaseId!: number;
  legalCaseSelected!: LegalCase;
  isActionSheetOpen = false;
  indexSlideLarge = -1;
  isOpenPopoverSelected = false;
  loading = true;
  isSmallScreen = false;
  queryFilter = '';
  showButton = false;
  isLandscape!: boolean;

  sortState: SortState = { field: 'legalCaseName', direction: 'desc' };
  sortHeaders: SortHeader[] = [
    { key: "legalCaseCode", label: "Expediente", size: "16" },
    { key: "client.name", label: "Cliente", size: "14" },
    { key: "startDate", label: "F.Inicio", size: "18" },
    { key: "lastComment", label: "Último Acto", size: "22" },
    { key: "daysLate", label: "Días", size: "10" },
    {
      key: "state",
      label: "Estado",
      size: "10",
      formatFn: (row) => row.state === 'A' ? 'Activo' : row.state
    },
    {
      label: "",
      size: "10",
      formatFn: (row) => '' // celda vacía
    }
  ];


  constructor(
    private readonly dialogService: DialogService,
    private readonly redirectService: RedirectService,
    private readonly apiService: ApiService,
    private readonly route: ActivatedRoute,
    private readonly screenSizeService: ScreenSizeService,
  ) {
  }

  ngOnInit() {
    this.getQyertParams();
  }

  async intialize() {

    this.isLandscape = this.screenSizeService.isLandscape;
    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isLandscape = screenSize.isLandscape;
    });
  }

  async getQyertParams() {

    this.route.queryParams.subscribe(({ msg }) => {
      if (msg) {
        this.dialogService.showAlert({ header: msg });
      }
    });
  }

  async ionViewDidEnter() {

    const loadingElement = await this.dialogService.showLoading();

    await this.initialize();

    loadingElement.dismiss();
  }

  async initialize() {

    let legalCases = await this.apiService.getLegalCases().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    let clients = await this.apiService.getClients().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (legalCases) {
      this.legalCases = legalCases//.filter((legalCase) => { return legalCase.state == 'A' || legalCase.state == 'B' })
        .map((legalCase) => {
          legalCase.client = clients?.find((cl) => { return cl.id == legalCase.clientId });
          return legalCase;
        });
    }

    this.loading = false;
    this._legalCasesFilter = this.legalCases;
    this.legalsCaseTotal = this._legalCasesFilter.length
  }

  findClient(event: any) {
    const query = (event.target.value ?? '').trim().toLowerCase();
    let legalCasesList = query ? this.legalCases?.filter(legalcase => {
      return legalcase.client?.name.toLowerCase().includes(query) ||
        legalcase.legalCaseCode.toLowerCase().indexOf(query) >= 0;
    }) : this.legalCases;

    this._legalCasesFilter = legalCasesList;
    this.legalsCaseTotal = this._legalCasesFilter.length;
  }

  presentPopoverLegalCaseAction(e: Event, index: number, legalCaseSelected: LegalCase) {
    this.legalCaseSelected = legalCaseSelected;
    if (this.popoverLegalCase) this.popoverLegalCase.event = e;
    this.isOpenPopoverSelected = true;
  }

  goToLegalCaseDetail(legalCase: LegalCase) {
    this.closeClientPopover();
    const params = { legalCaseId: legalCase.id, clientId: legalCase.clientId, processTypeId: legalCase.processTypeId };
    this.redirectService.redirectTo('legal-case', params);
  }

  goToClientDetail(clientId: number) {
    this.closeClientPopover();
    this.redirectService.redirectTo('clientId', { clientId: clientId });
  }

  goToLegalCaseEncrypt(clientId: number, legalId: number, processId: number | undefined) {
    this.closeClientPopover();
    const data = { clientId, legalId, processId }
    const encriptedParams: string = this.redirectService.encryptParams(data);
    this.redirectService.redirectTo('legal-case', { 'params': encriptedParams });
  }

  // Función para detectar el desplazamiento del scroll
  onScroll(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.showButton = scrollTop > 15; // Mostrar el botón si el scroll es mayor a 15px
  }

  // Función para volver al inicio de la pantalla
  scrollToTop() {
    this.content?.scrollToTop(500);
  }

  closeClientPopover() {
    if (this.popoverLegalCase) {
      this.popoverLegalCase.dismiss();
    }
  }

}