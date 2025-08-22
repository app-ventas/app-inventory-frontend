import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ApiService, DialogService, filterAnimation, formatDate, formatToNumber, KeyValueList, numberToCurrency, ScreenSize, ScreenSizeService, StorageService } from '@app/core';
import { GetByPathPipe } from '@app/core/pipes/get-by-path/get-by-path.pipe';
import { SortState } from '@app/pages/client-list/client-list.page';
import { IonicModule } from '@ionic/angular';
import { NgbDatepickerModule } from '@ng-bootstrap/ng-bootstrap';

const CHECKBOX_TYPE = 'checkbox' as const;

export interface SortHeader {
  key?: string; // clave del objeto (puede ser path como 'client.name')
  dataKey?: string; // opcional para mapear otra cosa
  label: string; // nombre en el encabezado
  size: string; // tamaño (col-size)
  type?: 'label' | 'button' | 'input';
  input?: 'select' | 'date' | 'text' | 'number' | 'price' | 'check',
  select?: { key: string, value: string }[],
  get?: (row: any) => any;
  set?: (row: any, value: any) => void;
  formatFn?: (row: any) => string; // función opcional para formatear
  descriptionFn?: (row: any) => string; // función opcional para formatear la descripcion
  commentFn?: (row: any) => string; // función opcional para formatear la descripcion
  commentHtmlFn?: (row: any) => string; // función opcional para formatear la descripcion en formato HTML
  onChangeFn?: (row: any) => void; // función para adicionar logica de modificacion de campo
  align?: 'left' | 'center' | 'right';
  background?: string;
  icon?: string;
  textButton?: string;
  iconSlot?: 'end' | 'start' | 'icon-only';
  show?: boolean;
  clickFn?: (row: any, index?: number) => void; // función opcional para evento click
}

@Component({
  selector: 'app-sort-table',
  templateUrl: './sort-table.component.html',
  styleUrls: ['./sort-table.component.scss'],
  standalone: true,
  animations: [filterAnimation],
  imports: [CommonModule, IonicModule, ReactiveFormsModule, FormsModule,
    GetByPathPipe, NgbDatepickerModule]
})
export class SortTableComponent implements OnInit {

  @Input({ required: true }) id!: string;
  @Input() sortHeaders!: SortHeader[];
  @Input() skipPaddingTop: boolean = false;
  @Input() title = '';
  @Input() fieldSelector: boolean = true;
  @Input() indexSelected: number | undefined;
  @Input() sortState!: SortState;
  @Input() secondSortState!: SortState;
  @Input() dataList: any[] = [];
  @Input() noDataText: string = 'No hay registros para mostrar';

  tableShowColumsKey!: string;

  viewerSelector: 'grid' | 'line' = 'line';
  isSmallScreen = false;

  constructor(
    private readonly dialogService: DialogService,
    private readonly storageService: StorageService,
    private readonly apiService: ApiService,
    private readonly screenSizeService: ScreenSizeService
  ) {
  }

