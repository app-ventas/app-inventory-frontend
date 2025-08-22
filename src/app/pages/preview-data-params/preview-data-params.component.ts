import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DataFormParam, Step } from '@app/core';
import { CheckboxFieldComponent } from '@app/core/components/checkbox-field/checkbox-field.component';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'preview-data-params',
  templateUrl: './preview-data-params.component.html',
  styleUrls: ['./preview-data-params.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule, CheckboxFieldComponent],
  providers: [FormBuilder]
})
export class PreviewDataParamsComponent implements OnInit {

  @Input() dataParams!: DataFormParam[];
  @Input() step: Step | undefined;
  @Input() hoverFormParamIndex: number | undefined = undefined;
  @Input() dataForm: FormGroup = this.fb.group([]);
  @Input() dataFormAux!: FormGroup;
  @Input() isPreview: boolean = true;
  @Input() isReadOnly: boolean = false;

  @Output() ngHasChanged = new EventEmitter<{ hasChanged: boolean }>();
  @Output() ngEditClick = new EventEmitter<Step>();
  @Output() ngDataParamClick = new EventEmitter<number>();

  adjustSizeSelected !: string;
  selectedDataParamIndex: number | undefined = undefined;
  adjustSizeSelectedHover !: string;
  selectedDataParamIndexHover: number | undefined = undefined;

  private deselectTimeoutId: any;

  loaded = false;


  constructor(
    private readonly fb: FormBuilder) {
  }

  ngOnInit() {
    this.loaded = false;
  }

  onInputChange(event: any) {
    this.ngHasChanged?.emit({ hasChanged: true })
  }

  onDataParamClick(index: number) {
    this.ngDataParamClick.emit(index);
    this.onSelectedIndex(index);
  }

  onKeyDownHandler(event: any) { }

  onEditClick() {
    if (this.ngEditClick) {
      this.ngEditClick.emit(this.step);
    }
  }

  onSelectedIndex(selectedDataParamIndex: number) {
    if (!this.isPreview) return;
    this.selectedDataParamIndexHover = undefined;
    this.selectedDataParamIndex = selectedDataParamIndex;
    const element = document.getElementById(`index-${selectedDataParamIndex}`);

    if (element) {
      this.adjustSizeSelected = element.offsetHeight + 'px';
      const container = document.getElementById(`index-${selectedDataParamIndex}`)?.parentElement;

      if (container) {
        this.scrollIntoView(container, element);
      }
    }

    //  Cancelar timeout anterior si existe
    if (this.deselectTimeoutId) {
      clearTimeout(this.deselectTimeoutId);
    }

    //  Crear nuevo timeout
    this.deselectTimeoutId = setTimeout(() => {
      this.selectedDataParamIndex = undefined;
      this.deselectTimeoutId = null;
    }, 2500);
  }

  onSelectedIndexHover(selectedDataParamIndex: number | undefined) {
    this.selectedDataParamIndexHover = selectedDataParamIndex;
    if (typeof selectedDataParamIndex != 'undefined') {
      const element = document.getElementById(`index-${selectedDataParamIndex}`);
      const container = document.getElementById(`index-${selectedDataParamIndex}`)?.parentElement;
      if (element && container) {
        this.adjustSizeSelectedHover = element.offsetHeight + 'px';
        this.scrollIntoView(container, element);
      }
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

  preventCheck(event: Event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
