import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DataFormParam, DialogService } from '@app/core';
import { CheckListEditorComponent } from '@app/core/components/check-list-editor/check-list-editor.component';
import { IonicModule } from '@ionic/angular';
import { ParamFieldComponent } from '../param-field/param-field.component';
import * as moment from 'moment';
import { ButtonPaletteComponent, ColorCss } from '@app/core/components';

@Component({
  selector: 'config-data-form',
  templateUrl: './config-data-form.component.html',
  styleUrls: ['./config-data-form.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    ParamFieldComponent, ButtonPaletteComponent
  ],
})
export class ConfigDataFormComponent implements OnInit {

  @Input() dataFormParam!: DataFormParam;
  @Output() ngClose = new EventEmitter<void>();
  @Output() ngDataParamClick = new EventEmitter<{ dataForm: DataFormParam }>();

  selectedSegment = 'Estilos';

  constructor(
    private readonly dialogService: DialogService
  ) { }

  ngOnInit() {
    this.dataFormParam.fontSize = this.dataFormParam.fontSize ?? 14;
    this.dataFormParam.valueName = this.dataFormParam.valueName ?? this.getValueName(this.dataFormParam);
    this.dataFormParam.borderStyle = this.dataFormParam.borderStyle ?? 'none';
    this.dataFormParam.bgColor = this.dataFormParam.bgColor ?? '#ffffff';
    this.dataFormParam.opacity = this.dataFormParam.opacity ?? 0;
  }

  getValueName(dataFormParam: DataFormParam): string {
    if (dataFormParam.valueName) return dataFormParam.valueName;
    const id = 'date_' + moment().format('HHmmss') + '_' + Math.random().toString(36).substring(2, 4);
    return `${dataFormParam.inputType}_${id}`;
  }

  async openCheckEditor() {

    if (!this.dataFormParam.checkbox) return;

    const modal = await this.dialogService.showModal({
      component: CheckListEditorComponent,
      componentProps: {
        checkItems: [...this.dataFormParam.checkbox.items] // copia para editar
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      this.dataFormParam.checkbox.items = data;
    }
  }

  modifyBoxSpacing(
    dataForm: DataFormParam,
    direction: 'add' | 'subtract',
    position: keyof Pick<DataFormParam, 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'paddingBottom' | 'marginLeft' | 'marginRight' | 'marginTop' | 'marginBottom'>
  ) {
    if (!dataForm) return;

    const currentValue = dataForm[position] ?? 0;
    const delta = 1 / 16;

    dataForm[position] = (direction === 'add'
      ? currentValue + delta
      : Math.max(0, currentValue - delta)) as any; // Cast for now
  }

  modifyPadding(
    dataForm: DataFormParam,
    direction: 'add' | 'subtract',
    position: 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'paddingBottom'
  ) {
    this.modifyBoxSpacing(dataForm, direction, position);
  }

  modifyMargin(
    dataForm: DataFormParam,
    direction: 'add' | 'subtract',
    position: 'marginLeft' | 'marginRight' | 'marginTop' | 'marginBottom'
  ) {
    this.modifyBoxSpacing(dataForm, direction, position);
  }

  getParamType(keyCode: string): string {
    const paramTypes: { [key: string]: string } = {
      form: 'Formulario',
      paragraph: 'Párrafo',
      title: 'Título',
      line: 'Espacio',
      imagen: 'Imagen',
      textarea: 'Textarea',
      checkbox: 'Checkbox',
      date: 'Fecha',
      input: 'Input'
    };

    return paramTypes[keyCode] || '';
  }

  printCheckValue(dataForm: DataFormParam) {
    const items = dataForm.checkbox?.items ?? [];
    return items.length > 0
      ? items.map(item =>
        typeof item === 'string'
          ? item
          : item.label ?? item.value ?? '???'
      ).join(', ')
      : '...';
  }

  onDataFormClick(dataForm: DataFormParam) {
    this.ngDataParamClick.emit({ dataForm });
  }

  onSegmentChange(event: any) {
    this.selectedSegment = event.detail.value;
  }

  get isDisabled(): boolean {
    return this.dataFormParam.keyCode !== 'input';
  }

  onColorSelected(colorSelect: ColorCss) {
    this.dataFormParam.bgColor = colorSelect.background;
    this.dataFormParam.fontColor = colorSelect.colorContrast;
    this.dataFormParam.borderColor = colorSelect.borderColor;
    this.dataFormParam.borderWidth = 1;
    this.dataFormParam.borderStyle = 'solid';
  }

  onClose() {
    this.ngClose.emit();
  }
}
