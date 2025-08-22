import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { camera, folderOpen, closeCircle } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { SafeUrl } from '@angular/platform-browser';
import { IonicModule, ModalController } from '@ionic/angular';
import { animImageSlider, Category, DialogService, Product, ProductPriceCategory, SalesApiService, ScreenSize, ScreenSizeService } from '@app/core';
import { SubcategorySelectComponent } from '../subcategory-select/subcategory-select.component';

@Component({
  selector: 'app-new-product',
  templateUrl: './new-product.component.html',
  styleUrls: ['./new-product.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, SubcategorySelectComponent],
  animations: [animImageSlider]
})
export class NewProductComponent implements OnInit {

  @Input() product?: Product;
  @Input() categorySelected!: Category;
  @Input() priceCategory!: ProductPriceCategory;
  @Input() modifyCategory: boolean = true;

  counter = 1;
  isFree = false;
  productId: number = Date.now();

  title: string = 'Modificar nuevo producto';
  productForm!: FormGroup;
  selectedFile: File | null = null;
  imageUrl: SafeUrl | null = null;
  salePriceForProduct: boolean = true;
  allCategories: Category[] = [];
  isSmallScreen = false;
  showWarning: { [key: string]: string } = {};

  constructor(
    private readonly modalController: ModalController,
    private readonly formBuilder: FormBuilder,
    private readonly salesApiService: SalesApiService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly dialogService: DialogService,
  ) {

    addIcons({ camera, folderOpen, closeCircle }); // Add icons to be used
  }

  ngOnInit() {

    const priceCategory = this.priceCategory;

    if (this.modifyCategory) {
      this.productForm = this.formBuilder.group({
        name: [this.product?.name || '', Validators.required],
        description: [this.product?.description || ''],
        offerCode: [this.product?.offerCode || ''],
        categoryName: [priceCategory?.category?.name || null, Validators.required],
        unitPrice: [{ value: priceCategory?.unitPrice ?? '', disabled: !this.salePriceForProduct }, Validators.min(0)],
        isFree: [priceCategory?.unitPrice === 0 || true]
      });
    } else {
      this.productForm = this.formBuilder.group({
        name: [this.product?.name || '', Validators.required],
        description: [this.product?.description || ''],
        offerCode: [this.product?.offerCode || '']
      });
    }

    if (this.product) {
      this.productId = this.product.id;
      this.title = 'Editar producto';
      this.salePriceForProduct = !!priceCategory?.unitPrice;
    }

    if (this.salePriceForProduct) {
      this.productForm.get('unitPrice')?.setValidators([Validators.required, Validators.min(0)]);
    }
    this.initializeCategories();
    this.initializeScreenSize();
  }

  initializeCategories() {
    this.salesApiService.getCategories().then((categories) => {
      this.allCategories = categories;
    });
  }

  initializeScreenSize() {
    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.isSmallScreen;
    });
    this.screenSizeService.checkScreenSize();
  }

  goToTab(counter: number) {
    this.counter = counter;
  }

  async onSubmit() {

    if (this.productForm.valid && (!this.modifyCategory || this.modifyCategory && this.categorySelected)) {

      const productId = this.productId;
      const name = this.productForm.get('name')?.value;
      const offerCode = this.productForm.get('offerCode')?.value;
      const description = this.productForm.get('description')?.value;

      const product: Product = {
        id: productId,
        name: name,
        description: description,
        offerCode: offerCode
      };

      if (this.modifyCategory) {
        const categoryId = this.categorySelected.id;
        const unitPrice = this.productForm.get('unitPrice')?.value;
        product.priceCategories = [{
          categoryId: categoryId,
          productId: productId,
          unitPrice: unitPrice
        }]
      }

      this.salesApiService.saveProducts([product]).then((result) => {
        if (result['saveProduct-' + productId]) {
          const response = result['saveProduct-' + productId];
          const saveResponse = response['insert'] || response['update'];
          product.id = Number(saveResponse.productId);
          this.dialogService.showMessageSuccess('Producto guardado correctamente')
          this.modalController.dismiss(product);
        }

      }).catch((e) => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });
    }
  }

  getCategoryPath(category: Category): Category[] {
    const path: Category[] = [];
    let current: Category | undefined = category;
    while (current) {
      path.unshift(current);
      current = current.parentCategory;
    }
    return path;
  }

  onSubcategorySelected(category: Category) {
    this.categorySelected = category;
    this.productForm.get('categoryName')?.setValue(category.name);
    this.goToTab(1);
    this.showWarning['category'] = 'Categoría padre relacionada: ' + category.name;
    setTimeout(() => {
      delete this.showWarning['category'];
    }, 2000);
  }

  toggleSalePriceForProduct() {
    this.salePriceForProduct = !this.salePriceForProduct;

    const unitPriceControl = this.productForm.get('unitPrice');
    if (!unitPriceControl) return;

    if (!this.salePriceForProduct) {
      unitPriceControl.setValue(null);
      unitPriceControl.setValidators([Validators.min(0)]);
    } else {
      unitPriceControl.setValidators([Validators.required, Validators.min(0)]);
    }

    unitPriceControl.updateValueAndValidity();
  }

  onKeydownCategory(event: KeyboardEvent) {

    const ignoredKeys = ['Tab'];

    if (!ignoredKeys.includes(event.key)) {
      event.preventDefault();
      this.goToTab(2);
    }
  }

  closeModal() {
    this.modalController.dismiss();
  }

}