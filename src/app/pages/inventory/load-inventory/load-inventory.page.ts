import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { animImageSlider, CurrencyFormatPipe, DialogService, Employee, formatDate, formatIsoDate, formatStringToNgbDateStruct, KardexEntry, KardexMovement, ProductSlot, SaleLocation, SalesApiService, ScreenSize, ScreenSizeService, StorageService, Provider, ProductSelectComponent, Product } from '@app/core';
import { SortHeader, SortTableComponent } from '@app/core/components';
import { AutocompleteDirective } from '@app/core/directives/autocomplete/autocomplete.directive';
import { SortState } from '@app/pages/client-list/client-list.page';
import { IonContent, IonicModule } from '@ionic/angular';
import { NgbDatepickerModule, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

interface ProductSlotCss {
  kardexEntityId: number;
  productSlotId: number;
  initialQuantity?: number;
  isChecked?: boolean;
  productId: number;
  productName: string;
  offerCode?: string;
  quantity: number;
  stock: number;
  price?: number | null;
  locationId?: number | null;
  locationIdFormat?: string;
  providerName?: string;
  location?: SaleLocation;
  priority?: number | null;
  expirationDate?: string | NgbDateStruct;
}

@Component({
  selector: 'app-load-inventory',
  templateUrl: './load-inventory.page.html',
  styleUrls: ['./load-inventory.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, NgbDatepickerModule, CurrencyFormatPipe, SortTableComponent, AutocompleteDirective],
  animations: [animImageSlider]
})
export class LoadInventoryPage {

  @ViewChild('productSlotTable') productSlotTable!: SortTableComponent;
  @ViewChild(IonContent, { static: false }) ionContent!: IonContent;


  providerNameSelected = '';
  providerSelected: Provider | undefined = undefined;

  movementDate: NgbDateStruct | undefined = undefined;
  searchProductSlotQuery: string = '';
  currentEmployee !: Employee;
  isSmallScreen = false;
  providers: Provider[] = [];
  providerSuggestions: string[] = [];

  kardexMovements: KardexMovement[] = [];
  sortKardexMovementState: SortState = { field: 'movementDate', direction: 'desc' };
  sortKardexMovementHeaders: SortHeader[] = [
    {
      key: "", label: "Detalle", size: "10", type: "button",
      icon: "create-outline",
      textButton: "",
      clickFn: (row: KardexMovement, index) => {
        this.kardexMovementSelected = row;
        if (row.providerId) {
          this.providerSelected = this.providers.find(p => p.id === row.providerId);
          this.providerNameSelected = this.providerSelected?.name || '';
        }

        this.movementDate = formatStringToNgbDateStruct(row.movementDate);
        this.counter = 3;
      }
    },
    { key: "movementType", label: "Tipo Movimiento", size: "13" },
    { key: "totalQuantity", label: "Cant. Entrada", size: "10" },
    {
      key: "movementDate", label: "Fecha Movimiento", size: "13",
      formatFn: (row: KardexMovement) => formatDate(row.movementDate),
    },
    { key: "provider", label: "Proveedor", size: "12" },
    { key: "totalPrice", label: "Precio Total", size: "10" },
    { key: "createdByName", label: "Creado por", size: "14" },
    { key: "comment", label: "Comentarios", size: "14" },
  ];

  filteredProductSlotCss: ProductSlotCss[] = [];
  allProductSlotCss: ProductSlotCss[] = [];
  sortProductSlotState: SortState = { field: 'productName', direction: 'asc' };
  secondSortProductSlotState: SortState = { field: 'productName', direction: 'asc' };
  sortProductSlotHeaders: SortHeader[] = [
    {
      key: "isChecked", label: "Sel.", size: "8", type: "input", input: "check", align: "center",
    },
    {
      key: "productName", label: "Producto", size: "20", type: "label", align: "left",
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
      descriptionFn: (row: ProductSlotCss) => {
        if (row.offerCode) {
          return `Código: ${row.offerCode || ''} | Stock: ${row.stock || 0}`;
        }
        return `Stock: ${row.stock || 0}`;
      },
      commentHtmlFn: (row: ProductSlotCss) => {
        const parts: string[] = [];

        if (row.expirationDate) {
          parts.push(`<p>Fecha de Exp.: ${formatDate(row.expirationDate)}</p>`);
        }
        if (row.locationId && row.locationId > 0) {
          parts.push(`<p>Local: ${row.locationIdFormat}</p>`);
        }
        if (row.priority) {
          parts.push(`<p>Prioridad: ${row.priority}</p>`);
        }
        if (row.providerName) {
          parts.push(`<p>Proveedor: ${row.providerName}</p>`);
        }

        return parts.join("");
      }
    }, {
      key: "expirationDate", label: "Fecha Expiración", size: "16", type: "input", input: "date",
      show:false,
      get: (row: ProductSlotCss) => row.expirationDate,
      set: (row, value) => { row.expirationDate = value; },
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
    }, {
      key: "locationId", label: "Local", size: "16", type: "input", input: "select",
      show:false,
      get: (row: ProductSlotCss) => row.locationId,
      set: (row, value) => { row.locationId = value; },
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
    }, {
      key: "priority", label: "Prioridad", size: "16", type: "input", input: "number",
      show:false,
      get: (row: ProductSlotCss) => row.priority,
      set: (row, value) => { row.priority = value; },
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
    }, {
      key: "price", label: "Precio unidad compra", size: "16", type: "input", input: "price",
      show:false,
      get: (row: ProductSlotCss) => row.price,
      set: (row, value) => { row.price = value; },
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
    },
    {
      key: "quantity", label: "Cant. Entrada", size: "13", type: "input", input: "number",
      get: (row) => row.quantity,
      set: (row, value) => { row.quantity = value; },
      onChangeFn: (row: ProductSlotCss) => row.isChecked = true,
    },
    {
      key: "newQuantity", label: "Nueva Cantidad", size: "14",
      formatFn: (row) => (Number(row.quantity) + Number((row.stock || 0))).toString(),
    }
  ];

  showTotalPrice: boolean = false;

  sortKardexEntriesState: SortState = { field: 'product.name', direction: 'desc' };
  sortKardexEntriesHeaders: SortHeader[] = [
    {
      key: "product.name", label: "Producto", size: "25",
      type: "label",
      descriptionFn: (row: KardexEntry) =>
        `Código: ${row.product?.offerCode || ''}`,
      commentHtmlFn: (row: KardexEntry) => {
        const parts: string[] = [];
        if (row.productSlot?.expirationDate && formatDate(row.productSlot?.expirationDate).length > 0) {
          parts.push(`<p>Fecha de Exp.: ${formatDate(row.productSlot?.expirationDate)}</p>`);
        }
        if (row.productSlot?.locationId && row.productSlot?.location) {
          parts.push(`<p>Local: ${row.productSlot?.location?.name}</p>`);
        }
        if (row.productSlot?.priority) {
          parts.push(`<p>Prioridad: ${row.productSlot?.priority}</p>`);
        }

        return parts.join("");
      }
    },
    { key: "previusQuantity", label: "Cant. Antes", size: "25" },
    { key: "quantity", label: "Cant. Entrada", size: "25" },
    { key: "balance", label: "Cantidad Despues", size: "25" },
  ];

  counter: number = 1;
  kardexMovementSelected: KardexMovement | undefined;
  locations: SaleLocation[] = [];

  constructor(
    readonly salesApiService: SalesApiService,
    readonly dialogService: DialogService,
    readonly screenSizeService: ScreenSizeService,
    readonly storageService: StorageService
  ) { }

  ionViewWillEnter() {
    this.initialize();
    this.initializeLocations();
    this.initializeScreenSize();
    this.initializeProviders();
  }

  async initialize() {
    this.counter = 1;
    this.searchProductSlotQuery = '';
    this.allProductSlotCss = [];
    this.filteredProductSlotCss = [];

    this.storageService.getUserAuth().then((userAuth) => {
      if (userAuth?.employee)
        this.currentEmployee = userAuth.employee;
    })

    this.salesApiService.getKardexMovements().then((kardexMovements) => {
      this.kardexMovements = kardexMovements;
    });
  }

  initializeLocations() {
    this.salesApiService.getSalesLocation().then(locations => {
      this.locations = locations;
      const locationCol = this.sortProductSlotHeaders.find(s => s.key === 'locationId');
      if (locationCol) {
        locationCol.select = locations.map(l => ({ key: String(l.id), value: l.name }));
      }
    })
      .catch(e => this.dialogService.showMessageError(JSON.stringify(e)));
  }

  initializeProductSlot(kardexMovement: KardexMovement | undefined = undefined) {

    this.allProductSlotCss = [];
    let i = 0;
    this.salesApiService.getProducts().then(products => {
      if (products) {
        for (let product of products) {
          const kardexEntityId = kardexMovement?.id ?? new Date().getTime() + (++i);
          if (product.productSlots && product.productSlots.length > 0) {
            for (let productSlot of product.productSlots) {
              this.allProductSlotCss.push({
                kardexEntityId: kardexEntityId,
                productId: product.id,
                productName: product.name,
                initialQuantity: productSlot.initialQuantity,
                offerCode: product.offerCode,
                productSlotId: productSlot.id,
                quantity: 0,
                stock: productSlot.stock,
                expirationDate: productSlot.expirationDate ? formatStringToNgbDateStruct(productSlot.expirationDate) : undefined,
                locationId: productSlot.locationId || 0,
                locationIdFormat: this.locations.find(l => l.id == productSlot.locationId)?.name ?? '',
                isChecked: kardexMovement ? this.isCheckedInKardex(kardexMovement, productSlot) : false
              })
            }
          }
          else {
            this.allProductSlotCss.push({
              kardexEntityId: kardexEntityId,
              productSlotId: new Date().getTime() + i,
              productId: product.id,
              offerCode: product.offerCode,
              productName: product.name,
              expirationDate: undefined,
              locationId: 0,
              quantity: 0,
              stock: 0,
            });
          }
        }

        this.filteredProductSlotCss = [...this.allProductSlotCss];

        this.secondSortProductSlotState = { field: 'productName', direction: 'asc' };
      }
    });
  }

  initializeProviders() {

    this.salesApiService.getProviders().then(providers => {
      if (providers) {
        this.providers = providers;
        this.providerSuggestions = providers.map(p => p.name);
      }
    });
  }

  initializeScreenSize() {

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.innerWidth < 680;
    });
    this.screenSizeService.checkScreenSize();
  }

  onSearchProductSlotChange(event: any) {
    const query = event.detail.value.toLowerCase();
    this.searchProductSlotQuery = query;
    if (query) {
      this.filteredProductSlotCss = this.allProductSlotCss.filter(
        pSlot => pSlot.productName?.toLowerCase().includes(query) ||
          pSlot.offerCode?.toLowerCase().includes(query)
      );
    }
    else {
      this.filteredProductSlotCss = [...this.allProductSlotCss];
    }
    
  }

  get totalItems(): number {
    const productSelected = this.allProductSlotCss.filter(ps => ps.isChecked);
    return productSelected.reduce((total, ps) => total + Number(ps.quantity), 0);
  }

  get totalPrice(): number {
    return this.allProductSlotCss
      .filter(ps => ps.isChecked)
      .reduce((total, ps) => total + (ps.quantity ?? 0) * (ps.price ?? 0), 0);
  }

  get hasSelectedProducts(): boolean {
    return this.allProductSlotCss.some(p => p.isChecked);
  }

  isCheckedInKardex(kardexMovement: KardexMovement, productSlot: ProductSlot): boolean | undefined {
    if (!kardexMovement.kardexEntries) return false;
    return kardexMovement.kardexEntries.some(k => {
      return k.productSlotId == productSlot.id
    })
  }

  submitInventory(kardexMovement: KardexMovement) {

    const kardexMovementId = kardexMovement.id;
    const createdBy = kardexMovement.createdBy || this.currentEmployee.id; // id del usuario logueado
    kardexMovement.movementDate = formatIsoDate(this.movementDate);
    kardexMovement.totalQuantity = this.totalItems;
    kardexMovement.totalPrice = this.totalPrice;
    kardexMovement.createdBy = createdBy;

    kardexMovement.providerId = this.providerSelected?.id ?? undefined;

    const filterEntities = this.allProductSlotCss.filter(psCss => psCss.isChecked);

    const kardexEntries: KardexEntry[] = filterEntities
      .map(psCss => ({
        id: psCss.kardexEntityId,
        productSlotId: psCss.productSlotId,
        productSlot: {
          id: psCss.productSlotId,
          initialQuantity: psCss.initialQuantity || Number(psCss.quantity),
          productId: psCss.productId,
          locationId: psCss.locationId && psCss.locationId > 0 ? psCss.locationId : undefined,
          stock: Number(psCss.stock) + Number(psCss.quantity),
          expirationDate: formatIsoDate(psCss.expirationDate),
          priority: psCss.priority ? Number(psCss.priority) : undefined
        },
        movementDate: kardexMovement.movementDate,
        kardexMovementId: kardexMovementId,
        productId: psCss.productId,
        movementType: kardexMovement.movementType,
        previousQuantity: psCss.stock,
        quantity: Number(psCss.quantity),
        balance: Number(psCss.stock) + Number(psCss.quantity),
        unitPrice: psCss.price,
        totalPrice: (psCss.price || 0) * Number(psCss.quantity)
      }));

    kardexMovement.kardexEntries = kardexEntries;

    this.salesApiService.saveKardexMovements([kardexMovement]).then((res) => {
      if (res) {
        this.dialogService.showMessageSuccess('Productos cargados exitósamente');
        this.initialize();
      }
      else {
        this.dialogService.showMessageError('Error al registrar la carga del inventario');
      }
    }).catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

  }

  modifyInventory(kardexMovement: KardexMovement) {

    const kardexMov: KardexMovement = {
      id: kardexMovement.id,
      createdBy: kardexMovement.createdBy,
      totalPrice: kardexMovement.totalPrice,
      movementDate: formatIsoDate(this.movementDate),
      comment: kardexMovement.comment,
      movementType: kardexMovement.movementType,
      totalQuantity: kardexMovement.totalQuantity,
      kardexEntries: []
    }

    this.salesApiService.saveKardexMovements([kardexMov]).then((res) => {
      if (res) {
        this.dialogService.showMessageSuccess('Registro modificado exitósamente');
        this.initialize();
      }
      else {
        this.dialogService.showMessageError('Error al modificar el registro del inventario');
      }
    }).catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });
  }

  async presenterProductDialog() {

    const modal = await this.dialogService.showModal({
      component: ProductSelectComponent,
      componentProps: {
        header: 'Seleccionar Producto',
        subHeader: 'Por favor seleccione un producto de la lista'
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium-2'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      this.dialogService.showMessageSuccess('Producto adicionado');
      const product = data as Product;
      const kardexEntityId = new Date().getTime();
      const productSlotId = new Date().getTime() + 1;
      this.allProductSlotCss.push({
        kardexEntityId: kardexEntityId,
        productId: product.id,
        offerCode: product.offerCode,
        productName: product.name,
        quantity: 0,
        productSlotId: productSlotId,
        stock: 0,
        isChecked: true
      });
      this.filteredProductSlotCss = [...this.allProductSlotCss];
      this.sortProductSlotState = { field: 'isChecked', direction: 'desc' };

      setTimeout(() => {
        const sortedList = this.productSlotTable.sortData();
        const productIndex = sortedList.findIndex(ps => ps.kardexEntityId === kardexEntityId && ps.productSlotId === productSlotId);
        setTimeout(() => {
          this.goToScrollByProductId(productIndex);
        }, 300);
      }, 300);

    }
  }

  goToScrollByProductId(productIndex: number) {
    const target = document.getElementById('productSlotTable-table-row-' + productIndex);
    const deltaTarget = document.getElementById('productSlotTable-table-row-' + 0);
    if (target) {
      const delta = target.offsetTop - (deltaTarget?.offsetTop ?? 0);

      this.ionContent.scrollToPoint(0, delta, 400); // 400ms animación

      // Añadir clase para destacar
      target.classList.add('border-pulse-effect');

      setTimeout(() => {
        // Restablecer color de fondo
        target.classList.remove('border-pulse-effect');
      }, 3000);
    }
  }

  goToNewMovement() {

    this.initializeProductSlot();

    const now = new Date();
    this.movementDate = {
      year: now.getFullYear(),
      month: now.getMonth() + 1, // los meses van de 0 a 11
      day: now.getDate()
    };

    this.kardexMovementSelected = {
      id: new Date().getTime(),
      createdBy: this.currentEmployee.id,
      kardexEntries: [],
      movementDate: formatDate(this.movementDate),
      movementType: "ENTRADA",
      totalQuantity: 0,
      totalPrice: 0,
      comment: ''
    }

    this.providerSelected = undefined;
    this.providerNameSelected = '';

    this.counter = 2;
  }

  onProviderSuggestionChange(suggestion: string | any) {
    this.providerSelected = this.providers?.find(p => p.name === suggestion);
    this.providerNameSelected = suggestion;
  }

  onHideSuggestions() {
    if (this.providerSelected) {
      this.providerNameSelected = '';
    }
  }

}
