import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogService, animImageSlider, formatToNumber, numberToCurrency } from '@app/core';
import { IonicModule, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-input-discount-modal',
  templateUrl: './input-discount-modal.component.html',
  styleUrls: ['./input-discount-modal.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule],
  animations: [animImageSlider]
})
export class InputDiscountModalComponent {

  @Input() discountAmount: number | undefined = undefined;
  @Input() discountPercentage: number | undefined = undefined;
  @Input() discountComment: string | undefined = undefined;
  @Input() subtotal: number | undefined = undefined;

  currentAmount = 0;
  discountAmountFormat = '';
  percentCheck = true;
  percentCheck2 = false;
  discountType: 'percent' | 'amount' = 'percent';

  constructor(
    private readonly dialogService: DialogService,
    private readonly modalController: ModalController,
  ) {

  }

  ngOnInit() {
    
    if (this.discountPercentage || this.discountPercentage === 0) {
      this.onInputDiscountPercentage();
    }
    else {
      this.percentCheck2 = true;
      this.percentCheck = false;
      this.discountAmountFormat = numberToCurrency(this.discountAmount || 0);
    }
  }

  onInputDiscountPercentage() {
    if (this.subtotal && ( this.discountPercentage || this.discountPercentage === 0)) {
      this.discountAmount = Math.round((this.discountPercentage / 100) * this.subtotal);
      this.discountAmountFormat = numberToCurrency(this.discountAmount);
    }
  }

  onInputDiscountAmount() {
    this.discountPercentage = undefined;
  }

  onCheckboxChange() {
    this.percentCheck2 = !this.percentCheck;
  }

  onPercentCheck2Change() {
    this.percentCheck = !this.percentCheck2;
  }

  onInputAmount(event: any) {
    let inputValue = event.target.value;
    // Filtrar caracteres no numéricos y actualizar el valor
    let numericValue = inputValue.replace(/\D/g, '');
    this.discountAmountFormat = numberToCurrency(numericValue);
    this.discountAmount = formatToNumber(this.discountAmountFormat);
    this.discountPercentage = undefined;
  }


  onConfirm() {
    
    this.modalController.dismiss({
      discountAmount: this.discountAmount,
      discountPercentage: this.discountPercentage,
      discountComment: this.discountComment
    });
  }

  closeModal() {
    this.modalController.dismiss();
  }

}
