import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { IonicModule, IonPopover, ModalController } from '@ionic/angular';
import { ModuleSelectorComponent } from './module-selector-component';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ItemTypeLeft, ModuleLeft, Validity } from '@app/core/models/step';
import { Process } from '@app/core/models/process';
import { DialogService } from '@app/core/services';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-validity-format',
  templateUrl: './validity-format.component.html',
  styleUrls: ['./validity-format.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule  ]
})
export class ValidityFormatComponent implements OnInit {

  @Output() selectionCancel = new EventEmitter<void>();
  @Output() selectionChange = new EventEmitter<string>();
  @Input() showAction = 'showAction';
  @Input() validity!: Validity;
  @Input() process!: Process;
  actionList: { operator: string, sign: string }[] = [];
  showErrorModule = false;

  @ViewChild('popoverValidityOperator') popoverValidityOperator: IonPopover | undefined;

  moduleKeyCode!: string;
  moduleChild!: string;
  showOperatorSelect = false;

  formatString: string = '';
  formatValiditySafe!: SafeHtml;

  constructor(
    private readonly modalCtrl: ModalController,
    private readonly sanitizer: DomSanitizer,
    private readonly dialogService: DialogService
  ) { }

  ngOnInit() {
    if (this.validity) {
      if (this.validity.itemLeft) {
        this.setActionList(this.validity.itemLeft.type);
      }

      if (this.validity.action) {
        this.selectItemOperator(this.validity.action);
      }

      this.setFormatValidity(this.validity);
    }
  }

  cancelChanges() {
    this.selectionCancel.emit();
  }

  confirmChanges() {
    this.selectionChange.emit('');
  }

  async presenterChangeFormat() {
    const modal = await this.modalCtrl.create({
      component: ModuleSelectorComponent,
      componentProps: {
        context: this,
        process: this.process,
        selectedModule: this.validity.moduleLeft,
        selectedItem: this.validity.itemLeft
      },
      showBackdrop: true
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data) {
      this.showErrorModule = false;

      const { module, item } = data as { module: ModuleLeft, item: ItemTypeLeft };

      if (this.validity) {
        this.validity.moduleLeft = module;
        this.validity.itemLeft = item;

        this.setFormatValidity(this.validity);
        this.setActionList(item.type);
      }
    }
  }

  setActionList(type: string) {
    const operators = {
      equal: { operator: 'igual a', sign: '=' },
      notEqual: { operator: 'diferente a', sign: '!=' },
      contains: { operator: 'contiene', sign: 'like' },
      notContains: { operator: 'no contiene', sign: 'not like' },
      greater: { operator: 'mayor que', sign: '>' },
      less: { operator: 'menor que', sign: '<' },
      greaterOrEqual: { operator: 'mayor o igual a', sign: '>=' },
      lessOrEqual: { operator: 'menor o igual a', sign: '<=' },
      isTrue: { operator: 'es verdadero', sign: 'is true' },
      isFalse: { operator: 'es falso', sign: 'is false' },
    };

    switch (type) {
      case 'text':
        this.actionList = [
          operators.equal,
          operators.notEqual,
          operators.contains,
          operators.notContains
        ];
        break;

      case 'number':
      case 'date':
        this.actionList = [
          operators.equal,
          operators.notEqual,
          operators.greater,
          operators.less,
          operators.greaterOrEqual,
          operators.lessOrEqual
        ];
        break;


      case 'check': // boolean
        this.actionList = [
          operators.isTrue,
          operators.isFalse
        ];
        break;

      default:
        this.actionList = [];
    }
  }

  onShowOperatorSelect(e: Event) {
    if (this.actionList.length > 0) {
      if (this.popoverValidityOperator) this.popoverValidityOperator.event = e;
      this.showOperatorSelect = true;
    } else {
      this.dialogService.showMessageSuccess(`Primero seleccione un campo de un módulo`);
      this.showErrorModule = true;
    }
  }

  selectItemOperator(action: { operator: string, sign: string }) {
    this.validity.action = action;
    this.setFormatValidity(this.validity);
  }

  setFormatValidity(validity: Validity) {
    this.closePopover();

    const module = validity.moduleLeft;
    const item = validity.itemLeft;

    const moduleName = module?.name ?? '';
    const type = module?.type ?? '';
    const showType = type && !moduleName.toLowerCase().includes(type.toLowerCase());

    let typeLabel = showType ? `<strong>${type}</strong> ` : '';
    let format = module ? `${typeLabel}${moduleName}` : '--';
    format += item?.name ? ` <strong>Campo:</strong> ${item.name}` : ' --';
    format += '  ';
    format += validity?.action?.operator ?? '';
    format += ' ';
    format += validity?.valueRight ?? '';


    // Sanitizar el HTML
    this.formatValiditySafe = this.sanitizer.bypassSecurityTrustHtml(format);
    validity.formatValidity = format;
  }

  onInputRightKey(event: any) {
    //* const value = event.target.value;
    // this.validity.valueRight = value;
    // this.setFormatValidity(this.validity) */
  }

  closePopover() {
    if (this.popoverValidityOperator) {
      this.popoverValidityOperator.dismiss();
    }
  }

  getModuleLeftName(validity: Validity): string {
    if (!validity.moduleLeft) return '';

    const { type, name } = validity.moduleLeft;
    const baseName = type === 'Formulario' && name.toLowerCase().includes('formulario')
      ? name
      : `${type} ${name}`;

    const itemText = validity.itemLeft
      ? ` <strong>Campo: </strong> ${validity.itemLeft.name}`
      : '';

    return baseName + itemText;
  }

}