import { Component, OnInit } from '@angular/core';

import { AgendaData, AgendaService } from '@app/core/services/agenda.services/agenda.service';
import { DialogService, GoogleCalendarAuthService, StorageService, UserAuth } from '@app/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import * as dayjs from 'dayjs';
import isoWeek = require('dayjs/plugin/isoWeek');
import isSameOrBefore = require('dayjs/plugin/isSameOrBefore');
import isSameOrAfter = require('dayjs/plugin/isSameOrAfter');

import 'dayjs/locale/es';
dayjs.locale('es');
dayjs.extend(isoWeek);
dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);

@Component({
  selector: 'app-agenda-grid-calendar',
  templateUrl: './agenda-grid-calendar.component.html',
  styleUrls: ['./agenda-grid-calendar.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class AgendaGridCalendarComponent implements OnInit {

  agendas: AgendaData[] = [];
  currentDate = dayjs();
  weeks: dayjs.Dayjs[][] = [];
  loading = true;
  error = '';
  daysOfMonth: dayjs.Dayjs[] = [];
  viewMode = 'month';
  agendaCloud = [];

  constructor(
    private readonly agendaService: AgendaService,
    private readonly storageService: StorageService,
    private readonly dialogService: DialogService,
    private readonly googleCalendarAuthService: GoogleCalendarAuthService) {
  }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {

    const userAuth = await this.storageService.getUserAuth() as UserAuth;

    const agendas = await this.agendaService.getAgendas(userAuth, undefined, '2025-06-01', '2025-06-30');
    if (agendas) {
      this.agendas = agendas;
    }

    const agendaCloud = await this.googleCalendarAuthService.getAgendaCloud().catch((e) =>
      this.dialogService.showMessageError(JSON.stringify(e))
    );

    console.log(agendaCloud);

    if (this.viewMode == 'day') {
      this.generateCalendarLine();
    }
    else if (this.viewMode == 'week') {
      this.generateCalendarGrid();
    }
    else if (this.viewMode == 'month') {
      this.generateCalendarGrid();
    }

    setTimeout(() => {
      this.loading = false;
    }, 1000);
  }

  generateCalendarLine(): void {
    const start = this.currentDate.startOf('month');
    const end = this.currentDate.endOf('month');
    const days: dayjs.Dayjs[] = [];

    let current = start;
    while (current.isSameOrBefore(end, 'day')) {
      days.push(current);
      current = current.add(1, 'day');
    }

    this.daysOfMonth = days;
  }

  generateCalendarGrid(): void {
    const startOfMonth = this.currentDate.startOf('month').startOf('week');
    const endOfMonth = this.currentDate.endOf('month').endOf('week');

    const weeks = [];
    let current = startOfMonth;
    while (current.isSameOrBefore(endOfMonth, 'day')) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(current);
        current = current.add(1, 'day');
      }
      weeks.push(week);
    }
    this.weeks = weeks;
  }

  nextMonth() {
    this.loading = true;
    this.currentDate = this.currentDate.add(1, 'month');
    this.initialize();
  }

  prevMonth() {
    this.loading = true;
    this.currentDate = this.currentDate.subtract(1, 'month');
    this.initialize();
  }

  getAgendasForDay(day: dayjs.Dayjs): AgendaData[] {
    return this.agendas.filter(a => dayjs(a.day).isSame(day, 'day'));
  }

  isToday(day: dayjs.Dayjs): boolean {
    return dayjs().isSame(day, 'day');
  }

  isCurrentMonth(day: dayjs.Dayjs): boolean {
    return this.currentDate.month() === day.month();
  }

  onChangeView(viewMode: string) {
    this.loading = true;
    this.viewMode = viewMode;
    this.initialize();
  }

  isMonthEmpty() {
    return !this.daysOfMonth.some(day => this.getAgendasForDay(day).length > 0);
  }
}
