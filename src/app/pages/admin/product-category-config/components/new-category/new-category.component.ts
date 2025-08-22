import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { animImageSlider, Category, DialogService, SalesApiService, ScreenSize, ScreenSizeService } from '@app/core';
import { IonicModule, ModalController } from '@ionic/angular';
import { SubcategorySelectComponent } from '../subcategory-select/subcategory-select.component';
import moment = require('moment');

export interface CategorySalePrice {
  price: number;
  effectiveDate?: string;
}

@Component({
  selector: 'app-new-category',
  templateUrl: './new-category.component.html',
  styleUrls: ['./new-category.component.scss'],
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, SubcategorySelectComponent],
  animations: [animImageSlider]
})
export class NewCategoryComponent implements OnInit, AfterViewInit {

  @Input() title = 'Nueva Categoría';
  @Input() category?: Category; // Para editar
  @Input() parentSelected?: Category;
  @Input() changeParentCategory = true;
  @Output() cancel = new EventEmitter<void>();

  @ViewChild('inputRef', { read: ElementRef }) inputRef!: ElementRef;
  @ViewChild('firstFocusable', { read: ElementRef }) firstFocusable!: ElementRef;

  showWarning: { [key: string]: string } = {};

  allCategories: Category[] = []; // Para seleccionar padre
  categoryForm!: FormGroup;
  counter: number = 1;
  salePriceForCategory: boolean = false;

  isSmallScreen: boolean = false;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly saleApiService: SalesApiService,
    private readonly dialogService: DialogService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly modalController: ModalController
  ) { }

  ngOnInit() {

    const salePrice = this.category?.salePrice;

    const currentDate = new Date().toISOString();

    this.categoryForm = this.formBuilder.group({
      name: [this.category?.name || '', Validators.required],
      description: [this.category?.description || ''],
      offerCode: [this.category?.offerCode || ''],
      parentCategoryName: [this.parentSelected?.name || null],
      saleCost: [salePrice?.saleCost || null],
      startDate: [salePrice?.startDate || currentDate, Validators.required],
      endDate: [salePrice?.endDate || ''],
      isFree: [(!salePrice?.saleCost || salePrice?.saleCost === 0) || true]
    });

    if (this.category) {
      this.title = 'Editar Categoría';
      if (salePrice && salePrice.saleCost > 0) {
        this.salePriceForCategory = true;
        this.categoryForm.get('saleCost')?.setValidators([Validators.required, Validators.min(0)]);
      }
    }

    this.initialize();
  }

  ngAfterViewInit() {

    this.firstFocusable.nativeElement.focus();

    const inputEl = this.inputRef.nativeElement;
    const shadowRoot = inputEl.shadowRoot;
    const labelWrapper = shadowRoot?.querySelector('label.input-wrapper .label-text-wrapper');
    if (labelWrapper) {
      labelWrapper.addEventListener('click', () => {
        this.toggleSalePriceForCategory();
      });
    }
  }

  initialize() {
    this.saleApiService.getCategories().then(categories => {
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

  goToTab(index: number) {
    if (this.changeParentCategory) {
      this.counter = index;
    }
  }

  onSubcategorySelected(category: Category) {
    this.parentSelected = category;

    this.categoryForm.get('parentCategoryName')?.setValue(category.name);
    this.showWarning['parentCategory'] = 'Categoría padre relacionada: ' + category.name;
    setTimeout(() => {
      delete this.showWarning['parentCategory'];
    }, 2000);
    this.counter = 1;
  }

  submit() {

    if (this.categoryForm.invalid) return;

    const form = this.categoryForm.value;
    const categoryId = this.category?.id || new Date().getTime(); // Generar ID único
    const salePriceId = new Date().getTime() + 1; // Generar ID único

    const newCat: Category = {
      id: categoryId,
      name: form.name,
      description: form.description,
      offerCode: form.offerCode,
      parentCategoryId: this.parentSelected?.id,
      salePrice: {
        saleCost: form.saleCost,
        startDate: form.startDate,
        endDate: form.endDate,
        categoryId: categoryId,
        id: salePriceId
      }
    };

    let error: any = false;
    this.saleApiService.saveCategories([newCat]).then((result) => {
      if (result['saveCategory-' + newCat.id]) {
        const response = result['saveCategory-' + newCat.id];
        const saveResponse = response['insert'] || response['update'];
        newCat.id = Number(saveResponse['categoryId']);
        this.dialogService.showMessageSuccess('Categoría guardada con éxito');
        this.modalController.dismiss(newCat);
      } else {
        error = 'Error al guardar la categoría';
      }
    }).catch((e) => {
      error = e;
    });

    if (error) {
      this.dialogService.showMessageError(JSON.stringify(error));
    }
  }

  cleanCategoryParent(event: Event) {
    event.stopPropagation();
    if (this.parentSelected) {
      this.parentSelected = undefined;
      this.categoryForm.get('categoryName')?.setValue(null);
      this.showWarning['parentCategory'] = 'Categoría padre eliminada';
      setTimeout(() => {
        delete this.showWarning['parentCategory'];
      }, 2000);
    }
  }

  cleanEndDate(event: Event) {
    const control = this.categoryForm.get('endDate');
    if (control) {
      control.setValue(null); // limpia el valor
      control.markAsTouched(); // para activar validaciones si las hay
      control.updateValueAndValidity(); // por si hay validaciones
    }
  }

  changeStartDateTransaction(event: any) {
    const datetimeEl = event.target;
    if (datetimeEl) {
      this.categoryForm.get('startDate')?.setValue(datetimeEl.value);
      const modal = datetimeEl.parentNode.parentElement;
      if (modal) {
        modal.dismiss();
      }
    }
  }

  changeEndDateTransaction(event: any) {
    const datetimeEl = event.target;
    if (datetimeEl) {
      this.categoryForm.get('endDate')?.setValue(datetimeEl.value);
      const modal = datetimeEl.parentNode.parentElement;
      if (modal) {
        modal.dismiss();
      }
    }
  }

  toggleSalePriceForCategory() {
    this.salePriceForCategory = !this.salePriceForCategory;
    if (!this.salePriceForCategory) {
      this.categoryForm.get('saleCost')?.setValue(null);
      this.categoryForm.get('saleCost')?.setValidators([Validators.min(0)]);
    }
    else {
      this.categoryForm.get('saleCost')?.setValidators([Validators.required, Validators.min(0)]);
    }

    this.categoryForm.get('saleCost')?.updateValueAndValidity();
  }

  closeModal() {
    this.modalController.dismiss();
  }
}