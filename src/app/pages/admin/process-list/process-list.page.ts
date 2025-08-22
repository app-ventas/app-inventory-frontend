import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonicModule, IonContent } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { ApiService, filterAnimation, DialogService, RedirectService, ScreenSizeService, ScreenSize, Process, ProcessType } from '@app/core';
import { NewProcessNameComponent } from '@app/core/components/new-process-name/new-process-name.component';

export interface SortState {
  direction: string;
  field: string;
}

@Component({
  selector: 'app-process-list',
  templateUrl: './process-list.page.html',
  styleUrls: ['./process-list.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
  animations: [filterAnimation]
})
export class ProcessListPage implements OnInit {

  processList: Process[] = [];
  @ViewChild('content', { static: true }) content: IonContent | undefined;

  _processFilters: Process[] = [];
  processTotal = -1;
  loading = true;
  isLandscape!: boolean;
  isSmallScreen = false;
  queryFilter = '';
  showButton = false;

  sortState: SortState = { field: 'warehouse', direction: 'desc' };

  constructor(
    private readonly dialogService: DialogService,
    private readonly redirectService: RedirectService,
    private readonly apiService: ApiService,
    private readonly route: ActivatedRoute,
    private readonly screenSizeService: ScreenSizeService
  ) { }


  ngOnInit() {
    this.getQyertParams();
  }

  async getQyertParams() {

    this.route.queryParams.subscribe(({ msg }) => {
      if (msg) {
        this.dialogService.showAlert({ header: msg });
      }
    });


    this.isLandscape = this.screenSizeService.isLandscape;
    this.isSmallScreen = this.screenSizeService.isSmallScreen;
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isLandscape = screenSize.isLandscape;
      this.isSmallScreen = screenSize.isSmallScreen;
    });
  }

  async ionViewDidEnter() {
    const loadingElement = await this.dialogService.showLoading();
    await this.initialize();
    loadingElement.dismiss();
  }

  async initialize() {
    let response = await this.apiService.getProcessList().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response && response.processList) {
      const processList = response.processList;
      const processTypeList = response.processTypeList;
      this.processTotal = processList.length;

      this.processList = processList.map((pr: Process) => {
        pr.processType = processTypeList.find((prType: ProcessType) => prType.id === pr.processTypeId);
        return pr;
      });
      this._processFilters = this.processList;
    }

    this.loading = false;
  }

  findProcess(event: any) {
    const query = (event.target.value ?? '').trim().toLowerCase();
    let processList = query ? this.processList?.filter(pr => pr.name?.toLowerCase().includes(query)) : this.processList;
    processList = processList || [];

    this._processFilters = processList;
    this.processTotal = query && this._processFilters ? this._processFilters.length : -1;
  }

  goToProcessDetail(processId: any) {
    this.redirectService.redirectTo('admin/process-edit', { processId });
  }

  goToNewProcess(processName: string, processTypeId: number) {
    this.redirectService.redirectTo('admin/process-create', { processName, action: 'new', processTypeId });
  }

  async presentNewProcess() {
    const modal = await this.dialogService.showModal({
      component: NewProcessNameComponent,
      componentProps: {},
      cssClass: 'dialog-size-xs'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      const { name, type } = data;
      this.goToNewProcess(name, type);
    }
  }

  changeSort(field: string) {
    if (this.sortState.field === field) {
      this.sortState.direction = this.sortState.direction === 'asc' ? 'desc' : 'asc';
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
        const wareA = a.process?.warehouse?.name ?? '';
        const wareB = b.process?.warehouse?.name ?? '';
        return direction === 'asc' ? wareA.localeCompare(wareB) : wareB.localeCompare(wareA);
      } else if (field === 'balance') {
        return direction === 'asc'
          ? (a.process.balance ?? 0) - (b.process.balance ?? 0)
          : (b.process.balance ?? 0) - (a.process.balance ?? 0);
      } else if (field === 'name') {
        return direction === 'asc'
          ? a.process.name.localeCompare(b.process.name ?? '')
          : b.process.name.localeCompare(a.process.name ?? '');
      } else if (field === 'state') {
        return a.process.state === 'B' ? 1 : 0;
      }
      return 0;
    };

    this._processFilters = this.processList?.filter((pr) => {
      const query = this.queryFilter.toLowerCase().trim();
      return !query || pr.name.toLowerCase().trim() === query;
    }).sort(sortFunction);
  }

  onScroll(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.showButton = scrollTop > 15;
  }

  scrollToTop() {
    this.content?.scrollToTop(500);
  }
}