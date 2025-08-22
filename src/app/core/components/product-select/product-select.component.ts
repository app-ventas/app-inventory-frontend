import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { durationOptions, getReadableDuration, reminderOptions } from '@app/core/models/agenda-param';
import { Product } from '@app/core/models/sales/product';
import { Step } from '@app/core/models/step';
import { ApiService, DialogService, SalesApiService } from '@app/core/services';
import { AgendaData } from '@app/core/services/agenda.services/agenda.service';
import { IonicModule, ModalController } from '@ionic/angular';
import { IonPopover } from '@ionic/angular/common';


@Component({
  selector: 'app-product-select',
  templateUrl: './product-select.component.html',
  styleUrls: ['./product-select.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class ProductSelectComponent implements OnInit {

  @ViewChild('popoverTemplates') popoverTemplates: IonPopover | undefined;
  @Input() header: string = '';
  @Input() subHeader: string = '';

  searchTerm: string = '';
  products: Product[] = []; // Lista original
  filteredProducts: Product[] = []; // Lista filtrada

  constructor(
    private readonly modalController: ModalController,
    private readonly dialogService: DialogService,
    private readonly salesApiService: SalesApiService) { }

  ngOnInit() {
    this.salesApiService.getProducts().then((products) => {
      this.products = products;
      this.products.sort((a, b) => a.name.localeCompare(b.name));
      this.filteredProducts = [...this.products];
    });

  }

  onSelectProduct(productSelected: Product) {
    this.modalController.dismiss(productSelected);
  }

  filterProducts() {
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredProducts = this.products.filter(item => {
      return item?.name.toLowerCase().includes(term)
        || item?.offerCode?.toLowerCase().includes(term);
    });
  }

  closeModal() {
    this.modalController.dismiss();
  }

}