  ngOnInit() {
    this.tableShowColumsKey = `table-show-columns-${this.id}`;
    this.initSortHeaders();
    this.initializeScreenSize();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['dataList'] && !changes['dataList'].firstChange) {
      this.sortData();
    }
  }

  initializeScreenSize() {
    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = window.innerWidth < 680;
      this.viewerSelector = this.isSmallScreen ? 'grid' : 'line';
    });
    this.screenSizeService.checkScreenSize();
  }

  initSortHeaders() {
    this.storageService.getKeyValueList().then(keyValueList => {
      const keyItem = keyValueList?.find(k => k.keyItem === this.tableShowColumsKey);
      if (keyItem) {
        this.sortHeaders.forEach(header => header.show = (keyItem.keyValue?.split(',').includes(header.key || '') ?? false));
      }
      else {
        this.sortHeaders.forEach(header => header.show = (typeof header.show === 'undefined' ? true : header.show));
      }
    });
  }

  onRenderSort(data: any, key: string): any {
    if (!key) return '';

    return key.split('.').reduce((acc, part) => {
      if (acc && typeof acc === 'object' && part in acc) {
        return acc[part];
      }
      return '';
    }, data);
  }

  changeSort(key: string): void {
    if (!key || !this.sortState) return;

    if (this.sortState.field === key) {
      // Si ya está ordenando por este campo, alternar dirección
      this.sortState.direction = this.sortState.direction === 'asc' ? 'desc' : 'asc';
    } else {
      // Si cambia de campo, establecer como ascendente
      this.sortState.field = key;
      this.sortState.direction = 'asc';
    }

    this.sortData();
  }

  sortData() {

    const { field, direction } = this.sortState;

    this.dataList = [...this.dataList].sort((a, b) => {
      const sort = this.sortHeaders.find(s => s.key === field);
      if (!sort) return 0;

      const aValue = this.getCompareValue(a, sort);
      const bValue = this.getCompareValue(b, sort);

      // Casos nulos o indefinidos
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      if (aValue === bValue && this.secondSortState) {

        const { field, direction } = this.secondSortState;

        const sort = this.sortHeaders.find(s => s.key === field);
        if (!sort) return 0;

        const aValue = this.getCompareValue(a, sort);
        const bValue = this.getCompareValue(b, sort);

        // Casos nulos o indefinidos
        if (aValue == null) return 1;
        if (bValue == null) return -1;

        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;

        return 0;
      }

      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;

      return 0;
    });

    return this.dataList;
  }

  private getCompareValue(item: any, sort: any): any {
    let value = this.onRenderSort(item, sort.key);

    // Aplica formateo si existe
    if (sort.formatFn) {
      value = sort.formatFn(item);
    }

    // Convierte según tipo de input
    if (sort.input === 'number') {
      return Number(value);
    }

    if (sort.input === 'date' && value?.day && value?.month && value?.year) {
      return new Date(value.year, value.month - 1, value.day).getTime();
    }

    // Si es string, pasa a minúsculas para comparación case-insensitive
    return typeof value === 'string' ? value.toLowerCase() : value;
  }


  sanitizeNumber(value: any, row: any, key: string, onChangeFn: ((row: any) => void) | undefined) {
    if (value === null || value === undefined || value === '') {
      row[key] = '';
      return;
    }

    const num = Number(value);
    row[key] = isNaN(num) ? '' : num;

    // Forzar que el input se actualice visualmente
    row[key] = row[key].toString();

    if (onChangeFn) { onChangeFn(row); }
  }

  onInputAmount(event: any, row: any, key: string, onChangeFn: ((row: any) => void) | undefined) {
    let inputValue = event.target.value;
    // Filtrar caracteres no numéricos y actualizar el valor
    let numericValue = inputValue.replace(/\D/g, '');
    const amountFormat = numberToCurrency(numericValue);
    row[key + 'AmountFormat'] = amountFormat;
    row[key] = formatToNumber(amountFormat);
    if (onChangeFn) { onChangeFn(row); }
  }

  updateSelectFormat(row: any, head: any, value: any, onChangeFn: ((row: any) => void) | undefined) {
    const option = head.select.find((o: any) => o.key === value);
    row[head.key + 'Format'] = option ? option.value : null;
    if (onChangeFn) { onChangeFn(row); }
  }

  updateDateFormat(row: any, head: any, value: any, onChangeFn: ((row: any) => void) | undefined) {
    row[head.key + 'Format'] = formatDate(value);
    if (onChangeFn) { onChangeFn(row); }
  }

  getColSize(col: SortHeader): string {
    const baseSize = +col.size; // Convierte col.size string a número
    const extraSize = (this.sortState && col.key && this.sortState.field === col.key) ? 3 : 0;
    return `col-size-${baseSize + extraSize}-rem`;
  }

  getColSizeIcon(col: SortHeader): string {
    const adjustSize = (this.sortState && col.key && this.sortState.field === col.key) ? 80 : 100;
    return `col-size-${adjustSize}`;
  }

  getTotalColSize(): string {
    if (!this.sortState) return 'col-size-100-rem';

    const totalSize = this.sortHeaders
      .filter(col => col.show)
      .reduce((sum, col) => sum + Number(col.size), 0);

    return `col-size-${totalSize + 3}-rem`;
  }

  async presentFieldSelector() {

    const optionalMap = this.sortHeaders.filter(s => s.key).map(s => {
      return {
        name: s.key as string,
        type: CHECKBOX_TYPE,
        label: s.label,
        value: s.key as string,
        checked: this.isFieldSelected(s.key as string)
      }
    });
    const alert = await this.dialogService.showInputAlert({
      header: 'Selecciona los campos',
      inputs: optionalMap,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'OK',
          handler: (selected: string[]) => {

            this.sortHeaders.forEach(h => { h.show = !h.key || selected.includes(h.key); });
            this.saveTableShowColumsKey(selected);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  saveTableShowColumsKey(selected: string[]) {
    this.storageService.getKeyValueList().then(keyValueList => {
      keyValueList = keyValueList || [];
      let keyItem = keyValueList?.find(k => k.keyItem === this.tableShowColumsKey);
      if (keyItem) {
        keyItem.keyValue = selected.join(',');
      }
      else {
        keyItem = {
          id: new Date().getTime(),
          keyItem: this.tableShowColumsKey,
          keyValue: selected.join(',')
        }
        keyValueList.push(keyItem);
      }
      this.apiService.saveKeyValueList([keyItem]).then(response => {
        if (response) {
          const responseItem = response['saveKeyValue-' + keyItem.id];
          if (responseItem) {
            const itemOp = responseItem['insert'] || responseItem['update'];
            keyItem.id = itemOp.id;
          }
        }

        this.storageService.pushKeyValueList(keyItem);

      }).catch(e =>
        this.dialogService.showMessageError(e)
      );

    });
  }


  isFieldSelected(key: string): boolean {
    return this.sortHeaders.some(h => h.show && h.key === key);
  }

  changeViewerSelector() {
    if (this.viewerSelector == 'line') {
      this.viewerSelector = 'grid';
    }
    else {
      this.viewerSelector = 'line';
    }
  }


}
