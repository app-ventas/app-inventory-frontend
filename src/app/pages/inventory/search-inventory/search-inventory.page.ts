import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { animImageSlider, DialogService, Employee, formatDate, KardexMovement, ProductSlot, SalesApiService, ScreenSize, ScreenSizeService, StorageService } from '@app/core';
import { SortHeader, SortTableComponent } from '@app/core/components';
import { SortState } from '@app/pages/client-list/client-list.page';
import { IonicModule } from '@ionic/angular';
import { NgbDatepickerModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-search-inventory',
  templateUrl: './search-inventory.page.html',
  styleUrls: ['./search-inventory.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, NgbDatepickerModule, SortTableComponent],
  animations: [animImageSlider]
})
export class SearchInventoryPage {

  @ViewChild('productSlotTable') productSlotTable!: SortTableComponent;

  searchQuery: string = '';
  currentEmployee !: Employee;
  isSmallScreen = false;

  allProductSplots: ProductSlot[] = [];
  filteredProductSplots: ProductSlot[] = [];
  sortState: SortState = { field: 'product.name', direction: 'asc' };
  sortHeaders: SortHeader[] = [
    {
      key: "product.name", label: "Producto", size: "26", align:"left", type: "label",
      descriptionFn: (row: ProductSlot) =>
        `Código: ${row.product?.offerCode || ''}`,
      commentHtmlFn: (row: ProductSlot) => {
        const parts: string[] = [];
        if (row.expirationDate && formatDate(row.expirationDate).length > 0) {
          parts.push(`<p>Fecha de Exp.: ${formatDate(row.expirationDate)}</p>`);
        }
        if (row.locationId && row.location) {
          parts.push(`<p>Local: ${row.location?.name}</p>`);
        }
        if (row.priority) {
          parts.push(`<p>Prioridad: ${row.priority}</p>`);
        }
        return parts.join("");
      }
    },
    { key: "initialQuantity", label: "Cantidad Inicial", size: "25"},
    { key: "stock", label: "Cantidad Stock", size: "25" },
    //  🔄 movimiento
    {
      key: "", label: "Movimientos", size: "12",
      type: "button", icon: "swap-horizontal-outline", textButton: "",
      clickFn: (row: ProductSlot, index) => {
        this.counter = 2;
      }
    },
    // ⚠️ alarma
    {
      key: "", label: "Alarmas", size: "12",
      type: "button", icon: "alert-circle-outline", textButton: "",
      clickFn: (row: ProductSlot, index) => {
        this.presenterChangeMinStock(row);
      }
    },
  ];


  counter: number = 1;
  kardexMovementList: KardexMovement | undefined;

  constructor(
    readonly salesApiService: SalesApiService,
    readonly dialogService: DialogService,
    readonly screenSizeService: ScreenSizeService,
    readonly storageService: StorageService
  ) { }

  ionViewWillEnter() {
    this.initialize();
    this.initializeScreenSize();
  }

  async initialize() {
    this.counter = 1;
    this.searchQuery = '';
    this.allProductSplots = [];
    this.filteredProductSplots = [];
    this.sortState = { field: 'product.name', direction: 'asc' };

    this.storageService.getUserAuth().then((userAuth) => {
      if (userAuth?.employee)
        this.currentEmployee = userAuth.employee;
    })

    this.salesApiService.getProducts().then(products => {
      if (products) {

        this.allProductSplots = [];
        let i = 0;
        for (let product of products) {
          if (product.productSlots && product.productSlots.length > 0) {
            for (let productSlot of product.productSlots) {
              this.allProductSplots.push({
                ...productSlot,
                product: product
              });
            }
          }
        }

        this.filteredProductSplots = [...this.allProductSplots];
        setTimeout(() => {
          this.productSlotTable.sortData();
        });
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

  onSearchChange(event: any) {
    const query = event.detail.value.toLowerCase();
    this.searchQuery = query;
    if (!query) {
      this.filteredProductSplots = [...this.allProductSplots];
      return;
    }
    this.filteredProductSplots = this.allProductSplots.filter(
      pSlot => pSlot.product?.name.toLowerCase().includes(query) ||
        pSlot.product?.offerCode?.toLowerCase().includes(query)
    );
  }

  async presenterChangeMinStock(productSlot: ProductSlot) {
    const alert = await this.dialogService.showInputAlert({
      header: `Stock mínimo de ${productSlot.product?.name || 'Producto'}`,
      inputs: [
        {
          name: 'minStock',
          type: 'number',
          value: productSlot.minStock || 0,
          min: 0,
          placeholder: 'Ingrese el stock mínimo'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: (data) => {
            const newMinStock = parseInt(data.minStock, 10);

            if (!isNaN(newMinStock) && newMinStock >= 0) {
              productSlot.minStock = newMinStock;
            } else {
              console.warn('Valor inválido de stock mínimo');
            }
          }
        }
      ]
    });

    
      await alert.present();

  }

}
