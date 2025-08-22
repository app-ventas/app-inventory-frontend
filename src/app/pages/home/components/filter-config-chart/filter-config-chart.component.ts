import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular';
import { _DEFAULT_FILTER_CONFIG, animImageSlider, FilterConfig, formatDate } from '@app/core';
import { NgbDatepickerModule } from '@ng-bootstrap/ng-bootstrap';


@Component({
  selector: 'app-filter-config-chart',
  templateUrl: './filter-config-chart.component.html',
  styleUrls: ['./filter-config-chart.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, NgbDatepickerModule],
  animations: [animImageSlider]
})
export class FilterConfigChartComponent implements OnInit {

  filterDate: 'today' | 'thisWeek' | 'thisMonth' | 'custom' = 'today';

  /**
   * Objeto que contiene los valores de los filtros.
   */
  @Input() filterConfig: FilterConfig = _DEFAULT_FILTER_CONFIG;
  @Input() employees: { id: number, name: string }[] = [];
  @Input() clients: { id: number, name: string }[] = [];
  @Input() locations: { id: number, name: string }[] = [];
  @Input() paymentMethods: { id: number, name: string }[] = [];
  @Input() shifts: { id: number, name: string }[] = [];
  @Input() isSmallScreen: boolean = false;

  @Input() onApplyFilters?: (data: any) => void;

  filterEmployeeName: string = '';
  filterClientName: string = '';
  filterLocationName: string = '';
  employeeFilter: { id: number, name: string }[] = [];
  clientFilter: { id: number, name: string }[] = [];
  locationFilter: { id: number, name: string }[] = [];
  paymentMethodFilter: { id: number, name: string }[] = [];
  shiftsFilter: { id: number, name: string }[] = [];
  counterTab: number = 1;
  keepFilter: boolean = true;

  dpStartOpen = false;
  dpEndOpen = false;
  showFilterDate = false;

  constructor(private readonly modalController: ModalController) {
  }

  ngOnInit() {
    this.employeeFilter = this.employees;
    this.clientFilter = this.clients;
    this.locationFilter = this.locations;
    this.shiftsFilter = this.shifts;
    this.paymentMethodFilter = this.paymentMethods;
  }

  applyFilters(type:string) {
    // Llamar al callback del padre
    if (this.onApplyFilters) {
      this.onApplyFilters(type);
    }
  }

  /**
   * Restablece `filterConfig` a sus valores predeterminados y emite el evento.
   */
  resetFilters() {
    this.filterConfig = _DEFAULT_FILTER_CONFIG;
    this.applyFilters('reset');
  }

  padRightTo30(input: string): string {
    if (input == 'Rango') {
      return 'Rango desde ' + formatDate(this.filterConfig.startDate) + ' hasta ' + formatDate(this.filterConfig.endDate);
    }
    return input;
  }

  /* Data filter */

  onFilterDateChange(event: any) {
    const value = event.detail.value;
    if (value == 'today') {
      const today = new Date();
      const dateStr = today.toISOString().substring(0, 10);

      this.filterConfig.startDate = dateStr;
      this.filterConfig.endDate = dateStr;
      this.filterConfig.ngStartDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
      this.filterConfig.ngEndDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };

    } else if (value == 'thisWeek') {
      const today = new Date();

      // Obtener día de la semana (0=domingo, 1=lunes, etc.)
      const dayOfWeek = today.getDay();

      // Si quieres que la semana inicie el lunes:
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() + diffToMonday);

      const startStr = startOfWeek.toISOString().substring(0, 10);
      const endStr = today.toISOString().substring(0, 10);

      this.filterConfig.startDate = startStr;
      this.filterConfig.endDate = endStr;
      this.filterConfig.ngStartDate = { year: startOfWeek.getFullYear(), month: startOfWeek.getMonth() + 1, day: startOfWeek.getDate() };
      this.filterConfig.ngEndDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };

    } else if (value == 'thisMonth') {
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      this.filterConfig.startDate = startOfMonth.toISOString().substring(0, 10);
      this.filterConfig.endDate = today.toISOString().substring(0, 10);
      this.filterConfig.ngStartDate = { year: startOfMonth.getFullYear(), month: startOfMonth.getMonth() + 1, day: 1 };
      this.filterConfig.ngEndDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };

    } else if (value == 'beforeMonth') {
      const today = new Date();
      today.setMonth(today.getMonth() - 1);
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      this.filterConfig.startDate = startOfMonth.toISOString().substring(0, 10);
      this.filterConfig.endDate = today.toISOString().substring(0, 10);
      this.filterConfig.ngStartDate = { year: startOfMonth.getFullYear(), month: startOfMonth.getMonth() + 1, day: 1 };
      this.filterConfig.ngEndDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
    }

    else if (value == 'custom') { //tres meses antes
      const today = new Date();
      today.setMonth(today.getMonth() - 3);
      this.filterConfig.startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().substring(0, 10);
      this.filterConfig.endDate = new Date().toISOString().substring(0, 10);
      this.filterConfig.ngStartDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: 1 };
      this.filterConfig.ngEndDate = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
    }

    this.applyFilters('date');
  }

  onDatepickerChange(event: any, dp: any, type: 'start' | 'end') {

    event.stopPropagation();

    if (type === 'start') {
      if (this.dpEndOpen) {
        this.dpEndOpen = false;
      }
      this.dpStartOpen = !this.dpStartOpen;
    }
    if (type === 'end') {
      if (this.dpStartOpen) {
        this.dpStartOpen = false;
      }
      this.dpEndOpen = !this.dpEndOpen;
    }
    dp.toggle();
    this.showFilterDate = this.dpEndOpen || this.dpStartOpen;

    this.applyFilters('date');
  }

  /* Employee filter */

  onFilterEmployeeChange(event: any) {
    const value = event.detail.value;
    if (value == 'custom') {
      this.counterTab = 2;
    }
  }

  onChangeFilterEmployeeName(event: any) {
    const employeeName = event.target.value;
    const employeeFilter = this.employees.filter(emp => emp.name?.toLowerCase().includes(employeeName.toLowerCase()));
    if (employeeFilter) {
      this.employeeFilter = employeeFilter;
    }
  }

  isEmployeeSelected(employee: any): boolean {
    return this.filterConfig.employeesSelected.some(emp => emp.id === employee.id);
  }

  onSelectFilterEmployee(event: boolean, employee: { id: number, name: string }) {
    if (event) {
      const findIndex = this.filterConfig.employeesSelected.findIndex(emp => emp.id === employee.id);
      if (findIndex === -1) {
        this.filterConfig.employeesSelected.push(employee);
      }
    } else {
      const findIndex = this.filterConfig.employeesSelected.findIndex(emp => emp.id === employee.id);
      if (findIndex !== -1) {
        this.filterConfig.employeesSelected.splice(findIndex, 1);
      }
    }

    if (!this.keepFilter) {
      this.counterTab = 1;
      this.filterEmployeeName = '';
      this.employeeFilter = this.employees;
    }

    this.applyFilters('employee');
  }

  onRemoveFilterEmployee(employee: { id: number, name: string }) {
    const findIndex = this.filterConfig.employeesSelected.findIndex(emp => emp.id === employee.id);
    if (findIndex !== -1) {
      this.filterConfig.employeesSelected.splice(findIndex, 1);
    }

    this.applyFilters('employee');
  }

  /* Client filter */

  onFilterClientChange(event: any) {
    const value = event.detail.value;
    if (value == 'custom') {
      this.clientFilter = this.clients;
      this.counterTab = 3;
    }
  }

  onChangeFilterClientName(event: any) {
    const clientName = event.target.value;
    const clientFilter = this.clients.filter(client => client.name?.toLowerCase().includes(clientName.toLowerCase()));
    if (clientFilter) {
      this.clientFilter = clientFilter;
    }
  }

  isClientSelected(client: any): boolean {
    return this.filterConfig.clientsSelected.some(cl => cl.id === client.id);
  }

  onSelectFilterClient(event: boolean, client: { id: number, name: string }) {
    if (event) {
      const findIndex = this.filterConfig.clientsSelected.findIndex(cl => cl.id === client.id);
      if (findIndex === -1) {
        this.filterConfig.clientsSelected.push(client);
      }
    } else {
      const findIndex = this.filterConfig.clientsSelected.findIndex(cl => cl.id === client.id);
      if (findIndex !== -1) {
        this.filterConfig.clientsSelected.splice(findIndex, 1);
      }
    }

    if (!this.keepFilter) {
      this.counterTab = 1;
      this.filterClientName = '';
      this.clientFilter = this.clients;
    }

    this.applyFilters('client');
  }

  onRemoveFilterClient(client: { id: number, name: string }) {
    const findIndex = this.filterConfig.clientsSelected.findIndex(cl => cl.id === client.id);
    if (findIndex !== -1) {
      this.filterConfig.clientsSelected.splice(findIndex, 1);
    }

    this.applyFilters('client');
  }

  /* Location filter */

  onFilterLocationChange(event: any) {
    const value = event.detail.value;
    if (value == 'custom') {
      this.locationFilter = this.locations;
      this.counterTab = 4;
    }
  }

  onSelectFilterLocation(event: boolean, location: { id: number, name: string }) {
    if (event) {
      const findIndex = this.filterConfig.locationsSelected.findIndex(loc => loc.id === location.id);
      if (findIndex === -1) {
        this.filterConfig.locationsSelected.push(location);
      }
    } else {
      const findIndex = this.filterConfig.locationsSelected.findIndex(loc => loc.id === location.id);
      if (findIndex !== -1) {
        this.filterConfig.locationsSelected.splice(findIndex, 1);
      }
    }

    if (!this.keepFilter) {
      this.counterTab = 1;
      this.filterLocationName = '';
      this.locationFilter = this.locations;
    }

    this.applyFilters('location');
  }

  onRemoveFilterLocation(location: { id: number, name: string }) {
    const findIndex = this.filterConfig.locationsSelected.findIndex(loc => loc.id === location.id);
    if (findIndex !== -1) {
      this.filterConfig.locationsSelected.splice(findIndex, 1);
    }

    this.applyFilters('location');
  }

  onChangeFilterLocationName(event: any) {
    const locationName = event.target.value;
    const locationFilter = this.locations.filter(location => location.name?.toLowerCase().includes(locationName.toLowerCase()));
    if (locationFilter) {
      this.locationFilter = locationFilter;
    }
  }

  isLocationSelected(location: any): boolean {
    return this.filterConfig.locationsSelected.some(loc => loc.id === location.id);
  }

  /* Payment Method filter */

  onChangeFilterPaymentMethod(event: any) {
    const value = event.detail.value;
    if (value == 'custom') {
      this.paymentMethodFilter = this.paymentMethods;
      this.counterTab = 5;
    }
  }

  isPaymentMethodSelected(paymentMethod: any): boolean {
    return this.filterConfig.paymentMethodsSelected.some(pm => pm.id === paymentMethod.id);
  }

  onSelectFilterPaymentMethod(event: boolean, paymentMethod: { id: number, name: string }) {
    if (event) {
      const findIndex = this.filterConfig.paymentMethodsSelected.findIndex(pm => pm.id === paymentMethod.id);
      if (findIndex === -1) {
        this.filterConfig.paymentMethodsSelected.push(paymentMethod);
      }
    } else {
      const findIndex = this.filterConfig.paymentMethodsSelected.findIndex(pm => pm.id === paymentMethod.id);
      if (findIndex !== -1) {
        this.filterConfig.paymentMethodsSelected.splice(findIndex, 1);
      }
    }

    if (!this.keepFilter) {
      this.counterTab = 1;
      this.paymentMethodFilter = this.paymentMethods;
    }

    this.applyFilters('paymentMethod');
  }

  onRemoveFilterPaymentMethod(paymentMethod: { id: number, name: string }) {
    const findIndex = this.filterConfig.paymentMethodsSelected.findIndex(pm => pm.id === paymentMethod.id);
    if (findIndex !== -1) {
      this.filterConfig.paymentMethodsSelected.splice(findIndex, 1);
    }

    this.applyFilters('paymentMethod');
  }

  /* Shift filter */

  onChangeFilterShift(event: any) {
    const value = event.detail.value;
    if (value == 'custom') {
      this.shiftsFilter = this.shifts;
      this.counterTab = 6;
    }
  }

  isShiftSelected(shift: any): boolean {
    return this.filterConfig.shiftsSelected.some(s => s.id === shift.id);
  }

  onSelectFilterShift(event: boolean, shift: { id: number, name: string }) {
    if (event) {
      const findIndex = this.filterConfig.shiftsSelected.findIndex(s => s.id === shift.id);
      if (findIndex === -1) {
        this.filterConfig.shiftsSelected.push(shift);
      }
    } else {
      const findIndex = this.filterConfig.shiftsSelected.findIndex(s => s.id === shift.id);
      if (findIndex !== -1) {
        this.filterConfig.shiftsSelected.splice(findIndex, 1);
      }
    }

    if (!this.keepFilter) {
      this.counterTab = 1;
      this.shiftsFilter = this.shifts;
    }

    this.applyFilters('shift');
  }

  onRemoveFilterShift(shift: { id: number, name: string }) {
    const findIndex = this.filterConfig.shiftsSelected.findIndex(s => s.id === shift.id);
    if (findIndex !== -1) {
      this.filterConfig.shiftsSelected.splice(findIndex, 1);
    }
    this.applyFilters('shift');
  }

  clearFilters() {
    this.dpEndOpen = false;
    this.dpStartOpen = false;
    this.showFilterDate = false;
    
    this.applyFilters('reset');
  }

  closeModal() {
    this.modalController.dismiss();
  }

}