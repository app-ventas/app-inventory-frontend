import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogService, FilterSalesParameters, Sale, SalesApiService, StorageService } from '@app/core';
import { SortHeader, SortTableComponent } from '@app/core/components';
import { IonicModule } from '@ionic/angular';
import { SortState } from '../client-list/client-list.page';

@Component({
  selector: 'app-shift-sales',
  templateUrl: './shift-sales.page.html',
  styleUrls: ['./shift-sales.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, SortTableComponent],
})
export class ShiftSalesPage implements OnInit {

  sales: Sale[] = [];
  sortState: SortState = { field: 'legalCaseName', direction: 'desc' };
  sortHeaders: SortHeader[] = [
    {
      key: 'date', label: 'Fecha', size: '12',
      formatFn: (row) =>
        row.date ? new Date(row.date).toLocaleDateString() : 'N/A',
    },
    { key: 'employeeShift.employee.user.name', label: 'Usuario', size: '15', },
    {
      key: 'employeeShift.shift.name', label: 'Turno', size: '15',
      formatFn: (row) => row.employeeShift?.shift?.name ?? '-',
    },
    {
      key: 'client.name', label: 'Cliente', size: '15',
      formatFn: (row) => row.client?.name || '-',
    },
    {
      key: 'employeeShift.location.name', label: 'Sucursal', size: '15', align: 'left',
      formatFn: (row) => row.employeeShift?.location?.name || '-',
    },
    {
      key: 'quantity', label: 'Cantidad', size: '10',
      formatFn: (row) =>
        row.quantity != null ? `${row.quantity}` : '-',
    },
    {
      key: 'total', label: 'Total', size: '18',
      formatFn: (row) =>
        row.total
          ? `$ ${parseFloat(row.total).toLocaleString('es-CO', {
            minimumFractionDigits: 2,
          })}`
          : '0.00',
    },
  ];

  constructor(
    private readonly storageService: StorageService,
    private readonly salesApiService: SalesApiService,
    private readonly dialogService: DialogService
  ) { }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {
    const userAuth = await this.storageService.getUserAuth();
    const employeeId = userAuth?.employee?.id;

    if (employeeId) {
      const filteParams: FilterSalesParameters = {
        employeeIds: [employeeId]
      };
      const response = await this.salesApiService.getSales(filteParams).catch((e) => {
        this.dialogService.showMessageError('Error al cargar los turnos. ' + JSON.stringify(e));
      });

      if (response) {
        this.sales = response.sales;
      }
    }
  }
}