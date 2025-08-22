import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ScreenSize, FilterSalesParameters, Sale, ApiService, DialogService, SalesApiService, ScreenSizeService, StorageService, Client, DateFormatPipe, Employee, PaymentMethod, Shift, FilterConfig, _DEFAULT_FILTER_CONFIG, FilterReportParam, ChartTypeOption, SaleLocation } from '@app/core';
import { IonicModule } from '@ionic/angular';
import { Chart } from 'chart.js';
import { FilterConfigChartComponent } from '../filter-config-chart/filter-config-chart.component';
import tippy, { Placement } from 'tippy.js';
import { IonPopover } from '@ionic/angular/common';

@Component({
  selector: 'app-chart-sales',
  templateUrl: './chart-sales.component.html',
  styleUrls: ['./chart-sales.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, DateFormatPipe]
})
export class ChartSalesComponent implements OnInit {

  @ViewChild('salesCanvas') salesCanvas: any;
  @ViewChild('menuPopover', { static: false }) popover!: IonPopover;

  @Input() reportParam !: FilterReportParam;
  @Input() salesData: Sale[] = [];
  @Output() onCloneReport = new EventEmitter<FilterReportParam>();
  @Output() showMenuContext = new EventEmitter<{ event: any, reportParam: FilterReportParam }>();
  @Output() onEditTemplateName = new EventEmitter<{ event: any, reportParam: FilterReportParam }>();

  salesChart: any;

  chartTypes: ChartTypeOption[] = [
    { icon: 'bar-chart-outline', type: 'bar', label: 'Barras' },
    { icon: 'stats-chart-outline', type: 'line', label: 'Líneas' },
    /*{ icon: 'git-branch-outline', type: 'scatter', label: 'Dispersión' },
    { icon: 'ellipse-outline', type: 'bubble', label: 'Burbujas' },
    { icon: 'pie-chart-outline', type: 'pie', label: 'Pastel' },
    { icon: 'disc-outline', type: 'doughnut', label: 'Dona' },
    { icon: 'radio-outline', type: 'polarArea', label: 'Área polar' },
    { icon: 'analytics-outline', type: 'radar', label: 'Radar' }*/
  ];

  // Variables para los filtros
  filterConfig!: FilterConfig;

  // Listas para los filtros de selección
  employees: Employee[] = [];
  clients: Client[] = [];
  locations: SaleLocation[] = [];
  paymentMethods: PaymentMethod[] = [];
  shifts: Shift[] = [];
  currentEmployee!: Employee;
  isSmallScreen = false;
  removeTemporaryFilter: any = [];


  constructor(
    private readonly apiService: ApiService,
    private readonly salesService: SalesApiService,
    private readonly dialogService: DialogService,
    private readonly storageService: StorageService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly saleApiService: SalesApiService
  ) { }

  ngOnInit() {
    this.filterConfig = this.reportParam.filterConfig || _DEFAULT_FILTER_CONFIG;
    this.initialize();
    this.initializeEmployee();
    this.initializeScreenSize();
    this.initializeToolTip();
  }

  initializeEmployee() {
    this.storageService.getUserAuth().then(userAuth => {
      if (userAuth?.employee) {
        this.currentEmployee = userAuth.employee;
      }
    });
  }

  initializeScreenSize() {

    this.isSmallScreen = window.innerWidth < 680;

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.innerWidth < 680;
    });
  }

  async initialize() {
    this.employees = await this.apiService.getEmployees();
    this.clients = await this.apiService.getClients();
    this.locations = await this.salesService.getSalesLocation();
    this.paymentMethods = await this.salesService.getPaymentMethods();
    this.shifts = await this.salesService.getShifts();

    // Carga inicial de datos
    this.applyFilters();
  }

  isRemovedMark(type: string, field: any) {
    return this.removeTemporaryFilter[type]?.[field] || false;
  }

  getFilterSize() {
    let count = 0;

    // Fecha
    if (['today', 'thisWeek', 'thisMonth'].includes(this.filterConfig.filterDate)) {
      count++;
    } else if (this.filterConfig.filterDate === 'custom') {
      if (this.filterConfig.startDate) count++;
      if (this.filterConfig.endDate) count++;
    }

    // Empleado
    if (this.filterConfig.filterEmployee === 'me') {
      count++;
    } else if (this.filterConfig.filterEmployee === 'custom') {
      count += this.filterConfig.filterEmployee.length;
    }

    // Local
    if (this.filterConfig.filterLocation === 'custom') {
      count += this.filterConfig.filterLocation.length;
    }

    // Turno
    if (this.filterConfig.filterShift === 'custom') {
      count += this.filterConfig.filterShift.length;
    }

    // Método de pago
    if (this.filterConfig.filterPaymentMethod === 'custom') {
      count += this.filterConfig.filterPaymentMethod.length;
    }

    // Cliente
    if (this.filterConfig.filterClient === 'custom') {
      count += this.filterConfig.filterClient.length;
    }

    return count;
  }


  // --- Lógica de filtrado ---
  applyFilters(type: string | undefined = undefined) {

    let startDate = this.filterConfig.startDate;
    let endDate = this.filterConfig.endDate;
    if ((this.filterConfig.filterDate === 'today' && this.isRemovedMark('date', 'today')) ||
      (this.filterConfig.filterDate === 'thisWeek' && this.isRemovedMark('date', 'thisWeek')) ||
      (this.filterConfig.filterDate === 'thisMonth' && this.isRemovedMark('date', 'thisMonth'))) {
      startDate = undefined;
      endDate = undefined;
    }
    else if (this.filterConfig.filterDate === 'custom' && this.isRemovedMark('date', 'startDate')) {
      startDate = undefined;
    }
    else if (this.filterConfig.filterDate === 'custom' && this.isRemovedMark('date', 'endDate')) {
      endDate = undefined;
    }

    let employeeIds: number[] = [];
    if (this.filterConfig.filterEmployee === 'me') {
      const empId = this.currentEmployee.id;
      if (!this.isRemovedMark('employee', 'me')) {
        employeeIds.push(empId);
      }
    }
    else if (this.filterConfig.filterEmployee === 'custom') {
      employeeIds = this.filterConfig.employeesSelected.filter(emp => !this.isRemovedMark('employee', String(emp.id))).map(emp => emp.id);
    }

    let locationIds: number[] = [];
    if (this.filterConfig.filterLocation === 'custom') {
      locationIds = this.filterConfig.locationsSelected.filter(l => !this.isRemovedMark('location', String(l.id))).map(l => l.id);
    }

    let shiftIds: number[] = [];
    if (this.filterConfig.filterShift === 'custom') {
      shiftIds = this.filterConfig.shiftsSelected.filter(s => !this.isRemovedMark('shift', String(s.id))).map(s => s.id);
    }

    let paymentMethodIds: number[] = [];
    if (this.filterConfig.filterPaymentMethod === 'custom') {
      paymentMethodIds = this.filterConfig.paymentMethodsSelected.filter(p => !this.isRemovedMark('paymentMethod', String(p.id))).map(p => p.id);
    }

    let clientIds: number[] = [];
    if (this.filterConfig.filterClient === 'custom') {
      clientIds = this.filterConfig.clientsSelected.filter(c => !this.isRemovedMark('client', String(c.id))).map(c => c.id);
    }

    // Llama al servicio con los filtros
    const filters: FilterSalesParameters = {
      startDate: startDate,
      endDate: endDate,
      employeeIds: employeeIds,
      clientIds: clientIds,
      locationIds: locationIds,
      shiftIds: shiftIds,
      paymentMethodIds: paymentMethodIds
    };

    this.reportParam.filterConfig = this.filterConfig;
    this.saveReport(this.reportParam)

    this.salesService.getSales(filters).then(response => {
      this.salesData = response.sales;
      if (this.reportParam.groupBy === 'location') {
        this.createSalesChartForLocal(this.salesData);
      }
      else if (this.reportParam.groupBy === 'employee') {
        this.createSalesChartForEmployee(this.salesData);
      }
      else if (this.reportParam.groupBy === 'client') {
        this.createSalesChartForClient(this.salesData);
      }
      else if (this.reportParam.groupBy === 'shift') {
        this.createSalesChartForShift(this.salesData);
      }
      else if (this.reportParam.groupBy === 'paymentMethod') {
        this.createSalesChartForPaymentMethod(this.salesData);
      }

    }).catch(e => this.dialogService.showMessageError('Error al consultar las ventas', e));
  }
  // --- Lógica de filtrado temporal---
  applyFiltersTemporary() {

    let employeeIds: number[] = [];
    if (this.filterConfig.filterEmployee === 'me') {
      const empId = this.currentEmployee.id;
      if (!this.isRemovedMark('employee', 'me')) {
        employeeIds.push(empId);
      }
    }
    else if (this.filterConfig.filterEmployee === 'custom') {
      employeeIds = this.filterConfig.employeesSelected.filter(emp => !this.isRemovedMark('employee', String(emp.id))).map(emp => emp.id);
    }

    let locationIds: number[] = [];
    if (this.filterConfig.filterLocation === 'custom') {
      locationIds = this.filterConfig.locationsSelected.filter(l => !this.isRemovedMark('location', String(l.id))).map(l => l.id);
    }

    let shiftIds: number[] = [];
    if (this.filterConfig.filterShift === 'custom') {
      shiftIds = this.filterConfig.shiftsSelected.filter(s => !this.isRemovedMark('shift', String(s.id))).map(s => s.id);
    }

    let paymentMethodIds: number[] = [];
    if (this.filterConfig.filterPaymentMethod === 'custom') {
      paymentMethodIds = this.filterConfig.paymentMethodsSelected.filter(p => !this.isRemovedMark('paymentMethod', String(p.id))).map(p => p.id);
    }

    let clientIds: number[] = [];
    if (this.filterConfig.filterClient === 'custom') {
      clientIds = this.filterConfig.clientsSelected.filter(c => !this.isRemovedMark('client', String(c.id))).map(c => c.id);
    }

    const salesDataFiltered = this.salesData.filter(sale => {
      const empSel = employeeIds.some(eId => eId === sale.employeeId);
      const cliSel = clientIds.some(cId => cId === sale.clientId);
      const localSel = locationIds.some(lId => lId === sale.employeeShift?.locationId);
      const shiftSel = shiftIds.some(sId => sId === sale.employeeShift?.shiftId);
      const paySel = paymentMethodIds.some(pId => sale.salePaymentMethods?.some(p => pId));
      return empSel || cliSel || localSel || shiftSel || paySel;
    });

    if (this.reportParam.groupBy === 'location') {
      this.createSalesChartForLocal(salesDataFiltered);
    }
    else if (this.reportParam.groupBy === 'employee') {
      this.createSalesChartForEmployee(salesDataFiltered);
    }
  }

  getFormattedDate(date: Date, type: 'start' | 'end'): string {
    // Formatea la fecha a "YYYY-MM-DD" para el backend
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    if (type === 'start') {
      return `${year}-${month}-${day} 00:00:00`;
    } else {
      return `${year}-${month}-${day} 23:59:59`;
    }
  }

  // --- Lógica de gráficos ---
  createSalesChartForLocal(sales: Sale[]) {
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const aggregated = this.aggregateSalesByDayAndLocation(sales);
    const dates = Object.keys(aggregated).sort(); // ordenar por fecha

    // Obtener todos los locationId únicos
    const allLocationIds = new Set<number>();
    for (const day of dates) {
      for (const locationId in aggregated[day]) {
        allLocationIds.add(+locationId);
      }
    }

    const colors = ['#2dd55b', '#ffc409', '#c5000f', '#0054e9', '#0163aa', '#6030ff'];

    const datasets = Array.from(allLocationIds).map((locationId, index) => {
      const localIndex = this.locations.findIndex(l => l.id === locationId);
      const local = this.locations.find(l => l.id === locationId);
      const data = dates.map(date => aggregated[date][locationId] || 0);
      return {
        label: `Local ${local?.name}`,
        data,
        borderColor: colors[localIndex % colors.length],
        backgroundColor: colors[localIndex % colors.length] + '33', // transparente
        borderWidth: 2,
        tension: 0.2
      };
    });

    // Detectar si todos los datasets tienen solo un valor
    const allSinglePoints = datasets.every(ds => Array.isArray(ds.data) && ds.data.length === 1);

    //const chartType = allSinglePoints ? 'bar' : 'line';
    // Si todos tienen solo un punto → usar 'bar', si no → usar 'line'
    let chartType: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar' = allSinglePoints ? 'bar' : 'line';
    if (this.reportParam.chartType) {
      chartType = this.reportParam.chartType.type;
    }


    this.salesChart = new Chart(this.salesCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: dates,
        datasets
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  createSalesChartForEmployee(sales: Sale[]) {
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const aggregated = this.aggregateSalesByDayAndEmployee(sales); // agrupa por empleado
    const dates = Object.keys(aggregated).sort(); // ordenar por fecha

    // Obtener todos los employeeId únicos
    const allEmployeeIds = new Set<number>();
    for (const day of dates) {
      for (const employeeId in aggregated[day]) {
        allEmployeeIds.add(+employeeId);
      }
    }

    const colors = ['#2dd55b', '#ffc409', '#c5000f', '#0054e9', '#0163aa', '#6030ff'];

    const datasets = Array.from(allEmployeeIds).map((employeeId, index) => {
      const empIndex = this.employees.findIndex(e => e.id === employeeId);
      const employee = this.employees.find(e => e.id === employeeId);
      const data = dates.map(date => aggregated[date][employeeId] || 0);
      return {
        label: employee?.name || `Empleado ${employeeId}`,
        data,
        borderColor: colors[empIndex % colors.length],
        backgroundColor: colors[empIndex % colors.length] + '33', // transparente
        borderWidth: 2,
        tension: 0.2
      };
    });

    // Detectar si todos los datasets tienen solo un valor
    const allSinglePoints = datasets.every(ds => Array.isArray(ds.data) && ds.data.length === 1);

    let chartType: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar' =
      allSinglePoints ? 'bar' : 'line';

    if (this.reportParam.chartType) {
      chartType = this.reportParam.chartType.type;
    }

    this.salesChart = new Chart(this.salesCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: dates,
        datasets
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  createSalesChartForClient(sales: Sale[]) {
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const aggregated = this.aggregateSalesByDayAndClient(sales); // agrupa por cliente
    const dates = Object.keys(aggregated).sort(); // ordenar por fecha

    // Obtener todos los clientId únicos
    const allClientIds = new Set<number>();
    for (const day of dates) {
      for (const clientId in aggregated[day]) {
        allClientIds.add(+clientId);
      }
    }

    const colors = ['#2dd55b', '#ffc409', '#c5000f', '#0054e9', '#0163aa', '#6030ff'];

    const datasets = Array.from(allClientIds).map((clientId, index) => {
      const clientIndex = this.clients.findIndex(c => c.id === clientId);
      const client = this.clients.find(c => c.id === clientId);
      const data = dates.map(date => aggregated[date][clientId] || 0);
      return {
        label: client?.name || `Cliente ${clientId}`,
        data,
        borderColor: colors[clientIndex % colors.length],
        backgroundColor: colors[clientIndex % colors.length] + '33', // transparente
        borderWidth: 2,
        tension: 0.2
      };
    });

    // Detectar si todos los datasets tienen solo un valor
    const allSinglePoints = datasets.every(ds => Array.isArray(ds.data) && ds.data.length === 1);

    let chartType: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar' =
      allSinglePoints ? 'bar' : 'line';

    if (this.reportParam.chartType) {
      chartType = this.reportParam.chartType.type;
    }

    this.salesChart = new Chart(this.salesCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: dates,
        datasets
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  createSalesChartForShift(sales: Sale[]) {
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const aggregated = this.aggregateSalesByDayAndShift(sales); // agrupa por turno
    const dates = Object.keys(aggregated).sort();

    // Obtener todos los shiftId únicos
    const allShiftIds = new Set<number>();
    for (const day of dates) {
      for (const shiftId in aggregated[day]) {
        allShiftIds.add(+shiftId);
      }
    }

    const colors = ['#2dd55b', '#ffc409', '#c5000f', '#0054e9', '#0163aa', '#6030ff'];

    const datasets = Array.from(allShiftIds).map((shiftId) => {
      const shiftIndex = this.shifts.findIndex(s => s.id === shiftId);
      const shift = this.shifts.find(s => s.id === shiftId);
      const data = dates.map(date => aggregated[date][shiftId] || 0);
      return {
        label: shift?.name || `Turno ${shiftId}`,
        data,
        borderColor: colors[shiftIndex % colors.length],
        backgroundColor: colors[shiftIndex % colors.length] + '33',
        borderWidth: 2,
        tension: 0.2
      };
    });

    const allSinglePoints = datasets.every(ds => Array.isArray(ds.data) && ds.data.length === 1);
    let chartType: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar' =
      allSinglePoints ? 'bar' : 'line';
    if (this.reportParam.chartType) {
      chartType = this.reportParam.chartType.type;
    }

    this.salesChart = new Chart(this.salesCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: dates,
        datasets
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  createSalesChartForPaymentMethod(sales: Sale[]) {
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const aggregated = this.aggregateSalesByDayAndPaymentMethod(sales); // agrupa por método de pago
    const dates = Object.keys(aggregated).sort();

    // Obtener todos los paymentMethodId únicos
    const allPaymentMethodIds = new Set<number>();
    for (const day of dates) {
      for (const pmId in aggregated[day]) {
        allPaymentMethodIds.add(+pmId);
      }
    }

    const colors = ['#2dd55b', '#ffc409', '#c5000f', '#0054e9', '#0163aa', '#6030ff'];

    const datasets = Array.from(allPaymentMethodIds).map((pmId) => {
      const pmIndex = this.paymentMethods.findIndex(pm => pm.id === pmId);
      const paymentMethod = this.paymentMethods.find(pm => pm.id === pmId);
      const data = dates.map(date => aggregated[date][pmId] || 0);
      return {
        label: paymentMethod?.name || `Método ${pmId}`,
        data,
        borderColor: colors[pmIndex % colors.length],
        backgroundColor: colors[pmIndex % colors.length] + '33',
        borderWidth: 2,
        tension: 0.2
      };
    });

    const allSinglePoints = datasets.every(ds => Array.isArray(ds.data) && ds.data.length === 1);
    let chartType: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar' =
      allSinglePoints ? 'bar' : 'line';
    if (this.reportParam.chartType) {
      chartType = this.reportParam.chartType.type;
    }

    this.salesChart = new Chart(this.salesCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: dates,
        datasets
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  private aggregateSalesByDayAndLocation(sales: Sale[]): Record<string, Record<number, number>> {
    const result: Record<string, Record<number, number>> = {};

    for (const sale of sales) {
      const date = sale.date.split(' ')[0]; // solo YYYY-MM-DD
      const locationId = sale.employeeShift?.locationId;

      if (!locationId) continue;

      if (!result[date]) {
        result[date] = {};
      }

      if (!result[date][locationId]) {
        result[date][locationId] = 0;
      }

      result[date][locationId] += sale.total;
    }

    return result;
  }

  private aggregateSalesByDayAndEmployee(sales: Sale[]): Record<string, Record<number, number>> {
    const result: Record<string, Record<number, number>> = {};

    for (const sale of sales) {
      const date = sale.date.split(' ')[0]; // solo YYYY-MM-DD
      const employeeId = sale.employeeId; // <-- usamos empleado

      if (!employeeId) continue;

      if (!result[date]) {
        result[date] = {};
      }

      if (!result[date][employeeId]) {
        result[date][employeeId] = 0;
      }

      result[date][employeeId] += sale.total;
    }

    return result;
  }

  private aggregateSalesByDayAndClient(sales: Sale[]): Record<string, Record<number, number>> {
    const result: Record<string, Record<number, number>> = {};

    for (const sale of sales) {
      const date = sale.date.split(' ')[0]; // solo YYYY-MM-DD
      const clientId = sale.clientId; // <-- ahora usamos cliente

      if (!clientId) continue;

      if (!result[date]) {
        result[date] = {};
      }

      if (!result[date][clientId]) {
        result[date][clientId] = 0;
      }

      result[date][clientId] += sale.total;
    }

    return result;
  }

  private aggregateSalesByDayAndPaymentMethod(
    sales: Sale[]
  ): Record<string, Record<number, number>> {
    const result: Record<string, Record<number, number>> = {};

    for (const sale of sales) {
      const date = sale.date.split(' ')[0]; // solo YYYY-MM-DD

      if (!sale.salePaymentMethods || sale.salePaymentMethods.length === 0) {
        continue;
      }

      for (const spm of sale.salePaymentMethods) {
        const paymentMethodId = spm.paymentMethodId;
        if (!paymentMethodId) continue;

        if (!result[date]) {
          result[date] = {};
        }

        if (!result[date][paymentMethodId]) {
          result[date][paymentMethodId] = 0;
        }

        result[date][paymentMethodId] += spm.amount;
        // usamos spm.amount porque el total por método de pago puede ser menor al total de la venta
      }
    }

    return result;
  }

  private aggregateSalesByDayAndShift(sales: Sale[]): Record<string, Record<number, number>> {
    const result: Record<string, Record<number, number>> = {};

    for (const sale of sales) {
      const date = sale.date.split(' ')[0]; // solo YYYY-MM-DD
      const shiftId = sale.employeeShift?.shiftId; // ahora lo tomamos del employeeShift

      if (!shiftId) continue;

      if (!result[date]) {
        result[date] = {};
      }

      if (!result[date][shiftId]) {
        result[date][shiftId] = 0;
      }

      result[date][shiftId] += sale.total;
    }

    return result;
  }

  // Agrega las ventas por día
  aggregateSalesByDay(sales: Sale[]) {
    const dailySales: { [key: string]: number } = {};
    sales.forEach(sale => {
      const day = sale.date.split(' ')[0]; // Obtiene solo la parte de la fecha YYYY/MM/DD
      if (!dailySales[day]) {
        dailySales[day] = 0;
      }
      dailySales[day] += sale.total;
    });
    return dailySales;
  }

  async presenterConfigModal() {
    const modal = await this.dialogService.showModal({
      component: FilterConfigChartComponent,
      componentProps: {
        employees: this.employees,
        clients: this.clients,
        paymentMethods: this.paymentMethods,
        filterConfig: this.filterConfig,
        locations: this.locations,
        isSmallScreen: this.isSmallScreen,
        onApplyFilters: (type: string) => {
          this.applyFilters(type); // Aplica los filtros seleccionados
        }
      },
      cssClass: 'dialog-size-small-2',
    });

    await modal.present();

  }

  onRemoveTemporary(event: Event, type: string, filterDate: any) {

    event.stopPropagation();
    this.removeTemporaryFilter[type] = this.removeTemporaryFilter[type] || [];

    if (this.removeTemporaryFilter[type][filterDate]) {
      delete this.removeTemporaryFilter[type][filterDate];
    } else {
      this.removeTemporaryFilter[type][filterDate] = true;
    }

    this.applyFiltersTemporary();

  }

  onRemoveFilterDay(event: Event, filterDate: 'today' | 'thisWeek' | 'thisMonth' | 'startDate' | 'endDate') {

    event.stopPropagation();

    if (filterDate === 'today' || filterDate === 'thisWeek' || filterDate === 'thisMonth') {
      this.filterConfig.filterDate = 'full';
      this.filterConfig.endDate = undefined;
      this.filterConfig.ngEndDate = undefined;
      this.filterConfig.startDate = undefined;
      this.filterConfig.ngStartDate = undefined;
    }
    else if (filterDate == 'startDate') {
      this.filterConfig.startDate = undefined;
      this.filterConfig.ngStartDate = undefined;
      if (!this.filterConfig.endDate) {
        this.filterConfig.filterDate = 'full';
      }
    }
    else if (filterDate == 'endDate') {
      this.filterConfig.endDate = undefined;
      this.filterConfig.ngEndDate = undefined;
      if (!this.filterConfig.startDate) {
        this.filterConfig.filterDate = 'full';
      }

    }

    this.applyFilters();
  }

  onRemoveFilterEmployee(employee: { id: number; name: string; }) {
    if (this.filterConfig.filterEmployee === 'me') {
      this.filterConfig.filterEmployee = 'all'; // Cambia a 'all' si se elimina el único empleado seleccionado
      this.filterConfig.employeesSelected = [];
    } else {
      this.filterConfig.employeesSelected = this.filterConfig.employeesSelected.filter(emp => emp.id !== employee.id);
      if (this.filterConfig.employeesSelected.length === 0) {
        this.filterConfig.filterEmployee = 'all';
      }
    }
    this.applyFilters();
  }

  onRemoveFilterShift(shift: { id: number; name: string; }) {
    this.filterConfig.shiftsSelected = this.filterConfig.shiftsSelected.filter(s => s.id !== shift.id);
    this.applyFilters();
  }

  onRemoveFilterPaymentMethod(paymentMethod: { id: number; name: string; }) {
    this.filterConfig.paymentMethodsSelected = this.filterConfig.paymentMethodsSelected.filter(pm => pm.id !== paymentMethod.id);
    this.applyFilters();
  }

  onRemoveFilterLocation(location: { id: number; name: string; }) {
    this.filterConfig.locationsSelected = this.filterConfig.locationsSelected.filter(loc => loc.id !== location.id);
    this.applyFilters();
  }

  onRemoveFilterClient(client: { id: number; name: string; }) {
    this.filterConfig.clientsSelected = this.filterConfig.clientsSelected.filter(c => c.id !== client.id);
    this.applyFilters();
  }

  selectChartType(chartType: ChartTypeOption) {
    this.reportParam.chartType = chartType;
    this.applyFilters();
  }

  async saveReport(reportParam: FilterReportParam) {
    const employeeId = this.currentEmployee.id;
    const response = await this.saleApiService.saveFilterReportParams(employeeId, [reportParam]);
    if (response) {
      const option = response['saveFilterReportParam-' + reportParam.id]
      const resultSave = option['insert'] || option['update'];
      reportParam.id = resultSave.id;
    }
  }

  onShowMenuContext(event: Event) {
    this.showMenuContext?.emit({ event, reportParam: this.reportParam });
  }

  closePopover() {
    if (this.popover) {
      this.popover.dismiss();
    }
  }

  editTemplateName() {
    this.onEditTemplateName?.emit({ event, reportParam: this.reportParam });
  }

  initializeToolTip() {
    const tags: { id: string; placement: Placement; title: string }[] = [
      {
        id: '#show-menu-context-' + this.reportParam.id,
        placement: 'bottom',
        title: 'ver opciones'
      },
      {
        id: '#edit-name-context-' + this.reportParam.id,
        placement: 'bottom',
        title: 'Editar nombre'
      },
      {
        id: '#filter-icon-button-' + this.reportParam.id,
        placement: 'bottom',
        title: 'Editar filtros'
      },
      ...this.chartTypes.map(c => ({
        id: '#chart-type-' + c.type + '-' + this.reportParam.id,
        placement: 'right' as Placement,
        title: c.label || ''
      }))
    ];


    tags.forEach(({ id, placement, title }) => {
      setTimeout(() => {
        const element = document.querySelector(id) as HTMLElement | null;
        if (element) {
          tippy(element, {
            content: title,
            placement,
            animation: 'scale',
            duration: [150, 0]
          });
        }
      }, 100);
    });

  }

  changeGroupBy(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.reportParam.groupBy = select.value as 'employee' | 'location' | 'client' | 'shift' | 'paymentMethod';
    this.applyFilters();
  }

}
