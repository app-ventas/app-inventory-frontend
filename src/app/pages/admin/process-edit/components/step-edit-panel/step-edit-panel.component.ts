import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DataFormParam, JsPlumbService, Process, Step, UserRole } from '@app/core';
import { ValidityFormatComponent } from '@app/core/components/validity-format/validity-format.component';
import { reminderOptions } from '@app/core/models/agenda-param';
import { DataParamsEditComponent } from '@app/pages/admin/process-edit/components/data-params-edit/data-params-edit.component';
import { InputCcComponent } from '@app/pages/admin/process-edit/components/input-cc/input-cc.component';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'step-edit-panel',
  templateUrl: './step-edit-panel.component.html',
  styleUrls: ['./step-edit-panel.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    DataParamsEditComponent,
    ValidityFormatComponent,
    InputCcComponent
  ],
})
export class StepEditPanelComponent implements OnInit {

  @Input() step!: Step;
  @Input() process!: Process;
  @Input() roleList: UserRole[] = [];

  @Output() ngPresentDeleteStep = new EventEmitter<void>();
  @Output() ngCloseStepPanel = new EventEmitter<void>();
  @Output() ngDeleteDataParam = new EventEmitter<{ index: number, dataParams: DataFormParam[] }>();
  @Output() ngLoadTemplateParam = new EventEmitter<{ index: number, dataParams: DataFormParam[] }>();
  @Output() ngDataParamClick = new EventEmitter<number>();
  @Output() ngDataParamHover = new EventEmitter<number | undefined>();
  @Output() ngStartMovingValidityPartPosition = new EventEmitter<{ index: number | undefined, part: string }>();
  @Output() ngAddStepOrFormParam = new EventEmitter<Event | number>();

  @ViewChild(DataParamsEditComponent) dataParamFormEdit!: DataParamsEditComponent;
  @ViewChild(DataParamsEditComponent) dataParamNotifyEdit!: DataParamsEditComponent;

  allReminderOptions = reminderOptions;
  agendaListCCSelected: UserRole[] = [];
  notifyListCCSelected: UserRole[] = [];

  constructor(
    private readonly jsPlumbService: JsPlumbService) { }

  ngOnInit() {

    if (this.step?.form) {
      this.step.form.dataParams = this.step.form.dataParams || [];
    } else if (this.step?.notify) {
      this.step.notify.dataParams = this.step.notify.dataParams || [];
      if (this.step.notify.cc) {
        const ccList = this.step.notify.cc.split(',');
        this.notifyListCCSelected = this.roleList.filter(r => ccList.some(cc => Number(cc) === r.id));
      } else {
        this.notifyListCCSelected = this.roleList.filter(r => r.name.toLocaleLowerCase() == 'cliente');
      }
    }
    else if (this.step?.agenda) {
      if (this.step.agenda.cc) {
        const ccList = this.step.agenda.cc.split(',');
        this.agendaListCCSelected = this.roleList.filter(r => ccList.some(cc => Number(cc) === r.id));
      } else {
        this.agendaListCCSelected = this.roleList.filter(r => r.name.toLocaleLowerCase() == 'cliente');
      }
    }

    this.jsPlumbService.dragStart$.subscribe(async (ev) => {
      console.log('jsPlumbService.dragStart$')
    });

    this.jsPlumbService.dragEnd$.subscribe(async () => {
      console.log('jsPlumbService.dragEnd$')
    });

  }

  onCloseStepPanel() {
    this.ngCloseStepPanel.emit();
  }

  onPresentDeleteStep() {
    this.ngPresentDeleteStep.emit();
  }

  movingInterval: any;
  activeValidityTab: string = 'yes';

  startMovingLabelPosition(action: string, step: Step) {
    this.movingInterval = setInterval(() => {
      this.ngStartMovingValidityPartPosition.emit({ index: step.id, part: 'label' });
      this.changeValidityLabelPosition(action, this.step);
    }, 50); // Ajusta la velocidad cambiando el valor (50 ms)
  }

  stopMovingLabelPosition(step: Step) {
    this.ngStartMovingValidityPartPosition.emit({ index: undefined, part: 'label' });
    clearInterval(this.movingInterval);
  }

