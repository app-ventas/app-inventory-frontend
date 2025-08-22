import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DataFormParam, DialogService, DraggableFormParamDirective, DroppableDirective, TemplateFile, TemplateService } from '@app/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'data-params-edit',
  templateUrl: './data-params-edit.component.html',
  styleUrls: ['./data-params-edit.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    DraggableFormParamDirective,
    DroppableDirective
  ],
})
export class DataParamsEditComponent {

  @ViewChild('scrollContainer', { static: false }) scrollContainer!: ElementRef<HTMLDivElement>;

  @Input() dataParams !: DataFormParam[];
  @Input() class !: string;
  @Input() typeFile: 'notify'|'form'|'report' = 'notify';

  @Output() ngAddStepOrFormParam = new EventEmitter<Event | number>();
  @Output() ngDeleteDataParam = new EventEmitter<{ index: number, dataParams: DataFormParam[] }>();
  @Output() ngClose = new EventEmitter<void>();
  @Input() hoverFormParamIndex: number | undefined = undefined;
  @Input() selectedDataParamIndex: number | undefined = undefined;
  @Output() ngDataParamClick = new EventEmitter<number>();
  @Output() ngDataParamHover = new EventEmitter<number | undefined>();
  @Output() ngLoadTemplateParam = new EventEmitter<{ index: number, dataParams: DataFormParam[] }>();

  addNewElement: boolean = false;

  constructor(
    private readonly templateService: TemplateService,
    private readonly dialogService: DialogService
  ) { }

  onAddStepOrDataParam(data: any): void {
    this.dataParams.push(data.formParam);

    this.addNewElement = true;
    // Esperar al siguiente ciclo de render para que el nuevo elemento esté en el DOM
    setTimeout(() => {
      const newIndex = this.dataParams.length - 1;
      this.onClickElement(newIndex);
      this.scrollToBottom();
    }, 100);

    setTimeout(() => {
      this.addNewElement = false;
    }, 200);
  }

  onDeleteDataParam(index: number, dataParams: DataFormParam[]) {
    this.ngDeleteDataParam.emit({ index, dataParams });
  }

  dataFormOrder(dataParams: any[], index: number, direction: 'up' | 'down'): void {
    // Verificar si el índice está dentro de los límites
    if (index < 0 || index >= dataParams.length) return;

    // Verificar que el nuevo índice sea válido
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= dataParams.length) return;

    // Intercambiar los elementos
    [dataParams[index], dataParams[newIndex]] = [dataParams[newIndex], dataParams[index]];

    this.onClickElement(newIndex);
  }

  scrollToBottom() {
    const el = this.scrollContainer.nativeElement;
    el.scrollTop = el.scrollHeight;
  }

  scrollIntoView(container: HTMLElement, element: HTMLElement): void {
    
    const containerRect = container.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    let isVisible = false;

    const elementContent = document.querySelector('.scroll-container-preview.scroll-menu-content') as HTMLElement;

    if (elementContent) {
      const computedStyles = getComputedStyle(elementContent);
      const maxHeight = Number(computedStyles.maxHeight.replace('px', ''));
      if (elementRect.top > 0 && containerRect.top + maxHeight >= elementRect.top + 20) {
        isVisible = true;
      }
    }

    if (!isVisible) {
      element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  onClickElement(index: number) {
    this.hoverFormParamIndex = undefined;
    this.selectedDataParamIndex = index;
    this.ngDataParamClick.emit(index);
  }

  onHoverElement(index: number) {
    if (!this.addNewElement) {
      this.hoverFormParamIndex = index;
      this.ngDataParamHover.emit(index);
    }
  }

  onHoverElementLeave() {
    if (!this.addNewElement) {
      this.hoverFormParamIndex = undefined
      this.ngDataParamHover.emit(undefined);
    }
  }

  setDataParamEditClick(index: number) {
    this.hoverFormParamIndex = undefined;
    this.selectedDataParamIndex = index;
    const element = document.getElementById(`index-form-${index}`);
    const container = document.getElementById(`index-form-${index}`)?.parentElement;
    if (element && container) {
      this.scrollIntoView(container, element);
    }
  }

  // Cargar lista y seleccionar un template
  async onLoadTemplateParam() {

    const templateList = await this.templateService.getTemplatesByType(this.typeFile).catch(e=>{
      this.dialogService.showMessageError(JSON.stringify(e))
    });
    if (templateList) {

      const alert = await this.dialogService.showInputAlert({
        header: 'Selecciona un template',
        inputs: templateList.map((tpl: TemplateFile) => ({
          type: 'radio',
          label: tpl.fileName,
          value: tpl,
        })),
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          {
            text: 'Cargar',
            handler: (tpl) => {
              
              this.dataParams = tpl.content.dataParams;
              this.ngLoadTemplateParam.emit({ index: 1, dataParams: this.dataParams });
              this.dialogService.showMessageWarning('Template cargado');
            }
          }
        ]
      });

      await alert.present();
    }
  }

  // Guardar template con nombre
  async onSaveTemplate() {
    const alert = await this.dialogService.showInputAlert({
      header: 'Guardar Template',
      inputs: [
        { name: 'fileName', type: 'text', placeholder: 'Nombre del archivo' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: async data => {

            const content = this.dataParams;
            const response = await this.templateService.saveTemplateFile(this.typeFile, data.fileName, content);
            if (response) {
              this.dialogService.showMessageSuccess('Pnlantilla guardada exitósamente');
            } else {
              this.dialogService.showMessageError('Error al guardarndo la plantilla');
            }
          }
        }
      ]
    });

    await alert.present();
  }

} 
