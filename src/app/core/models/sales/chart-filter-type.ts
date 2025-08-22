import { NgbDateStruct } from "@ng-bootstrap/ng-bootstrap";

export interface FilterReportParam {
  id: number;
  title: string;
  chartType?: ChartTypeOption;
  groupBy: 'location' | 'employee' | 'client' | 'shift' | 'paymentMethod';
  showLegend: boolean;
  showDataLabels: boolean;
  filterConfig: FilterConfig;
}

export interface ChartTypeOption {
  icon?: string; // clase del icono
  type: 'bar' | 'line' | 'scatter' | 'bubble' | 'pie' | 'doughnut' | 'polarArea' | 'radar';
  label?: string;
}


// Interfaz para la configuración de los filtros
export interface FilterConfig {
  filterDate: 'today' | 'thisWeek' | 'thisMonth' | 'custom' | 'full';
  startDate?: string;
  ngStartDate?: NgbDateStruct;
  endDate?: string;
  ngEndDate?: NgbDateStruct;
  filterEmployee: 'me' | 'all' | 'custom';
  employeesSelected: { id: number, name: string }[];
  filterClient: 'all' | 'custom';
  clientsSelected: { id: number, name: string }[];
  filterLocation: 'all' | 'custom';
  locationsSelected: { id: number, name: string }[];
  filterPaymentMethod: 'all' | 'custom';
  paymentMethodsSelected: { id: number, name: string }[];
  filterShift: 'all' | 'custom';
  shiftsSelected: { id: number, name: string }[];
}

export const _DEFAULT_FILTER_CONFIG: FilterConfig = {
  filterDate: 'today',
  startDate: new Date().toISOString().substring(0, 10), // YYYY-MM-DD
  endDate: new Date().toISOString().substring(0, 10), // YYYY-MM-DD
  ngStartDate: { year: new Date().getFullYear(), month: new Date().getMonth() + 1, day: new Date().getDate() },
  ngEndDate: { year: new Date().getFullYear(), month: new Date().getMonth() + 1, day: new Date().getDate() },
  filterEmployee: 'me',
  employeesSelected: [],
  filterClient: 'all',
  clientsSelected: [],
  filterLocation: 'all',
  locationsSelected: [],
  filterPaymentMethod: 'all',
  paymentMethodsSelected: [],
  filterShift: 'all',
  shiftsSelected: []
}

export interface FilterSalesParameters {
    startDate?: string;
    endDate?: string;
    employeeIds?: number[];
    clientIds?: number[];
    locationIds?: number[];
    shiftIds?: number[];
    paymentMethodIds?: number[];
}