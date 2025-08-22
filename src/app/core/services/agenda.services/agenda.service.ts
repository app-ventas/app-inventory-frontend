import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService, StorageService, UserAuth } from '@app/core';
import { GoogleCalendarAuthService } from '../google-calendar-auth/google-calendar-auth.service';

export interface AgendaData {
  description?: string;
  comments?: string;
  subject: string;
  cc?: string;
  cco?: string;
  day: string; // formato: YYYY-MM-DD
  time: string;  // formato: HH:mm:ss
  location?: string;
  durationMinutes: number;
  clientId?: number;
  stepId?: number;
  userId?: number;
  reminderEnabled: boolean;
  reminderTime: number;
}

@Injectable({
  providedIn: 'root'
})
export class AgendaService {

  private readonly apiSaveAgendaUrl = '/save-agenda.php';
  private readonly apiGetAgendaUrl = '/get-agenda.php';
  userAuth!: UserAuth;

  constructor(
    private readonly http: HttpClient,
    private readonly storageService: StorageService,
    private readonly apiService: ApiService,
    private readonly googleCalendarAuthService: GoogleCalendarAuthService
  ) {
  }

  async sendAgenda(agendaData: AgendaData) {


    try {

      const configProxy = await this.storageService.getConfig();
      const url = `${configProxy}/${this.apiSaveAgendaUrl}`;

      const response: any = await firstValueFrom(this.http.post(url, agendaData));
      if (response && response.status == 'inserted') {
        await this.saveAgendaOnline(agendaData, response.id);
      }

      return response;

    } catch (error: any) {
      this.apiService.handleErrors(error);
    }

    return undefined;
  }

  async saveAgendaOnline(agendaData: AgendaData, id: string) {

    try {
      const result = await this.googleCalendarAuthService.createGmailEvent(agendaData, id);
      if (!result) {
        throw new Error('Error al sincronizar la agenda');
      }
    } catch (error: any) {
      const msg = error instanceof Error ? error.message : JSON.stringify(error);
      throw new Error(`Error al sincronizar la agenda: ${msg}`);
    }
  }

  async getAgendas(userAuth: UserAuth, clientId: number | undefined, startDate: string, endDate: string): Promise<AgendaData[]> {
    const payload = {
      email: userAuth.email,
      token: userAuth.token,
      startDate,
      endDate,
      clientId,
    };

    const configProxy = await this.storageService.getConfig();
    const url = `${configProxy}/${this.apiGetAgendaUrl}`;

    return firstValueFrom(this.http.post<AgendaData[]>(url, payload));
  }


}
