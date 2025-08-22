import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormGroup, FormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogService, Employee, SalesApiService, Shift, SaleLocation, EmployeeShift, UserAuth, StorageService, animImageSlider, Sale, SalePaymentMethod, PaymentMethod, CurrencyFormatPipe } from '@app/core';
import { UserIconComponent } from '@app/core/components/user-icon/user-icon.component';
import { IonicModule, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-shift-modal',
  templateUrl: './shift-modal.component.html',
  styleUrls: ['./shift-modal.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, UserIconComponent, CurrencyFormatPipe],
  animations: [animImageSlider]
})
export class ShiftModalComponent implements OnInit {

  @Input() employee!: Employee;
  @Input() activeEmployeeShift!: EmployeeShift;
  modeType !: 'new' | 'modify' | 'close';

  shiftForm: FormGroup<any> = new FormGroup({});

  shiftList: Shift[] = [];
  locationList: SaleLocation[] = [];
  userAuth!: UserAuth;
  loading = true;
  counter = 1;
  totalSale = '';
  totalProducts = 0;
  salesInShift: Sale[] = [];
  salePaymentMethods: SalePaymentMethod[] = [];
  paymentMethods: PaymentMethod[] = [];
  submitClick = false;
  noComments = false;
  selectedShift: Shift | undefined = undefined;
  selectedLocation: SaleLocation | undefined = undefined;

  constructor(
    private readonly dialogService: DialogService,
    private readonly salesApiService: SalesApiService,
    private readonly modalController: ModalController,
    private readonly storageService: StorageService,
    private readonly cdr: ChangeDetectorRef
  ) {

  }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {

    this.loading = true;

    const activeShift = this.activeEmployeeShift;

    // Obtener autenticación y listas necesarias
    this.userAuth = await this.storageService.getUserAuth() as UserAuth;
    this.locationList = await this.initializeLocals();
    this.shiftList = await this.initializeShiftList();
    
    // Si ya hay turno activo (modo editar o cerrar)
    if (activeShift) {
      this.counter = 2;
      this.initializeCloseShift(activeShift);
    }
    else {
      this.counter = 1;
      this.initializeStartShift();
    }
    
    this.loading = false;
  }
  
  async initializeStartShift() {
    
    const now = new Date();
    const startDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const startHour = now.toTimeString().slice(0, 5);   // HH:mm
    
    // Seleccionar turno actual por hora
    const shiftCurrent = this.selectShiftByCurrentTime(this.shiftList);
    let shiftId = shiftCurrent ? shiftCurrent.id : 0;
    
    // Seleccionar ubicación predeterminada
    const defaultLocationId = this.employee.defaultLocationId || '';
    
    // Crear el formulario con valores iniciales
    this.shiftForm = new FormGroup({
      shiftId: new FormControl(String(shiftId), Validators.required),
      locationId: new FormControl(String(defaultLocationId), Validators.required),
      state: new FormControl('A', Validators.required),
      startDescription: new FormControl('', [Validators.required, Validators.maxLength(255)]),
      startDate: new FormControl(startDate, Validators.required),
      startHour: new FormControl(startHour, Validators.required),
    });

    if (shiftId > 0) {
      // Cambiar valores que disparan lógica adicional
      this.changeSelectedShift(shiftId);
    }

    if (!this.employee.defaultLocationId) {
      const defaultLocationId = await this.selectDefaultLocation();
      if (defaultLocationId) {
        this.employee.defaultLocationId = defaultLocationId;
        this.shiftForm.controls['locationId'].setValue(String(defaultLocationId));
        this.changeSelectedLocation(defaultLocationId);
      }
    }
  }
  
  async initializeCloseShift(activeShift: EmployeeShift) {
    
    const now = new Date();
    const startTime = activeShift.startTime;
    const startDate = startTime.substring(0, 10); // YYYY-MM-DD
    const startHour = startTime.substring(11, 16); // HH:mm
    const endDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const endHour = now.toTimeString().slice(0, 5);   // HH:mm
    
    // Crear el formulario con valores iniciales
    this.shiftForm = new FormGroup({
      locationId: new FormControl(String(activeShift.locationId), Validators.required),
      shiftId: new FormControl(String(activeShift.shiftId), Validators.required),
      state: new FormControl('A', Validators.required),
      startDescription: new FormControl(activeShift.startDescription, [Validators.required, Validators.maxLength(255)]),
      startDate: new FormControl(startDate, Validators.required),
      startHour: new FormControl(startHour, Validators.required),
      endDate: new FormControl(endDate, Validators.required),
      endHour: new FormControl(endHour, Validators.required),
      endDescription: new FormControl('', [Validators.required, Validators.maxLength(255)])
    });
    
    // Cambiar valores que disparan lógica adicional
    this.changeSelectedShift(activeShift.shiftId);
    this.changeSelectedLocation(activeShift.locationId);
    this.paymentMethods = await this.initializePaymentMethods();
    this.salePaymentMethods = await this.initializeSalesInPaymentMethods();
  }

