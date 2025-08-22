import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular';
import { animImageSlider, ApiService, DialogService, Process, Product, SalesApiService } from '@app/core';

export interface ItemsCss {
  name: string;
  offerCode?: string;
  type?: 'product' | 'service';
  product?: Product;
  service?: Process;
  unitPrice?: number;
}

@Component({
  selector: 'app-list-product-select',
  templateUrl: './list-product-select.component.html',
  styleUrls: ['./list-product-select.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule
  ],
  animations: [animImageSlider]
})
export class ListProductSelectComponent implements OnInit {

  @Input() title: string = 'Selecciona el producto y el precio';
  @Input() excludeProducts: Product[] = [];
  @Input() excludeServices: Process[] = [];

  searchTerm: string = '';
  itemsCss: ItemsCss[] = []; // Lista original
  filteredItemsCss: ItemsCss[] = []; // Lista filtrada
  
  constructor(
    private readonly modalController: ModalController,
    private readonly apiService: ApiService,
    private readonly salesApiService: SalesApiService,
    private readonly dialogService: DialogService
  ) {
  }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {

    // Obtener productos y servicios desde el API
    const productList = await this.salesApiService.getProducts().catch(e => this.dialogService.showMessageError(JSON.stringify(e)));
    if (!productList) return;
    const excludeIds = this.excludeProducts.map(p => p.id);
    const filteredProducts = productList.filter(p => !excludeIds.includes(p.id));


    const responseProcess = await this.apiService.getProcessList().catch(e => this.dialogService.showMessageError(JSON.stringify(e)));
    if (!responseProcess) return;
    const servicesList = responseProcess.processList;
    const excludeServicesIds = this.excludeServices.map(s => s.id);
    const filteredServices = servicesList.filter(s => !excludeServicesIds.includes(s.id));

    this.itemsCss = [
      ...filteredProducts.map(product => ({
        name: product.name,
        offerCode: product.offerCode,
        type: 'product' as const,
        product: product,
        service: undefined,
        unitPrice: 0
      })),
      ...filteredServices.map(service => ({
        name: service.name,
        offerCode: service.offerCode,
        type: 'service' as const,
        product: undefined,
        service: service,
        unitPrice: 0
      }))
    ];

    this.filteredItemsCss = [...this.itemsCss];

  }

  onAccept() {
    const selectedItems = this.itemsCss.filter(i=>i.unitPrice && i.unitPrice > 0)
    this.modalController.dismiss(selectedItems);
  }

  filterProducts() {
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredItemsCss = this.itemsCss.filter(item => {
      return item?.name.toLowerCase().includes(term)
        || item?.offerCode?.toLowerCase().includes(term);
    });
    console.log('Filtered products:', this.filteredItemsCss);
  }

  isValidatePrice(): boolean {
    return this.itemsCss.some(item => item.unitPrice && item.unitPrice > 0);
  }

  onClose() {
    this.modalController.dismiss();
  }

}