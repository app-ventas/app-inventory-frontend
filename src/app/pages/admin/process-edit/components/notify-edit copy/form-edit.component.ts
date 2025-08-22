import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DataFormParam, DraggableFormParamDirective, DroppableDirective } from '@app/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'form-edit',
  templateUrl: './form-edit.component.html',
  styleUrls: ['./form-edit.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    DraggableFormParamDirective,
    DroppableDirective
  ],
})
export class FormEditComponent {

  @ViewChild('scrollContainer', { static: false }) scrollContainer!: ElementRef<HTMLDivElement>;

  @Input() dataFormParams !: DataFormParam[];
  @Input() showDataFormActionExternal = false;
  @Input() showDataFormActionInternal = false;
  @Input() class !: string;

  @Output() ngAddStepOrFormParam = new EventEmitter<Event | number>();
  @Output() ngClickConfigParameter = new EventEmitter<DataFormParam>();
  @Output() ngDeleteFormParam = new EventEmitter<{ index: number, dataFormParams: DataFormParam[] }>();
  @Output() ngClose = new EventEmitter<void>();
  @Input() hoverFormParamIndex: number | undefined = undefined;
  @Input() selectedDataFormIndex: number | undefined = undefined;
  @Output() ngSelectDataForm = new EventEmitter<number>();
  @Output() ngSelectDataFormHover = new EventEmitter<number | undefined>();

  addNewElement: boolean = false;

  constructor() { }

  onAddStepOrFormParam(data: any): void {
    this.dataFormParams.push(data.formParam);

    this.addNewElement = true;
    // Esperar al siguiente ciclo de render para que el nuevo elemento esté en el DOM
    setTimeout(() => {
      const newIndex = this.dataFormParams.length - 1;
      this.onClickElement(newIndex);
      this.scrollToBottom();
    }, 100);

    setTimeout(() => {
      this.addNewElement = false;
    }, 200);
  }

  onDeleteFormParam(index: number, dataFormParams: DataFormParam[]) {
    this.ngDeleteFormParam.emit({ index, dataFormParams });
  }

  dataFormOrder(dataFormParams: any[], index: number, direction: 'up' | 'down'): void {
    // Verificar si el índice está dentro de los límites
    if (index < 0 || index >= dataFormParams.length) return;

    // Verificar que el nuevo índice sea válido
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= dataFormParams.length) return;

    // Intercambiar los elementos
    [dataFormParams[index], dataFormParams[newIndex]] = [dataFormParams[newIndex], dataFormParams[index]];

    this.onClickElement(newIndex);
  }

  scrollToBottom() {
    const el = this.scrollContainer.nativeElement;
    el.scrollTop = el.scrollHeight;
  }

  onSelectedIndexSelected(selectedDataFormIndex: number) {
    const element = document.getElementById(`index-form-${selectedDataFormIndex}`);
    const container = document.getElementById(`index-form-${selectedDataFormIndex}`)?.parentElement;
    if (element && container) {
      this.scrollIntoView(container, element);
    }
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
     
    this.ngSelectDataForm.emit(index);
  }

  onHoverElement(index: number) {
    if (!this.addNewElement) {
      this.hoverFormParamIndex = index;
      this.ngSelectDataFormHover.emit(index);
    }
  }

  onHoverElementLeave() {
    if (!this.addNewElement) {
      this.hoverFormParamIndex = undefined
      this.ngSelectDataFormHover.emit(undefined);
    }
  }

} 
