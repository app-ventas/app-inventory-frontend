import { Component, Input, OnInit } from '@angular/core'; 
import { ModalController, IonicModule } from '@ionic/angular';
import * as moment from 'moment';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; 
import { formatToNumber, numberToCurrency } from '@app/core/pipes/currency-format/currency-format.pipe';

@Component({
  selector: 'app-currency-input',
  template: `
    <ion-header>
      <ion-toolbar> 
        <ion-buttons slot="end">
          <ion-button (click)="onCancel()">Cancelar</ion-button>
          <ion-button (click)="onConfirm()">Confirmar</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-item>
        <ion-input
          [label]="title"
          [clearInput]="true"
          clearInputIcon="close"
          labelPlacement="stacked"
          placeholder="Ingresa el valor"
          [(ngModel)]="formattedValue"
          (ionInput)="onInput($event)"
          type="text"
          inputmode="numeric">
        </ion-input>
      </ion-item>
      <ion-item *ngIf="transactionDate">
        <div class="">
          <div style="font-size: 80%;margin-top: .5rem;margin-left: 1rem;margin-bottom: .5rem;">
            Fecha de la transacción
          </div>
          <div class="margin-bottom-05">
            <ion-datetime-button datetime="datetime"></ion-datetime-button>
            <div style="position: absolute;top: 2rem;left: 8.5rem;font-size: 181%;">
              <ion-icon name="calendar-outline"></ion-icon>
            </div>
            <ion-modal [keepContentsMounted]="true">
              <ng-template>
                <ion-datetime [value]="transactionDate" (ionChange)="changeDateTransaction($event)"
                  presentation="date" id="datetime"></ion-datetime>
              </ng-template>
            </ion-modal>
          </div>
        </div>
      </ion-item>
      <ion-item *ngIf="titleInput2">
        <ion-input
          [label]="titleInput2"
          [clearInput]="true"
          clearInputIcon="close"
          labelPlacement="stacked"
          placeholder=""
          maxlength="191"
          [(ngModel)]="valueInput2"
          type="text">
        </ion-input>
      </ion-item>
    </ion-content>
  `,
  standalone: true,
  imports: [IonicModule, FormsModule, CommonModule]
})
export class CurrencyInputComponent implements OnInit {
  @Input() price: number = 0;
  @Input() title: string = 'Ingesa un valor numérico';
  @Input() titleInput2: string | undefined = undefined;
  @Input() valueInput2: string = '';
  @Input() transactionDate: string = '';
  formattedValue: string = '';

  constructor(private readonly modalController: ModalController) { }

  ngOnInit(): void {
    this.formattedValue = numberToCurrency(this.price.toString());
  }

  onInput(event: any): void {
    let inputValue = event.target.value;

    // Filtrar caracteres no numéricos y actualizar el valor
    let numericValue = inputValue.replace(/\D/g, '');
    this.formattedValue = numberToCurrency(numericValue);
  }

  onCancel(): void {
    this.modalController.dismiss({
      action: 'cancel'
    });
  }

  onConfirm(): void {
    this.modalController.dismiss({
      action: 'confirm',
      valueInput2: this.valueInput2,
      transactionDate: this.transactionDate,
      value: formatToNumber(this.formattedValue),
      formattedValue: this.formattedValue
    });
  }

  changeDateTransaction(event: any) {
    const datetimeEl = event.target;
    if (datetimeEl) {
      const dateTime = moment(event.detail.value);
      this.transactionDate = dateTime.format('YYYY-MM-DD');
      
      const modal = datetimeEl.parentNode.parentElement;
      if (modal) {
        modal.dismiss();
      }
    }
  }
}
