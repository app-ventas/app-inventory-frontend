import { Directive, ElementRef, HostListener, Input, Pipe, PipeTransform } from '@angular/core';
import { NgControl } from '@angular/forms';
import BigNumber from 'bignumber.js';

@Pipe({
  name: 'COP',
  standalone: true
})
export class CurrencyFormatPipe implements PipeTransform {
  transform(value: any): string {
    return numberToCurrency(value, true);
  }
}

export function numberToCurrency(value: any, ofuscarNegative: boolean | undefined = undefined): string {
  if(value=="" || value==undefined) value = "0";
  const numericValue = new BigNumber(value).toNumber();
  const isNegative = numericValue < 0;
  const formattedValue = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numericValue);

  return ofuscarNegative && isNegative ? `( ${formattedValue} )` : formattedValue;
}

function safeReplaceAll(str: string, search: string, replacement: string): string {
  return str.split(search).join(replacement);
}

export function formatToNumber(value: string): number {
  let formattedValue = safeReplaceAll(value, ",", "");
  formattedValue = safeReplaceAll(formattedValue, ".", "");
  formattedValue = safeReplaceAll(formattedValue, "$", "");
  return parseFloat(formattedValue);
}

@Directive({
  selector: '[appCurrencyFormat]'
})
export class CurrencyFormatDirective {
  
  constructor(private readonly el: ElementRef, private readonly control: NgControl) { }

  @Input('appCurrencyFormat') decimalPlaces: number = 2;

  @HostListener('ngModelChange', ['$event'])
  onModelChange(event: any) {
    this.format(event);
  }

  @HostListener('keydown.backspace', ['$event'])
  keydownBackspace(event: KeyboardEvent) {
    // Handle backspace to prevent deleting the currency symbol
    const inputValue = this.el.nativeElement.value;
    if (inputValue.length === 1) {
      this.control?.control?.setValue('0');
    }
  }

  format(value: string) {
    if (value) {
      const numericValue = parseFloat(value.replace(/[^0-9]/g, ''));
      const formattedValue = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(numericValue);

      this.control?.control?.setValue(formattedValue);
    }
  }
}