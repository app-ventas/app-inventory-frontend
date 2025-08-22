import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogService, animImageSlider, CurrencyFormatPipe, numberToCurrency, formatToNumber } from '@app/core';
import { IonicModule, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-input-payment-method',
  templateUrl: './input-payment-method.component.html',
  styleUrls: ['./input-payment-method.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, CurrencyFormatPipe],
  animations: [animImageSlider]
})
export class InputPaymentMethodComponent implements OnInit {

  @Input() pendingAmount!: number;
  @Input() currentAmount: number | undefined;
  @Input() paymentMethodLabel = '';

  checkedBox = true;
  checkedBox2 = false;
  currentAmountFormat = '';

  constructor(
    private readonly dialogService: DialogService,
    private readonly modalController: ModalController,
  ) {

  }

  ngOnInit() {
    this.checkedBox = !(this.currentAmount !== undefined && this.currentAmount > 0);
    this.checkedBox2 = !this.checkedBox;
    if (this.checkedBox) {
      this.currentAmount = this.pendingAmount;
    }

    this.currentAmountFormat = numberToCurrency(this.currentAmount);
  }

  onCheckboxChange() {
    this.checkedBox2 = !this.checkedBox;
    if (this.checkedBox) {
      this.currentAmount = this.pendingAmount;
      this.currentAmountFormat = numberToCurrency(this.currentAmount);
    }
  }

  onCheckbox2Change() {
    this.checkedBox = !this.checkedBox2;
  }

  onInputAmount(event: any) {
    let inputValue = event.target.value;
    // Filtrar caracteres no numéricos y actualizar el valor
    let numericValue = inputValue.replace(/\D/g, '');
    this.currentAmountFormat = numberToCurrency(numericValue);
    this.currentAmount = formatToNumber(this.currentAmountFormat);
  }

  onConfirm() {
    this.modalController.dismiss({ amount: this.currentAmount });
  }

  closeModal() {
    this.modalController.dismiss();
  }

}