  changeValidityLabelPosition(action: string, step: Step) {
    if (step.validity) {
      const stepAdjust = 1 / 16; // Ajuste de movimiento

      switch (action) {
        case 'left':
          step.validity.positionLabel.left -= stepAdjust;
          break;
        case 'right':
          step.validity.positionLabel.left += stepAdjust;
          break;
        case 'up':
          step.validity.positionLabel.top -= stepAdjust;
          break;
        case 'down':
          step.validity.positionLabel.top += stepAdjust;
          break;
      }
    }
  }

  startMovingValidityPartPosition(action: string, part: string, step: Step) {
    this.movingInterval = setInterval(() => {
      this.changeValidityPartPosition(action, part, step);
    }, 50); // Ajusta la velocidad cambiando el valor (50 ms)
  }

  stopMovingValidityPartPosition(step: Step, part: string) {
    this.ngStartMovingValidityPartPosition.emit({ index: undefined, part: part });
    clearInterval(this.movingInterval);
  }

  changeValidityPartPosition(action: string, part: string, step: Step) {

    this.ngStartMovingValidityPartPosition.emit({ index: step.id, part: part });

    if (step.validity) {
      if (!step.validity) return;

      const pos = part === 'yes' ? step.validity.positionPartYes : step.validity.positionPartNo;
      const delta = 1 / 16;

      if (action === 'left') pos.left -= delta;
      else if (action === 'right') pos.left += delta;
      else if (action === 'up') pos.top -= delta;
      else if (action === 'down') pos.top += delta;
    }
  }

  startMovingLabelWidth(action: string, step: Step) {
    this.ngStartMovingValidityPartPosition.emit({ index: step.id, part: 'label' });
    this.movingInterval = setInterval(() => {
      this.changeValidityLabelWidth(action, step);
    }, 50); // Ajusta la velocidad cambiando el valor (50 ms)
  }

  stopMovingLabelWidth(step: Step) {
    this.ngStartMovingValidityPartPosition.emit({ index: undefined, part: 'label' });
    clearInterval(this.movingInterval);
  }

  changeValidityLabelWidth(action: string, step: Step) {

    if (this.step.validity) {
      const step = 1 / 16; // Ajuste de movimiento
      this.step.validity.widthLabel += (action === 'right' ? 1 : -1) * step;
    }
  }

  startMovingValidityPartWidth(action: string, part: string, step: Step) {

    this.ngStartMovingValidityPartPosition.emit({ index: step.id, part: part });
    this.movingInterval = setInterval(() => {
      this.changeValidityPartWidth(action, part, step);
    }, 50); // Ajusta la velocidad cambiando el valor (50 ms)

  }

  stopMovingValidityPartWidth(step: Step, part: string) {
    this.ngStartMovingValidityPartPosition.emit({ index: undefined, part: part });
    clearInterval(this.movingInterval);
  }

  changeValidityPartWidth(action: string, part: string, step: Step) {
    if (step.validity) {
      const stepAdjust = 1 / 16; // Ajuste de movimiento
      if (part === 'yes') {
        step.validity.widthLabelPartYes = step.validity.widthLabelPartYes || 0;
        step.validity.widthLabelPartYes += (action === 'right' ? 1 : -1) * stepAdjust;
      }
      else if (part === 'no') {
        step.validity.widthLabelPartNo = step.validity.widthLabelPartNo || 0;
        step.validity.widthLabelPartNo += (action === 'right' ? 1 : -1) * stepAdjust;
      }
    }
  }

  onDeleteDataParam(event: { index: number, dataParams: DataFormParam[] }) {
    this.ngDeleteDataParam.emit(event);
  }

  onLoadTemplateParam(event: { index: number, dataParams: DataFormParam[] }) {
    this.ngLoadTemplateParam.emit(event);
  }

  onAddStepOrDataParam(event: number | Event) {
    this.ngAddStepOrFormParam.emit(event);
  }

  onDataParamClick(index: number) {
    this.ngDataParamClick.emit(index);
  }

  onDataParamHover(event: any) {
    this.ngDataParamHover.emit(event);
  }

  onUpdateAgendaCC(event: string) {
    if (this.step.agenda) this.step.agenda.cc = event;
    if (this.step.notify) this.step.notify.cc = event;
  }

  setDataParamEditClick(index: number) {
    this.dataParamFormEdit?.setDataParamEditClick(index);
    this.dataParamNotifyEdit?.setDataParamEditClick(index);
  }

}
