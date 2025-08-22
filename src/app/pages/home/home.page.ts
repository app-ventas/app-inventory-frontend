import { Component, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonicModule, IonPopover } from '@ionic/angular';
import { Chart, registerables } from 'chart.js';
import { FormsModule } from '@angular/forms';
import { Sale, SalesApiService, DialogService, StorageService, FilterReportParam, UserAuth, _DEFAULT_FILTER_CONFIG, Employee } from '@app/core';
import { ChartSalesComponent } from './components/chart-sales/chart-sales.component';

Chart.register(...registerables);

@Component({
  selector: 'app-home-page',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, ChartSalesComponent]
})
export class HomePage implements OnInit {

  @ViewChildren('chartSales') chartSalesList!: QueryList<ChartSalesComponent>;

  @ViewChild('menuPopover') popover!: IonPopover;
  @ViewChild(IonContent) content!: IonContent;

  reportParams: FilterReportParam[] = [];
  salesData: Sale[] = [];
  reportParamSelected!: FilterReportParam;
  currentEmployee!: Employee;

  constructor(
    private readonly salesService: SalesApiService,
    private readonly dialogService: DialogService,
    private readonly storageService: StorageService,
    private readonly saleApiService: SalesApiService,
  ) { }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {
    const userAuth = await this.storageService.getUserAuth() as UserAuth;

    if (userAuth.employee) {
      this.currentEmployee = userAuth.employee;
    }

    this.salesService.getSales({}).then(response => this.salesData = response.sales || []);

    const employeeId = userAuth.employee ? userAuth.employee.id : 0;
    this.salesService.getFilterReportParams(employeeId).then(filterReportParams => {
      if (filterReportParams.length == 0) {
        this.reportParams = [{
          id: new Date().getTime(),
          title: 'Mis ventas del día',
          groupBy: 'location',
          chartType: { type: 'bar' },
          showLegend: false,
          showDataLabels: false,
          filterConfig: _DEFAULT_FILTER_CONFIG
        }];
      }
      else {
        this.reportParams = filterReportParams;
      }
    });

  }

  showMenuContext(data: { event: any, reportParam: FilterReportParam }) {
    const { event, reportParam } = data;
    this.reportParamSelected = reportParam;
    this.openPopover(event);
  }

  async saveReport(reportParam: FilterReportParam, title: any) {

    const reportParamClone = {
      ...reportParam,
      title: title
    }
    const employeeId = this.currentEmployee.id;
    const response = await this.saleApiService.saveFilterReportParams(employeeId, [reportParamClone]);
    if (response) {
      const option = response['saveFilterReportParam-' + reportParamClone.id]
      const resultSave = option['insert'] || option['update'];
      reportParam.id = resultSave.id;
      reportParam.title = title;
      const findIndex = this.reportParams.findIndex(r => r.id == reportParam.id);
      if (findIndex === -1) {
        this.reportParams.push(reportParam);
      }

      this.dialogService.showMessageSuccess('Reporte actualizado exitósamente');

      this.scrollToReport(reportParam.id);
    }
    return response;
  }