  async initializeLocals() {
    const locations = await this.salesApiService.getSalesLocation().catch((e) => {
      this.dialogService.showMessageError('Error al obtener ubicaciones: ' + JSON.stringify(e));
    });
    return locations ?? [];
  }

  async initializeShiftList() {
    const shifts = await this.salesApiService.getShifts().catch(e => {
      this.dialogService.showMessageError('Error al obtener turnos: ' + JSON.stringify(e));
    });
    return shifts ?? [];
  }

  async initializeSalesByShift() {
    const sales = await this.salesApiService.getSalesByShift(this.activeEmployeeShift?.shiftId).catch(e => {
      this.dialogService.showMessageError('Error al obtener ventas en turno: ' + JSON.stringify(e));
    });
    return sales ?? [];
  }

  async initializePaymentMethods() {
    const paymentMethods = await this.salesApiService.getPaymentMethods().catch(e => {
      this.dialogService.showMessageError('Error al obtener métodos de pago: ' + JSON.stringify(e));
    });
    return paymentMethods ?? [];
  }

  async initializeSalesInPaymentMethods(): Promise<SalePaymentMethod[]> {

    const salePaymentMethods = this.paymentMethods.map(paymentMethod => ({
      paymentMethod: paymentMethod,
      amount: 0,
      id: 0,
      paymentMethodId: paymentMethod.id
    }));

    for (let sale of this.salesInShift) {
      for (let salePayment of sale.salePaymentMethods) {
        const findIndx = salePaymentMethods.findIndex(sp => sp.id === salePayment.id);
        if (findIndx === -1 && salePayment.paymentMethod) {
          salePaymentMethods.push({
            paymentMethod: salePayment.paymentMethod,
            amount: 0,
            id: 0,
            paymentMethodId: salePayment.paymentMethodId
          });
        } else {
          salePaymentMethods[findIndx].amount += salePayment.amount;
        }
      }
    }
    return salePaymentMethods;
  }

  async selectDefaultLocation(): Promise<number | undefined> {
    const location = await this.salesApiService.getDefaultLocation(this.employee.id).catch(e => {
      this.dialogService.showMessageError('Error al obtener ubicación por defecto: ' + JSON.stringify(e));
    });

    if (location && location.length > 0) {
      return location[0].id;
    }

    return undefined;
  }

