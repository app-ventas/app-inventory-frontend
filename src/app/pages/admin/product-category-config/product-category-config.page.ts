import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Category, CategoryTreeComponent, CurrencyFormatPipe, DialogService, numberToCurrency, Process, Product, ProductPriceCategory, RedirectService, ScreenSize, ScreenSizeService } from '@app/core';
import { SalesApiService } from '@app/core/services/api.services/sales.api.services';
import { IonContent, IonicModule } from '@ionic/angular';
import { NewCategoryComponent } from './components/new-category/new-category.component';
import { NewProductComponent } from './components/new-product/new-product.component';
import { ItemsCss, ListProductSelectComponent } from './components/list-product-select/list-product-select.component';
import tippy from 'tippy.js';

@Component({
  selector: 'app-product-category-config',
  templateUrl: './product-category-config.page.html',
  styleUrls: ['./product-category-config.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    CategoryTreeComponent, CurrencyFormatPipe
  ]
})
export class ProductCategoryConfigPage implements OnInit {

  @ViewChild('scrollContainer', { static: false }) content!: IonContent;
  @ViewChild(CategoryTreeComponent) categoryTreeComponent!: CategoryTreeComponent;

  products: Product[] = [];
  categories: Category[] = [];
  isLandscape!: boolean;
  productSelected?: Product;
  categorySelected?: Category;
  serviceSelected?: Process;

  expandedCategory = true;
  expandedProduct = true;
  searchTerm = '';
  isSmallScreen : boolean = false;

  constructor(
    private readonly dialogService: DialogService,
    private readonly salesApiService: SalesApiService,
    private readonly screenSizeService: ScreenSizeService,
    private readonly redirectService: RedirectService,

  ) { }

  ngOnInit() {
    this.initializeScreenSize();
  }

