import { Pipe, PipeTransform } from '@angular/core';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import * as moment from 'moment';
import 'moment/locale/es';  // Importa el paquete de idioma español

@Pipe({
  name: 'Fecha',
  standalone: true
})
export class DateFormatPipe implements PipeTransform {
  transform(value: any): string {
    return formatDate(value);
  }
}

export function formatDate(value: any): string {
  let dateItem;
  if (!value) return '';

  if (typeof value == 'object' && value.day && value.month && value.year) {
    // Caso NgbDateStruct { day, month, year }
    dateItem = moment({
      year: value.year,
      month: value.month - 1, // moment usa 0-based para meses
      day: value.day
    });
  }
  else if (typeof value == 'object' && value.getTime) {
    dateItem = moment(value.getTime());
  } else if (typeof value === 'number' && !isNaN(value)) {
    dateItem = moment(value);
  } else if (moment(value, 'YYYY-MM-DD', true).isValid()) {
    dateItem = moment(value, 'YYYY-MM-DD', true);
  } else if (moment(value, 'DD/MM/YYYY', true).isValid()) {
    dateItem = moment(value, 'DD/MM/YYYY', true);
  }
  moment.locale('es'); // Establece el idioma español

  // Formato colombiano: DD/MMM/YYYY DD: día, MMM: mes en letras
  if (dateItem) {
    return dateItem?.format('DD/MMM/YYYY').replace(/\b\w/g, l => l.toUpperCase()).replace('.', '');
  }
  else {
    return '';
  }

}

export function formatIsoDate(value: any): string {
  if (!value) return '';

  let dateItem: moment.Moment | null = null;

  if (typeof value === 'object' && value.day && value.month && value.year) {
    // Caso NgbDateStruct { day, month, year }
    dateItem = moment({
      year: value.year,
      month: value.month - 1, // moment usa 0-based para meses
      date: value.day
    });
  } else if (typeof value === 'object' && typeof value.getTime === 'function') {
    dateItem = moment(value.getTime());
  } else if (typeof value === 'number' && !isNaN(value)) {
    dateItem = moment(value);
  } else if (moment(value, 'YYYY-MM-DD', true).isValid()) {
    dateItem = moment(value, 'YYYY-MM-DD', true);
  } else if (moment(value, 'DD/MM/YYYY', true).isValid()) {
    dateItem = moment(value, 'DD/MM/YYYY', true);
  }

  // Retorna en formato ISO para MySQL
  return dateItem ? dateItem.format('YYYY-MM-DD') : '';
}

export function formatStringToNgbDateStruct(
  expirationDate: string | null | undefined | NgbDateStruct
): NgbDateStruct | undefined {
  if (!expirationDate) return undefined;

  // Si ya viene como NgbDateStruct, lo devolvemos directo
  if (typeof expirationDate === 'object' && 'year' in expirationDate && 'month' in expirationDate && 'day' in expirationDate) {
    return expirationDate;
  }

  let dateItem: moment.Moment | null = null;

  // Si es string, intentamos parsearlo
  if (typeof expirationDate === 'string') {
    if (moment(expirationDate, 'YYYY-MM-DD', true).isValid()) {
      dateItem = moment(expirationDate, 'YYYY-MM-DD', true);
    } else if (moment(expirationDate, 'DD/MM/YYYY', true).isValid()) {
      dateItem = moment(expirationDate, 'DD/MM/YYYY', true);
    } else if (moment(expirationDate).isValid()) {
      // Fallback: intento flexible
      dateItem = moment(expirationDate);
    }
  }

  if (!dateItem) return undefined;

  return {
    day: dateItem.date(),
    month: dateItem.month() + 1, // moment usa meses 0-based
    year: dateItem.year()
  };
}