  async editTemplateName(reportParamIn: FilterReportParam | any) {

    const reportParam = reportParamIn?.reportParam ?? reportParamIn;

    this.closePopover();

    const alert = await this.dialogService.showInputAlert({
      header: 'Editar nombre',
      message: 'Modifica el nombre del reporte',
      inputs: [
        {
          name: 'templateName',
          type: 'text',
          value: reportParam.title,
          placeholder: 'Ingresa el nombre del reporte'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel'
        },
        {
          text: 'Guardar',
          cssClass: "alert-success-confirm",
          handler: (data) => {
            if (data.templateName && data.templateName.trim() !== '') {
              reportParam.title = data.templateName;
            } else {
              console.warn('El nombre no puede estar vacío');
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async presenterConfigModal(reportParam: FilterReportParam) {

    this.closePopover();

    const reportParamId = reportParam.id;
    const child = this.chartSalesList.find(c => c.reportParam.id === reportParamId);
    if (child) {
      child.presenterConfigModal();
    } else {
      console.warn('No se encontró el componente con ese ID');
    }
  }

  async presenterCloneTemplate(reportParam: FilterReportParam) {

    this.closePopover();

    const alert = await this.dialogService.showAlert({
      header: `Clonar en nuevo reporte`,
      message: 'Ingresa el nombre del reporte',
      inputs: [{
        placeholder: 'Nombre',
        value: reportParam.title,
        name: 'title',
        attributes: {
          maxlength: 120,
        },
      }
      ],
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Clonar reporte',
          cssClass: "alert-success-confirm",
          role: 'confirm',
          handler: async (data: any) => {

            const reportParamClone: FilterReportParam = {
              ...reportParam,
              title: data.title,
              id: new Date().getTime(),
            }
            this.saveReport(reportParamClone, data.title);
          },
        },
      ],
    });

    await alert.present();
  }

  async presenterDeleteTemplate(reportParam: FilterReportParam) {

    this.closePopover();

    const alert = await this.dialogService.showAlert({
      header: `Borrar el reporte`,
      message: 'Confirma escribiendo borrar, para eliminar el reporte',
      inputs: [{
        placeholder: 'borrar',
        type: 'text',
        name: 'action',
        attributes: {
          maxlength: 120,
          autocomplete: 'off', // evita recordar texto previo
          autocorrect: 'off',  // desactiva autocorrección
          autocapitalize: 'off', // evita mayúsculas automáticas
        },
      }
      ],
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Borrar reporte',
          cssClass: "alert-delete-confirm",
          role: 'confirm',
          handler: async (data: any) => {
            if (data.action.toLowerCase() == 'borrar') {

              reportParam.title = data.action;

              const employeeId = this.currentEmployee.id;
              const response = await this.saleApiService.removeFilterReportParams(employeeId, [reportParam.id]);
              if (response) {
                this.dialogService.showMessageSuccess('Reporte borrado exitósamente');
                this.reportParams = this.reportParams.filter(r => r.id != reportParam.id);
                if (this.reportParams.length > 0) {
                  this.scrollToReport(this.reportParams[0].id);
                }
              }
            }
            else {
              this.dialogService.showMessageError('Ingresa la palabra borrar para confirmar la eliminación')
            }
          },
        }
      ],
    });

    await alert.present();
  }

  async presenterExportTemplate(reportParam: FilterReportParam) {

    this.closePopover();

    const alert = await this.dialogService.showAlert({
      header: `Exportar reporte`,
      message: 'Confirma para exportar el reporte',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Exportar reporte',
          cssClass: "alert-success-confirm",
          role: 'confirm',
          handler: async (data: any) => {
             
          },
        }
      ],
    });

    await alert.present();
  }

  async scrollToReport(reportId: number) {
    const element = document.getElementById(`menu-content-${reportId}`);
    if (!element) return;

    const scrollElement = await this.content.getScrollElement();
    const safeAreaBottom = parseInt(
      window.getComputedStyle(scrollElement).getPropertyValue('padding-bottom') || '0',
      10
    );

    const elementRect = element.getBoundingClientRect();
    const containerRect = scrollElement.getBoundingClientRect();

    const isVisible =
      elementRect.top >= containerRect.top &&
      elementRect.bottom <= containerRect.bottom;

    // Si ya está visible, no hacemos nada
    if (isVisible) return;

    const yOffset =
      element.offsetTop - safeAreaBottom;

    this.content.scrollToPoint(0, yOffset, 500);
  }


  async openPopover(ev: Event) {
    this.popover.event = ev; // posición del popover
    await this.popover.present();
  }

  async closePopover() {
    await this.popover.dismiss();
  }

  cloneReport(event: any) {
    this.reportParams.push(event);
  }

}