  ionViewWillEnter() {

    this.isLandscape = this.screenSizeService.isLandscape;
    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isLandscape = screenSize.isLandscape;
    });
    this.initialize();
  }

  async initialize() {

    const categories = await this.salesApiService.getCategories().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (categories) {
      this.categories = categories;
    }

    const products = await this.salesApiService.getProducts().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (products) {
      this.products = products;
    }
  }
  
  initializeScreenSize() {
    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.isSmallScreen;
    });
    this.screenSizeService.checkScreenSize();
  }

  onProductClicked(product: Product) {
    this.dialogService.showMessageSuccess(`Producto seleccionado: ${product.name}`);
  }

  async onNewCategory() {

    const modal = await this.dialogService.showModal({
      component: NewCategoryComponent,
      componentProps: {
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium-3'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      const category = data as Category;
      this.dialogService.showMessageSuccess('Categoría creada correctamente');
      await this.initialize();
      const event = new Event('toggle');
      const selCat = category.parentCategory || category;
      this.categoryTreeComponent.toggleNode(event, selCat);
      this.categoryTreeComponent.goToScroll(category.id);
      this.onSelectCategory(data);
    }
  }

  async onEditCategory(category: Category) {

    const modal = await this.dialogService.showModal({
      component: NewCategoryComponent,
      componentProps: {
        category: category,
        parentSelected: category.parentCategory
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium-2'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      this.dialogService.showMessageSuccess('Categoría actualizada correctamente');
      await this.initialize();
      const isExpanded = this.categoryTreeComponent.isExpanded(data.id);
      if (isExpanded) {
        this.categoryTreeComponent.goToScroll(data.id);
        const event = new Event('toggle');
        this.categoryTreeComponent.toggleNode(event, category);
      }
      this.categoryTreeComponent.goToScroll(category.id);
    }
  }

  async onNewProduct() {

    const modal = await this.dialogService.showModal({
      component: NewProductComponent,
      componentProps: {
        title: 'Agregar nuevo producto',
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      const product = data as Product;
      this.dialogService.showMessageSuccess('Producto creado correctamente');
      await this.initialize();
      const priceCategories = product.priceCategories && product.priceCategories.length > 0 ? product.priceCategories[0] : undefined;
      const isExpanded = priceCategories ? this.categoryTreeComponent.isExpanded(priceCategories.categoryId) : false;
      if (!isExpanded && priceCategories?.category) {
        const event = new Event('toggle');
        this.categoryTreeComponent.toggleNode(event, priceCategories.category);
        this.categoryTreeComponent.goToScroll(priceCategories.categoryId);
      }

      this.onSelectProduct(data);
    }
  }

  async onEditProduct(product: Product, priceCategory: ProductPriceCategory | undefined) {

    const modifyCategory = !!priceCategory;

    const modal = await this.dialogService.showModal({
      component: NewProductComponent,
      componentProps: {
        product: product,
        priceCategory: priceCategory,
        modifyCategory: modifyCategory,
        categorySelected: priceCategory ? priceCategory.category : undefined
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium-2'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      product.name = data.name;
      product.description = data.description;
      product.offerCode = data.offerCode;
      
      this.dialogService.showMessageSuccess('Producto actualizado correctamente');
      await this.initialize();
      const priceCategories = product.priceCategories && product.priceCategories.length > 0 ? product.priceCategories[0] : undefined;
      const isExpanded = priceCategories ? this.categoryTreeComponent.isExpanded(priceCategories.categoryId) : false;
      if (!isExpanded && priceCategories?.category) {
        const event = new Event('toggle');
        this.categoryTreeComponent.toggleNode(event, priceCategories.category);
        this.categoryTreeComponent.goToScroll(priceCategories.categoryId);
      }
    }
  }

  async onEditService(service: Process) {
    this.redirectService.redirectTo('admin/process-edit', { processId: service.id });
  }

  onSelectCategory(category: Category) {
    this.categorySelected = category;
    this.serviceSelected = undefined;
    this.productSelected = undefined;
    this.expandedProduct = true
    this.expandedCategory = true;
    this.scrollToTop();
    this.initializeToolTip();

  }

  onSelectProduct(product: Product) {
    this.productSelected = this.products.find(p => p.id == product.id);
    this.categorySelected = undefined;
    this.serviceSelected = undefined;
    this.expandedCategory = true;
    this.scrollToTop();
    this.initializeToolTip();
  }

  onSelectService(service: Process) {
    this.serviceSelected = service;
    this.categorySelected = undefined;
    this.productSelected = undefined;
    this.expandedCategory = true;
    this.scrollToTop();
    this.initializeToolTip();
  }

  categoryPrice(category: Category) {
    if (category.salePrice) {
      return numberToCurrency(category.salePrice.saleCost);
    }
    return '';
  }

  productPrice(category: Category, product: Product) {
    if (this.categoryPrice(category) == '' && product.priceCategories) {
      const price = product.priceCategories.find(pc => pc.categoryId === category.id)?.unitPrice;
      return numberToCurrency(price);
    }
    return '';
  }

  getProductPrice(category: Category, product: Product) {
    if (product.priceCategories) {
      return product.priceCategories.find(pc => pc.categoryId === category.id);
    }
    return undefined;
  }

  servicesPrice(category: Category, service: Process) {
    if (this.categoryPrice(category) == '' && service.servicesPriceCategory) {
      return numberToCurrency(service.servicesPriceCategory.unitPrice);
    }
    return '';
  }

  async onAddProductOnCategory(categorySelected: Category) {

    const modal = await this.dialogService.showModal({
      component: ListProductSelectComponent,
      componentProps: {
        title: 'Agregar producto a la categoría',
        excludeProducts: categorySelected.products,
        excludeServices: categorySelected.services,
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      const items: ItemsCss[] = data as ItemsCss[];
      const priceCategories = items.filter(item => item.type === 'product' && item.product)
        .map(item => ({
          productId: item.product ? item.product.id : 0,
          categoryId: categorySelected.id,
          unitPrice: item.unitPrice
        }));

      const response = await this.salesApiService.saveProductCategory(priceCategories, 'A').catch(e => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });
      if (response) {
        if (items.length == 1) {
          if (items[0].type === 'product') {
            this.dialogService.showMessageSuccess('Producto adicionado correctamente a la categoría');
          }
          else if (items[0].type === 'service') {
            this.dialogService.showMessageSuccess('Servicio adicionado correctamente a la categoría');
          }
        }
        else if (items.length > 1) {
          this.dialogService.showMessageSuccess('Productos adicionados correctamente a la categoría');
        }

        await this.initialize();
        categorySelected.products = categorySelected.products || [];
        categorySelected.services = categorySelected.services || [];

        for (let item of items) {
          const product = item.product!;
          const transformedPrices = {
            categoryId: Number(categorySelected.id),
            category: categorySelected,
            productId: Number(item.product!.id),
            unitPrice: Number(item.unitPrice)
          };
          product.priceCategories = product.priceCategories || [];
          product.priceCategories.push(transformedPrices);
          categorySelected.products.push(product);
        }

        categorySelected.services.push(...items.filter(i => i.type === 'service').map(i => i.service!));
      }
    }
  }

  async onAddCategoryOnCategory(categorySelected: Category) {

    const modal = await this.dialogService.showModal({
      component: NewCategoryComponent,
      componentProps: {
        title: 'Agregar subcategoría a la categoría',
        parentSelected: categorySelected,
        changeParentCategory: false
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium-2'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      this.dialogService.showMessageSuccess('Subcategoría creada correctamente');
      this.initialize();
      categorySelected.subcategories = categorySelected.subcategories || [];
      categorySelected.subcategories.push(data as Category);
      const isExpanded = this.categoryTreeComponent.isExpanded(categorySelected.id);
      if (!isExpanded) {
        const event = new Event('toggle');
        this.categoryTreeComponent.toggleNode(event, categorySelected);
      }
      this.categoryTreeComponent.goToScroll(categorySelected.id);
    }
  }

  async onAddCategoryOnProduct(productSelected: Product) {

    const modal = await this.dialogService.showModal({
      component: NewProductComponent,
      componentProps: {
        title: 'Agregar categoría al producto',
        product: productSelected
      },
      backdropDismiss: false,
      keyboardClose: false,
      cssClass: 'dialog-size-medium'
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      const product = data as Product;
      this.dialogService.showMessageSuccess(`Categoría adicionada correctamente al producto ${product.name}`);
      this.initialize();
    }
  }

  async presenterDeleteProductInCategory(categorySelected: Category, product: Product) {
    
    let unitPrice = this.productPrice(categorySelected, product);
 
    const alert = await this.dialogService.showAlert({
      header: `¿Seguro que deseas borrar el producto "${product.name}" de la categoría?`,
      subHeader: '',
      message: unitPrice.length > 0 ? `Costo del producto es ${unitPrice}` : '',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Borrar producto',
          cssClass: 'alert-delete-confirm',
          handler: () => {
            this.deleteProductInCategory(categorySelected, product);
          },
        },
      ],
    });

    await alert.present();
  }

  async presenterDeleteServiceInCategory(categorySelected: Category, service: Process) {
    let unitPrice = service.servicesPriceCategory?.unitPrice ?? '0';
    unitPrice = numberToCurrency(unitPrice);

    const alert = await this.dialogService.showAlert({
      header: `¿Seguro que deseas borrar el servicio "${service.name}" de la categoría?`,
      subHeader: '',
      message: `Costo del servicio es ${unitPrice}`,
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => {

          },
        },
        {
          text: 'Borrar producto',
          cssClass: 'alert-delete-confirm',
          handler: () => {
            this.deleteServiceInCategory(categorySelected, service);
          },
        },
      ],
    });

    await alert.present();
  }

  async deleteProductInCategory(category: Category, product: Product) {
    const priceCategory = { productId: product.id, categoryId: category.id };
    const response = await this.salesApiService.saveProductCategory([priceCategory], 'B').catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    })
    if (response) {
      this.dialogService.showMessageSuccess('Producto eliminado correctamente');
    }
  }

  async deleteServiceInCategory(category: Category, service: Process) {
    const response = await this.salesApiService.saveServicesCategory([service], category, 'B').catch(e => {
      this.dialogService.showMessageError(JSON.stringify(e));
    })
    if (response) {
      this.dialogService.showMessageSuccess('Servicio eliminado correctamente');
    }
  }

  initializeToolTip() {
    const tooltips = [
      //{ selector: '#new-category-button', content: 'Nueva categoría' },
      //{ selector: '#new-product-button', content: 'Nuevo producto' },
      { selector: '#edit-category-button', content: 'Editar categoría' },
      { selector: '#edit-product-button', content: 'Editar producto' },
      { selector: '#edit-product-button-2', content: 'Editar producto' },
      { selector: '#edit-product-button-3', content: 'Editar producto' },
      { selector: '#edit-service-button', content: 'Editar servicio' },
      { selector: '#remove-category-button', content: 'Remover categoría' },
      { selector: '#remove-product-button', content: 'Remover producto' },
      { selector: '#remove-service-button', content: 'Remover servicio' },
      { selector: '#add-category-product-button', content: 'Agregar categoría a producto' },
      { selector: '#add-product-category-button', content: 'Agregar producto a categoría' },
      { selector: '#add-subcategory-button', content: 'Agregar subcategoría a categoría' },
    ];

    tooltips.forEach(({ selector, content }) => {
      setTimeout(() => {
        const element = document.querySelector(selector) as HTMLElement;

        if (element && !element.hasAttribute('data-tooltip-initialized')) {
          tippy(element, {
            content,
            placement: 'top',
            animation: 'scale',
            duration: [150, 0]
          });

          // Marcar como inicializado
          element.setAttribute('data-tooltip-initialized', 'true');
        }

      }, 100);
    });

  }

  scrollToTop() {
    this.content.scrollToTop(500); // 500ms de animación
  }
}