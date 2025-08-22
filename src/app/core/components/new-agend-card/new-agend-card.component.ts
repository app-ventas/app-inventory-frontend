import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { durationOptions, getReadableDuration, reminderOptions } from '@app/core/models/agenda-param';
import { Step } from '@app/core/models/step';
import { ApiService, DialogService } from '@app/core/services';
import { AgendaData } from '@app/core/services/agenda.services/agenda.service';
import { IonicModule, ModalController } from '@ionic/angular';
import { IonPopover } from '@ionic/angular/common';
import * as moment from 'moment';

@Component({
  selector: 'app-new-agend-card',
  templateUrl: './new-agend-card.component.html',
  styleUrls: ['./new-agend-card.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class NewAgendCardComponent implements OnInit {

  @ViewChild('popoverTemplates') popoverTemplates: IonPopover | undefined;

  agendaForm!: FormGroup;

  @Input() header: string = 'Configuración de Agenda';
  @Input() subHeader: string = '';
  @Input() defaultDate: string = new Date().toISOString();

  @Input() agendaData!: AgendaData;
  @Input() step!: Step;
  selectedDate: string = '';
  durationUnit: string = '';
  comments: string = '';
  durationOptions = durationOptions;
  allReminderOptions = reminderOptions;
  durationChangeType: string | undefined;
  isTemplatesOpen = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly modalCtrl: ModalController,
    private readonly dialogService: DialogService,
    private readonly apiService: ApiService) { }

  ngOnInit() {

    const now = moment(); // Fecha actual
    const scheduledOffset = this.step?.agenda?.scheduledOffset ?? 0;
    const durationUnit = Number(this.step?.agenda?.durationUnit ?? 60);
    // Verifica si ya existe la duración
    const exists = this.durationOptions.some(opt => opt.value === durationUnit);

    if (!exists) {
      const label = getReadableDuration(durationUnit);
      this.durationOptions.unshift({ label, value: durationUnit });
    }

    // Fecha y hora de inicio: now + días de offset
    const startDateTime = now.clone().add(scheduledOffset, 'days');

    // Fecha y hora de fin: inicio + duración
    const endDateTime = startDateTime.clone().add(durationUnit, 'minutes');

    const subject = this.step?.label ?? '';

    this.agendaForm = this.fb.group({

      subject: [subject, Validators.required],

      // Fecha y hora de inicio
      startDate: [startDateTime.format('YYYY-MM-DD'), Validators.required],
      startTime: [startDateTime.format('HH:mm'), Validators.required],

      // Fecha y hora de fin
      endDate: [endDateTime.format('YYYY-MM-DD')],
      endTime: [endDateTime.format('HH:mm')],

      // Duración
      durationUnit: [durationUnit, Validators.required],

      comments: [''],
      reminderEnabled: [false],
      reminderTime: [null]
    });

    if (this.step?.agenda) {
      const reminderType = this.step.agenda.reminderType;
      const reminderDefault = this.step.agenda.reminderDefault;

      if (reminderType == 'list') {

        const reminderStr = this.step.agenda.reminderList || "";
        if (reminderStr) {
          const indices = reminderStr.split(',').map(v => Number(v.trim())).filter(n => !isNaN(n));

          indices.forEach(index => {
            const option = this.allReminderOptions.find(opt => opt.value === index);
            if (option) {
              this.addReminder(option);
            }
          });
        }
      } else if (reminderDefault) {
        const option = this.allReminderOptions.find(opt => opt.value === Number(reminderDefault));
        if (option) {
          this.addReminder(option);
        }
      }


      if (this.reminderList.length == 0) {
        const option = this.allReminderOptions.find(opt => opt.value == 60);
        if (option) {
          this.addReminder(option);
        }
      }
    }

    this.setupReactiveAgendaSync();
  }

  setupReactiveAgendaSync() {
    const form = this.agendaForm;

    form.get('startDate')!.valueChanges.subscribe(() => this.syncDurationOrEndDate());
    form.get('startTime')!.valueChanges.subscribe(() => this.syncDurationOrEndDate());
    form.get('durationUnit')!.valueChanges.subscribe((duration) => this.updateEndDateFromStart(duration));

    form.get('endDate')!.valueChanges.subscribe(() => this.updateDurationFromDates());
    form.get('endTime')!.valueChanges.subscribe(() => this.updateDurationFromDates());
  }

  updateEndDateFromStart(durationMinutes: number) {
    if (this.durationChangeType == undefined) {
      this.durationChangeType = 'duration';
      const startDate = this.combineDateAndTime('startDate', 'startTime');
      if (startDate && durationMinutes) {
        const endDate = moment(startDate).add(durationMinutes, 'minutes');
        const endFormat = moment(endDate).format('YYYY-MM-DD HH:mm');
        this.setDateTimeInForm(endFormat, 'endDate', 'endTime');
        this.durationChangeType = undefined;
      }
    }
  }

  updateDurationFromDates() {
    if (this.durationChangeType == undefined) {
      this.durationChangeType = 'endDate';
      const start = this.combineDateAndTime('startDate', 'startTime');
      const end = this.combineDateAndTime('endDate', 'endTime');

      if (start && end) {
        const diff = moment.duration(end.diff(start));
        const diffMinutes = Math.abs(diff.asMinutes());

        const roundedMinutes = Math.round(diffMinutes);

        const exists = this.durationOptions.some(opt => opt.value === roundedMinutes);

        if (!exists) {
          const label = getReadableDuration(roundedMinutes);
          this.durationOptions.unshift({ label, value: roundedMinutes });
        }

        this.agendaForm.get('durationUnit')?.setValue(roundedMinutes, { emitEvent: false });
        this.durationChangeType = undefined;
      }

    }
  }

  syncDurationOrEndDate() {
    if (this.durationChangeType == undefined) {

      const duration = this.agendaForm.get('durationUnit')?.value;
      if (duration) {
        this.updateEndDateFromStart(duration);
      } else {
        this.updateDurationFromDates();
      }
      this.durationChangeType = undefined;

    }
  }

  combineDateAndTime(dateControl: string, timeControl: string): moment.Moment | null {
    const date = this.agendaForm.get(dateControl)?.value;
    const time = this.agendaForm.get(timeControl)?.value;
    if (!date || !time) return null;

    // Combinar fecha y hora en un string
    const dateTimeString = `${date} ${time}`; // Ej: '2025-06-13 14:30'

    // Crear y retornar el momento
    return moment(dateTimeString, 'YYYY-MM-DD HH:mm');
  }


  setDateTimeInForm(date: string, dateControl: string, timeControl: string) {
    this.agendaForm.get(dateControl)?.setValue(date.substring(0, 10)); // yyyy-mm-dd
    this.agendaForm.get(timeControl)?.setValue(date.substring(11, 16)); // HH:mm
  }

  submitAgenda() {

    if (this.agendaForm.valid) {

      const formValue = this.agendaForm.value;
      const agendaData: AgendaData = {
        subject: formValue.subject,
        day: formValue.startDate,
        time: formValue.startTime,
        durationMinutes: Number(formValue.durationUnit),
        comments: formValue.comments,
        reminderEnabled: formValue.reminderEnabled,
        reminderTime: formValue.reminderTime
      };

      this.modalCtrl.dismiss(agendaData);
    }
  }

  reminderList: { label: string, value: number }[] = [];

  addReminder(option: { label: string, value: number }) {

    if (!this.reminderList.some(r => r.value === option.value)) {
      this.reminderList.push(option);
    }
  }

  removeReminder(index: number) {
    this.reminderList.splice(index, 1);
  }

  onReminderChange(event: Event): void {

    const selectedValue = (event.target as HTMLSelectElement).value;
    if (Number(selectedValue) > 0) {
      const selectedOption = this.allReminderOptions.find(opt => opt.value === Number(selectedValue));
      if (selectedOption) {
        this.addReminder(selectedOption);
      }
    }
  }

  getFilteredReminderOptions() {
    const existingValues = this.reminderList.map(r => r.value);
    return this.allReminderOptions.filter(opt => !existingValues.includes(opt.value));
  }

  async presentPopoverTemplates(event: any) {
    event.stopPropagation();
    const agendaTemplateList = await this.apiService.getAgendaTemplates().catch((e) =>
      this.dialogService.showMessageError(JSON.stringify(e))
    );
    if (this.popoverTemplates && agendaTemplateList) {
      this.popoverTemplates.event = event;
      this.isTemplatesOpen = true;
    }
  }

  cancel() {
    this.modalCtrl.dismiss(null);
  }
}
