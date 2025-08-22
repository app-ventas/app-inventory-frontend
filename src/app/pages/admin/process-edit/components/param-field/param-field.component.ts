import { CommonModule } from '@angular/common';
import { Component, forwardRef, Input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'param-field',
  templateUrl: './param-field.component.html',
  styleUrls: ['./param-field.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ParamFieldComponent),
      multi: true
    }
  ]
})
export class ParamFieldComponent {

  allowedInputTypes = ['text', 'number', 'color', 'date'];

  @Input() label!: string;
  @Input() dataSelect!: { label: string; value: string }[];
  @Input() type!: string;
  @Input() show: boolean = true;
  @Input() labelCol: number = 40;
  @Input() valueCol: number = 60;
  @Input() min!: number;
  @Input() max!: number;
  @Input() step!: number;
  @Input() pin!: boolean;
  @Input() class!: string;
  @Input() pinFormatter!: string;
  

  value: any;

  onChange = (value: any) => { };
  onTouched = () => { };

  writeValue(value: any): void {
    this.value = value;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setValue(value: any) {
    this.value = value;
    this.onChange(value);
    this.onTouched();
  }

  isInputTypeValid(): boolean {
    return this.allowedInputTypes.includes(this.type);
  }

  pinFormatterPercent(value: number) {
    return `${value}%`;
  }

  pinFormatterNumber(value: number) {
    return `${value}`;
  }


}
