import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { animImageSlider, ApiService, Category, Client, CurrencyFormatPipe, DialogService, EmployeeShift, PaymentMethod, Process, Product, Sale, SaleDetail, SalePaymentMethod, ScreenSize, ScreenSizeService, StorageService, UserAuth } from '@app/core';
import { SalesApiService } from '@app/core/services/api.services/sales.api.services';
import { IonicModule } from '@ionic/angular';
import { ShiftModalComponent } from './components/shift-modal/shift-modal.component';
import { DeliveryInfo } from '@app/core/models/delivery-info';
import { InputPaymentMethodComponent } from './components/input-payment-method/input-payment-method.component';
import { format, toZonedTime } from 'date-fns-tz';
import { InputDiscountModalComponent } from './components/input-payment-method copy/input-discount-modal.component';

interface ProductCategoryDetailSaleCss {
  type: 'product' | 'category' | 'service';
  name: string;
  offerCode: string;
  categoryParentName: string;
  id: number;
  unitPrice: number;
  category?: Category;
  product?: Product;
  service?: Process;
}

@Component({
  selector: 'app-sales',
  templateUrl: './sales.page.html',
  styleUrls: ['./sales.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, CurrencyFormatPipe],
  animations: [animImageSlider]
})
export class SalesPage {

  activeEmployeeShift?: EmployeeShift;

  clientSelected: Client | undefined;
  dateSale !: string;
  isSmallScreen = false;
  filteredClients: Client[] = [];
  filteredClientsOri: Client[] = [];
  saleDetailList: SaleDetail[] = [];
  filterName: string = '';
  filterNumber: string = '';
  counter = 1;
  searchProduct = false;
  focusedIndex: number = -1;
  isProductInputFocused: boolean = false;
  keyboardListenerFn: any;
  hasDelivery: boolean = false;
  deliveryCost: number = 0;
  deliveryInfo: DeliveryInfo | undefined;
  salePaymentMethods: SalePaymentMethod[] = [];
  deliveryAddress = '';

  searchProductName = '';
  newQuantity = 1;

  categories!: Category[];
  productPriceList: ProductCategoryDetailSaleCss[] = [];
  productPriceListFiltered: ProductCategoryDetailSaleCss[] = [];

  paymentMethods: PaymentMethod[] = [];
  discountAmount: number | undefined = undefined;
  discountPercentage: number | undefined = 0;
  discountComment: string | undefined = undefined;

  constructor(
    private readonly dialogService: DialogService,
    private readonly apiService: ApiService,
    private readonly salesApiService: SalesApiService,
    private readonly storgeService: StorageService,
    private readonly screenSizeService: ScreenSizeService
  ) { }

  ionViewWillEnter() {
    this.initialize();
    this.registerKeyboardEvents();
    this.initializeScreenSize();
  }

  async initialize() {

    this.hasDelivery = false;
    this.deliveryCost = 0;
    this.counter = 1;
    this.discountAmount = 0;
    this.saleDetailList = [];
    this.clientSelected = undefined;

    this.discountAmount = undefined;
    this.discountPercentage = 0;
    this.discountComment = undefined;

    this.dateSale = this.getDateSale();

    const userAuth = await this.storgeService.getUserAuth();
    if (userAuth?.activeEmployeeShift) {
      this.activeEmployeeShift = userAuth.activeEmployeeShift;
    }

    this.initializeClients();
    this.initializeProducts();
    this.initializePaymentMethods();
  }

  initializeScreenSize() {

    this.isSmallScreen = window.innerWidth < 680;

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.innerWidth < 680;
    });
  }

  async initializeProducts() {
    const categoryList = await this.salesApiService.getCategories().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (categoryList) {
      this.categories = categoryList;
      const { allProductsPrice } = this.extractItemsFromCategories(this.categories);

      this.productPriceList = allProductsPrice;
      this.productPriceListFiltered = [...allProductsPrice];
    }
  }

  async initializeClients() {
    const clients = await this.apiService.getClients(this.filterName, this.filterNumber).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });
    if (clients) {
      this.filteredClients = clients;
      this.filteredClientsOri = clients;
    }
  }

  initializePaymentMethods() {
    this.salesApiService.getPaymentMethods().then(paymentMethods => {
      if (paymentMethods && paymentMethods.length > 0) {
        this.paymentMethods = paymentMethods;
        this.salePaymentMethods = paymentMethods.map((pm, index) => ({
          id: new Date().getTime() + index, // Genera un ID único basado en la fecha y un número aleatorio
          paymentMethodId: pm.id,
          paymentMethod: pm,
          amount: 0
        }));
        this.salePaymentMethods.sort(this.orderSalePaymentMethodByAmountDescNameDesc);
      }
    });
  }

  getDateSale() {
    const now = new Date();
    const timeZone = 'America/Bogota';
    const zonedDate = toZonedTime(now, timeZone);
    return format(zonedDate, 'yyyy/MM/dd HH:mm:ss', { timeZone });
  }

  orderSalePaymentMethodByAmountDescNameDesc(a: SalePaymentMethod, b: SalePaymentMethod): number {
    const amountA = a.amount || 0;
    const amountB = b.amount || 0;
    if (amountB !== amountA) {
      return amountB - amountA;
    }
    return (a.paymentMethod?.name || '').localeCompare(b.paymentMethod?.name || '');
  }

  ngOnDestroy() {
    window.removeEventListener('keydown', this.keyboardListenerFn);
  }

  registerKeyboardEvents() {

    this.keyboardListenerFn = (event: KeyboardEvent) => {

      if (!this.searchProduct) return;
      if (this.searchProduct && event.key === 'Escape') {
        this.searchProduct = false;
        return;
      }


      // ↓ Desde input activa la navegación
      if (this.isProductInputFocused && event.key === 'ArrowDown') {
        event.preventDefault();
        this.focusedIndex = 0;
        this.isProductInputFocused = false;
        return;
      }

      // Navegación con flechas si ya está en la lista
      if (this.productPriceListFiltered.length > 0) {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          if (this.focusedIndex < this.productPriceListFiltered.length - 1) {
            this.focusedIndex++;
          } else {
            this.focusedIndex = 0;
          }
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          if (this.focusedIndex > 0) {
            this.focusedIndex--;
          }
        } else if (event.key === 'Enter' && (this.focusedIndex || this.focusedIndex >= 0)) {
          event.preventDefault();
          const selected = this.productPriceListFiltered[this.focusedIndex];
          if (selected) this.selectProductPrice(selected);
        }
      }
    }

    window.addEventListener('keydown', this.keyboardListenerFn);
  }

  extractItemsFromCategories(categories: Category[]) {
    const allProductsPrice: ProductCategoryDetailSaleCss[] = [];

    const traverse = (cats: Category[]) => {
      for (const cat of cats) {

        if (cat.salePrice) {
          allProductsPrice.push({
            type: 'category',
            categoryParentName: cat.parentCategory?.name || '',
            category: cat,
            name: cat.name,
            offerCode: cat.offerCode || '',
            unitPrice: cat.salePrice.saleCost,
            id: cat.salePrice.id
          });
        }
        else {
          if (cat.products) {
            for (let product of cat.products) {
              if (product.priceCategories) {

                // Agrega cada categoría de precio del producto
                for (let price of product.priceCategories) {
                  allProductsPrice.push({
                    type: 'product',
                    product: product,
                    category: price.category,
                    categoryParentName: product.priceCategories[0].category?.parentCategory?.name || '',
                    name: product.name,
                    offerCode: product.offerCode || '',
                    unitPrice: price.unitPrice,
                    id: product.id
                  });
                }
              }
            }
          }
          if (cat.services) {
            for (let service of cat.services) {
              if (service.servicesPriceCategory) {
                allProductsPrice.push({
                  type: 'service',
                  service: service,
                  categoryParentName: service.servicesPriceCategory.category?.parentCategory?.name || '',
                  category: service.servicesPriceCategory.category,
                  name: service.name,
                  offerCode: service.offerCode || '',
                  unitPrice: service.servicesPriceCategory.unitPrice,
                  id: service.id
                });
              }
            }
          }
        }
        if (cat.subcategories && cat.subcategories.length > 0) {
          traverse(cat.subcategories);
        }
      }
    };

    traverse(categories);

    return { allProductsPrice };
  }

  onDateSaleChange(event: any) {
    this.dateSale = event.detail.value;
  }

  async setFilterClient(type: string) {

    if (type == 'number') {
      this.filterName = '';
    }
    else if (type == 'name') {
      this.filterNumber = '';
    }

    const name = (this.filterName || '').trim().toLowerCase();
    const number = (this.filterNumber || '').trim().toLowerCase();

    this.filteredClients = this.filteredClientsOri?.filter(client => {
      const matchName = name
        ? client.name?.toLowerCase().includes(name)
        : true;

      const matchNumber = number
        ? (client.phone?.toLowerCase().includes(number) ||
          client.identificationNumber?.toLowerCase().includes(number))
        : true;

      return matchName && matchNumber;
    });
  }

  selectClient(client: Client) {
    this.filteredClients = [];
    this.counter = 1;
    this.clientSelected = client;
    this.filterName = '';
    this.filterNumber = '';
  }

  get subtotal(): number {
    return this.saleDetailList.reduce((sum, item) => sum + item.totalPrice, 0);
  }

  get pendingAmount(): number {
    const subtotal = this.subtotal - (this.discountAmount || 0);
    const amountPaid = this.salePaymentMethods.reduce((sum, pm) => sum + (pm.amount || 0), 0);
    return subtotal - amountPaid;
  }

  updateSaleDetail(item: SaleDetail) {
    const index = this.saleDetailList.findIndex(detail => detail.id === item.id);
    if (index !== -1) {
      this.saleDetailList[index] = { ...item };
    }
  }

  addSaleDetail(newSaleDetail: SaleDetail) {

    if (newSaleDetail.quantity > 0) {
      this.saleDetailList.push({ ...newSaleDetail });
      this.searchProduct = false;
      this.newQuantity = 1;
      this.focusedIndex = -1;
      this.searchProductName = '';
    }
  }

  async onOpenShift() {

    const userAuth = await this.storgeService.getUserAuth() as UserAuth;
    const employee = userAuth.employee || this.activeEmployeeShift?.employee;
    if (!employee) {
      this.dialogService.showMessageError('No se encontró el empleado activo.');
      return;
    }
    const action = this.activeEmployeeShift ? 'close' : 'new';
    const modal = await this.dialogService.showModal({
      component: ShiftModalComponent,
      componentProps: {
        employee: employee,
        activeEmployeeShift: this.activeEmployeeShift,
        modeType: action
      },
      cssClass: 'dialog-size-small-2',
      backdropDismiss: false,
      showBackdrop: true
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      this.dialogService.showMessageSuccess('Turno ' + (action == 'close' ? 'cerrado' : 'iniciado') + ' correctamente.');
      this.activeEmployeeShift = data.activeEmployeeShift;
      const userAuth = await this.storgeService.getUserAuth() as UserAuth;
      if (action === 'close') {
        this.activeEmployeeShift = undefined;
      }
      userAuth.activeEmployeeShift = this.activeEmployeeShift;
      await this.storgeService.setUserAuth(userAuth);
      await this.storgeService.pushUserAuthList(userAuth);
    }

  }

  onModifySale() {
    console.log('Modificar Venta');
    // Lógica para modificar venta
  }

  goToTab(counter: number) {
    this.counter = counter;
  }

  onSearchProduct(event: any) {

    const value = (event.target as HTMLInputElement).value?.toLowerCase()?.trim();

    this.searchProduct = true;
    this.focusedIndex = -1; // Resetea el índice enfocado al buscar

    if (!value) {
      this.productPriceListFiltered = [...this.productPriceList];
      this.focusedIndex = 0;
      return;
    }

    this.productPriceListFiltered = this.productPriceList.filter(price => {
      return price.category?.name.toLowerCase().includes(value) ||
        price.offerCode?.toLowerCase().includes(value) ||
        price.categoryParentName?.toLowerCase().includes(value) ||
        price.name?.toLowerCase().includes(value)
    });
    if (this.productPriceListFiltered) {
      this.focusedIndex = 0;
    }

  }

  selectProductPrice(productPrice: ProductCategoryDetailSaleCss) {
    const unitPrice = Number(productPrice.unitPrice || 0);

    const newSaleDetail: SaleDetail = {
      id: 0,
      type: 'product',
      saleId: 0,
      categoryId: productPrice.category?.id,
      category: productPrice.category,
      productId: productPrice.product?.id,
      product: productPrice.product,
      serviceId: productPrice.service?.id,
      service: productPrice.service,
      unitPrice: unitPrice,
      totalPrice: unitPrice * (this.newQuantity ?? 0),
      offerCode: productPrice.offerCode,
      name: productPrice.name,
      quantity: this.newQuantity ?? 0
    };

    this.addSaleDetail(newSaleDetail);
  }

  removeSaleDetail(detail: SaleDetail) {
    const index = this.saleDetailList.findIndex((item: SaleDetail) => item.id === detail.id);
    if (index !== -1) {
      this.saleDetailList.splice(index, 1);
    }
  }

  async onFinishCompleteSale() {
    // Implement sale finalization logic here, e.g., send sale details to API
    if (this.saleDetailList.length === 0) {
      this.dialogService.showMessageError('No hay productos en la venta.');
      return;
    }
    if (!this.activeEmployeeShift) {
      this.dialogService.showMessageError('No hay turno activo.');
      return;
    }
    if (this.pendingAmount !== 0) {
      this.dialogService.showMessageError('Confirma el saldo pendiente .');
      return;
    }

    const employeeShift = this.activeEmployeeShift;

    const sale: Sale = {
      id: new Date().getTime(), // Genera un ID único basado en la fecha
      employeeId: employeeShift.employeeId,
      employeeShiftId: employeeShift.id,
      clientId: this.clientSelected ? this.clientSelected.id : undefined,
      date: this.dateSale,
      subtotal: this.subtotal,
      quantity: this.saleDetailList.reduce((sum, item) => sum + item.quantity, 0),
      total: this.subtotal - (this.discountAmount || 0),
      discountPercentage: this.discountPercentage,
      discountAmount: this.discountAmount,
      discountComment: this.discountComment,
      salesDetails: this.saleDetailList,
      salePaymentMethods: this.salePaymentMethods
    };

    this.salesApiService.saveSale(sale).then(() => {

      this.dialogService.showMessageSuccess('Venta finalizada exitosamente.');
      this.initialize();

    }).catch((e) => {
      this.dialogService.showMessageError('Error al finalizar la venta: ' + JSON.stringify(e));
    });
  }

  showDeliveryInputModel() {
    this.hasDelivery = true;
    this.dialogService.showInputAlert({
      header: 'Costo de Domicilio',
      message: 'Ingrese el costo del domicilio',
      inputs: [
        {
          name: 'address',
          type: 'textarea',
          placeholder: 'Dirección de Domicilio',
          value: this.deliveryAddress,
          attributes: {
            rows: 3
          }
        },
        {
          name: 'deliveryCost',
          type: 'number',
          placeholder: 'Costo de Domicilio',
          value: this.deliveryCost.toString(),
          attributes: {
            min: 0,
            step: 1000
          }
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Aceptar',
          handler: (data) => {
            const cost = Number(data.deliveryCost);
            if (!isNaN(cost) && cost >= 0) {
              this.deliveryCost = cost;
            } else {
              this.dialogService.showMessageError('Por favor ingresa un monto válido.');
            }

            const address = data.address;
            if (address) {
              this.deliveryAddress = address;
            } else {
              this.dialogService.showMessageError('Por favor ingresa una dirección válida.');
            }
          }
        }
      ]
    })

  }

  async showInputDiscountModal() {

    const modal = await this.dialogService.showModal({
      component: InputDiscountModalComponent,
      componentProps: {
        discountPercentage: this.discountPercentage,
        discountAmount: this.discountAmount,
        discountComment: this.discountComment,
        subtotal: this.subtotal
      },
      cssClass: 'dialog-size-small',
      backdropDismiss: false,
      showBackdrop: true
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      const { discountPercentage, discountAmount, discountComment } = data;
      this.discountComment = discountComment || undefined;
      if (!isNaN(discountPercentage) && discountPercentage >= 0) {
        this.discountPercentage = Number(discountPercentage);
        this.discountAmount = this.subtotal * (discountPercentage / 100);
      } else if (!isNaN(discountAmount) && discountAmount >= 0) {
        this.discountAmount = Number(discountAmount);
      } else {
        this.dialogService.showMessageError('Por favor ingresa un valor de descuento válido.');
      }
    }
  }

  async onSelectPayment(salePaymentMethod: SalePaymentMethod) {

    const modal = await this.dialogService.showModal({
      component: InputPaymentMethodComponent,
      componentProps: {
        pendingAmount: this.pendingAmount + (salePaymentMethod.amount || 0),
        paymentMethodLabel: salePaymentMethod.paymentMethod?.name || '',
        currentAmount: salePaymentMethod.amount
      },
      cssClass: 'dialog-size-xs',
      backdropDismiss: false,
      showBackdrop: true
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      const { amount } = data;
      if (!isNaN(amount) && amount >= 0) {
        salePaymentMethod.amount = Number(amount);
        this.salePaymentMethods.sort(this.orderSalePaymentMethodByAmountDescNameDesc);
      } else {
        this.dialogService.showMessageError('Por favor ingresa un monto válido.');
      }
    }

  }

  productInputFocused() {
    this.isProductInputFocused = true;
    if (!this.searchProduct) {
      this.searchProduct = true;
      this.productPriceListFiltered = [...this.productPriceList];
    }
  }

  preAddSaleDetail() {
    if (this.focusedIndex <= 0 && this.productPriceListFiltered.length > 0) {
      this.focusedIndex = 1;
    }
    else if (this.focusedIndex < this.productPriceListFiltered.length - 1) {
      const selected = this.productPriceListFiltered[this.focusedIndex];
      if (selected) this.selectProductPrice(selected);
    }
  }

  toggleDeliveyrModal() {
    this.hasDelivery = !this.hasDelivery;
    if (this.hasDelivery) {
      this.showDeliveryInputModel();
    }
  }

}
