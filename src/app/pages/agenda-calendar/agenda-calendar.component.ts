import { Component, OnInit } from '@angular/core';
import 'moment/locale/es';
import * as moment from 'moment';

moment.locale('es');

@Component({
  selector: 'app-agenda-calendar',
  templateUrl: './agenda-calendar.component.html',
  styleUrls: ['./agenda-calendar.component.scss'],
})
export class AgendaCalendarComponent  implements OnInit {

  constructor() { }

  ngOnInit() {}

}
