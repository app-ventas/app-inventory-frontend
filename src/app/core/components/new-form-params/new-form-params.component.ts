import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { StepHistory, Step } from '@app/core';
import { PreviewDataParamsComponent } from '@app/pages/preview-data-params/preview-data-params.component';

interface StepCss {
  step: Step;
  stepHistoryId?: number;
  state?: string;
  iteration: number;
  dataForm?: FormGroup;
  hasChanged?: boolean;
  errorMessage?: string;
}

@Component({
  selector: 'app-new-form-params',
  templateUrl: './new-form-params.component.html',
  styleUrls: ['./new-form-params.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule, PreviewDataParamsComponent]
})
export class NewFormParamsComponent implements OnInit {

  @Output() ngClose = new EventEmitter<any>();

  @Input() stepCss!: StepCss;
  @Input() stepHistory: StepHistory | undefined;
  loading = true;

  constructor(
    private readonly fb: FormBuilder
  ) { }

  ngOnInit(): void {
    this.initialize(this.stepCss, this.stepHistory);
  }

  initialize(stepCss: StepCss, stepHistory: StepHistory | undefined) {

    if (stepHistory) {
      this.stepHistory = stepHistory;
    }
    this.stepCss = this.initializeStepCss(stepCss, stepHistory);
    let dataFormValues = this.getDataFormValues(this.stepHistory)

    const dataParams = this.stepCss.step.form?.dataParams || this.stepCss.step.notify?.dataParams;
    if (dataParams) {
      const dataForm = this.fb.group({});

      dataParams.forEach(formParams => {
        const { keyCode, valueName, required, checkbox } = formParams;
        if (!valueName) return;

        const value = dataFormValues[valueName];

        if (keyCode === 'input') {
          if (checkbox?.items) {
            const selectedValues = dataFormValues[valueName] ?? [];
            const formArray = this.fb.array(
              checkbox.items.map(c => this.fb.control(selectedValues.includes(c))),
              required ? Validators.required : []
            );
            dataForm.addControl(valueName, formArray);

          } else {
            dataForm.addControl(
              valueName,
              this.fb.control(value, required ? Validators.required : [])
            );
          }
        }
      });

      this.stepCss.dataForm = dataForm;
      setTimeout(() => {
        
      this.loading = false;
      }, 100);
    }
  }

  initializeStepCss(stepCss: StepCss, stepHistory: StepHistory | undefined) {
    return {
      step: stepCss.step,
      stepHistoryId: stepHistory ? stepHistory.id : undefined,
      iteration: stepHistory ? stepHistory.iteration : 1,
      state: 'A',
      hasChanged: false
    };
  }

  getDataFormValues(stepHistory: StepHistory | undefined) {
    
    if (stepHistory && typeof stepHistory.result === 'string') {
      const resultJson = JSON.parse(stepHistory.result);
      return resultJson.dataFormValues ?? [];
    }
    return [];
  }

  onFormHasChanged(event: { hasChanged: boolean }, stepCss: StepCss) {
    stepCss.hasChanged = event.hasChanged;
  }

  onSubmit(stepCss: StepCss) {
    let result = '';
    if (stepCss.dataForm) {
      result = JSON.stringify({ dataFormValues: stepCss.dataForm?.value });
    }
    const data = { 'action': 'confirm', 'step': stepCss.step, 'stepHistoryId': stepCss.stepHistoryId, 'result': result };
    this.ngClose.emit(data);
  }

  closeModal() {
    const data = { 'action': 'cancel' };
    this.ngClose.emit(data);
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEsc(event: KeyboardEvent) {
    this.closeModal();
  }
}