  private selectShiftByCurrentTime(shifts: Shift[]): Shift | undefined {

    const now = new Date();
    const currentTime = now.toTimeString().substring(0, 5); // "HH:mm"
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'short' }); // "Mon", "Tue", etc.

    const matchingShift = shifts.find(shift => {
      const start = shift.startHour.substring(0, 5); // "HH:mm"
      const end = shift.endHour.substring(0, 5);     // "HH:mm"
      const days = shift.daysOfWeek?.split(',') || [];

      const isToday = days.includes(currentDay);

      if (!isToday) return false;

      if (start < end) {
        // Turno normal (ej: 06:00 a 14:00)
        return currentTime >= start && currentTime < end;
      } else {
        // Turno que cruza medianoche (ej: 22:00 a 06:00)
        return currentTime >= start || currentTime < end;
      }
    });

    return matchingShift;
  }

  async onSubmit() {
    this.submitClick = true;
    if (this.shiftForm.valid && (this.modeType === 'new' || this.modeType === 'modify')) {
      const shiftData = this.shiftForm.value;
      const loadingElement = await this.dialogService.showLoading();
      const activeEmployeeShift: EmployeeShift = {
        id: this.activeEmployeeShift ? this.activeEmployeeShift.id : new Date().getTime(),
        employeeId: this.employee.id,
        locationId: Number(shiftData.locationId),
        shiftId: Number(shiftData.shiftId),
        startDescription: shiftData.startDescription || '',
        endDescription: shiftData.endDescription || '',
        startTime: (shiftData.startDate + ' ' + shiftData.startHour) || '',
        state: (shiftData.state as 'A' | 'C') || 'A'
      }

      const response = await this.salesApiService.saveEmployeeShift(activeEmployeeShift).catch((e) => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });

      if (response) {
        if (this.modeType === 'new') {
          this.dialogService.showMessageSuccess('Turno iniciado correctamente');
        } else {
          this.dialogService.showMessageSuccess('Turno modificado correctamente');
        }
        activeEmployeeShift.id = Number(response.employeeShiftId); // Asignar el ID devuelto por el servidor
        activeEmployeeShift.employee = this.employee;
        activeEmployeeShift.shift = this.shiftList.find(shift => shift.id === Number(shiftData.shiftId));
        activeEmployeeShift.location = this.locationList.find(location => location.id === Number(shiftData.locationId));
        this.modalController.dismiss({ activeEmployeeShift });
      }

      loadingElement.dismiss();
    }
    else if (this.shiftForm.valid && this.modeType === 'close') {
      const shiftData = this.shiftForm.value;
      const loadingElement = await this.dialogService.showLoading();
      const activeEmployeeShift: EmployeeShift = {
        id: this.activeEmployeeShift.id,
        employeeId: this.employee.id,
        locationId: Number(shiftData.locationId),
        shiftId: Number(shiftData.shiftId),
        startDescription: shiftData.startDescription || '',
        startTime: (shiftData.startDate + ' ' + shiftData.startHour) || '',
        endDescription: shiftData.endDescription || '',
        endTime: (shiftData.endDate + ' ' + shiftData.endHour) || '',
        state: 'C' // Cierre de turno
      }

      const response = await this.salesApiService.saveEmployeeShift(activeEmployeeShift).catch((e) => {
        this.dialogService.showMessageError(JSON.stringify(e));
      });

      if (response) {
        this.dialogService.showMessageSuccess('Turno cerrado correctamente');
        activeEmployeeShift.id = Number(response.employeeShiftId); // Asignar el ID devuelto por el servidor
        activeEmployeeShift.employee = this.employee;
        activeEmployeeShift.shift = this.shiftList.find(shift => shift.id === Number(shiftData.shiftId));
        activeEmployeeShift.location = this.locationList.find(location => location.id === Number(shiftData.locationId));
        this.modalController.dismiss({ activeEmployeeShift });
      }

      loadingElement.dismiss();
    }
  }

  changeNoComments(event: any) {
    event.stopPropagation();
    event.preventDefault();
    this.noComments = !this.noComments;
    const endDescription = this.shiftForm.get('endDescription');
    if (!endDescription?.value?.trim() && this.noComments) {
      endDescription?.setValue('Sin Novedades');
    }
  }

  changeNoCommentsStart(event: any) {
    event.stopPropagation();
    event.preventDefault();
    this.noComments = !this.noComments;
    const startDescription = this.shiftForm.get('startDescription');
    if (!startDescription?.value?.trim() && this.noComments) {
      startDescription?.setValue('Sin Novedades');
    }
  }

  goToTab(counter: number) {
    this.submitClick = true;
    if (this.shiftForm.valid) {
      this.counter = counter;
    }
  }

  orderSalePaymentMethodByAmountDescNameDesc(a: SalePaymentMethod, b: SalePaymentMethod): number {
    const amountA = a.amount || 0;
    const amountB = b.amount || 0;
    if (amountB !== amountA) {
      return amountB - amountA;
    }
    return (a.paymentMethod?.name || '').localeCompare(b.paymentMethod?.name || '');
  }

  changeSelectedShift(event: any) {
    const shiftId = typeof event === 'number' ? event : event.target.value;
    const selectedShift = this.shiftList.find(shift => shift.id === Number(shiftId));
    if (selectedShift) {
      this.selectedShift = selectedShift;
    }
  }

  changeSelectedLocation(event: any) {
    const locationId = typeof event === 'number' ? event : event.target.value;
    const selectedLocation = this.locationList.find(location => location.id === Number(locationId));
    if (selectedLocation) {
      this.selectedLocation = selectedLocation;
    }
  }

  endDescriptionChange(event: any) {
    if (this.activeEmployeeShift && this.shiftForm.value.endDescription) {
      this.activeEmployeeShift.endDescription = this.shiftForm.value.endDescription;
    }
  }

  closeModal() {
    this.modalController.dismiss();
  }

}
