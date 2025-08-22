import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AgendaData } from '../agenda.services/agenda.service';
import { StorageService } from '../storage/storage.services';
import { environment } from '@env/environment';

export interface AuthTokenData {
    accessToken: string;
    expiresInSeconds: number;
    refreshToken: string;
    expiresAt: number;
}

@Injectable({
    providedIn: 'root',
})
export class GoogleCalendarAuthService {

    private readonly clientId = "environment.googleAuth.clientId";
    private readonly clientSecret = "environment.googleAuth.clientSecret";
    private readonly redirectUri = "environment.googleAuth.redirectUri";
    private readonly scope = "environment.googleAuth.scope";

    constructor(
        private readonly http: HttpClient,
        private readonly storageService: StorageService
    ) {
    }

    /** Redirige al usuario para que se autentique en Google */
    login() {
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${this.clientId}` +
            `&redirect_uri=${this.redirectUri}` +
            `&response_type=code` +
            `&scope=${encodeURIComponent(this.scope)}` +
            `&access_type=offline` + // para obtener refresh_token
            `&prompt=consent`;

        window.location.href = authUrl;
    }

    async getAccessTokenFromCode(code: string) {

        if (!code) {
            throw new Error('No se recibió el código de autorización');
        }

        const body = new URLSearchParams({
            code,
            client_id: this.clientId,
            client_secret: this.clientSecret,
            redirect_uri: this.redirectUri,
            grant_type: 'authorization_code',
        });

        const response: any = await firstValueFrom(
            this.http.post('https://oauth2.googleapis.com/token', body.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            })
        );

        const { access_token, refresh_token, expires_in } = response;

        const expiresAt = Date.now() + expires_in * 1000; // Tiempo actual + duración del token

        const authTokenData: AuthTokenData = {
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresInSeconds: expires_in,
            expiresAt: expiresAt
        };

        await this.storageService.setGmailAccessToken(authTokenData);
        return authTokenData;
    }

    async getAgendaCloud(): Promise<any> {
        try {
            await this.getValidAccessToken();

            const { accessToken } = await this.storageService.getGmailAccessToken();

            if (!accessToken) {
                throw new Error('No se encontró el token');
            }

            const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Error al obtener eventos: ${errorData.error?.message || response.statusText}`);
            }

            return await response.json();
        } catch (err: any) {
            throw new Error('Error al obtener eventos: ' + err.message);
        }
    }


    /** Crea un evento en el calendario principal del usuario */
    async createGmailEvent(agendaData: AgendaData, id: string): Promise<any> {

        await this.getValidAccessToken();

        const gmailAccessToken = await this.storageService.getGmailAccessToken();
        const { accessToken } = gmailAccessToken;

        const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
        const startDate = new Date(`${agendaData.day}T${agendaData.time}:00`);

        // Duración en milisegundos
        const endDate = new Date(startDate.getTime() + (agendaData.durationMinutes * 60 * 1000));

        // Opcional: ajustar zona horaria manual si no usas `Z`
        const timeZone = 'America/Bogota';

        const startISO = startDate.toISOString(); // ej: 2025-06-22T10:00:00.000Z
        const endISO = endDate.toISOString();     // ej: 2025-06-22T11:00:00.000Z

        const attendeesCCList = agendaData.cc ?? '';

        const attendees: string[] = ['davithc01@gmail.com'];

        const body = {
            summary: agendaData.subject,
            description: agendaData.description ?? '',
            location: agendaData.location ?? '',
            start: {
                dateTime: startISO,
                timeZone: timeZone, // cambia según ubicación
            },
            end: {
                dateTime: endISO,
                timeZone: timeZone,
            },
            attendees: attendees,
            extendedProperties: {
                private: {
                    source: 'app-juridica', // << Etiqueta de app
                    agendaId: id             // Guarda ID interno 
                }
            }
        };

        const headers = new HttpHeaders({
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        });

        return await firstValueFrom(this.http.post(url, body, { headers }));
    }

    async refreshAccessToken(refreshToken: string): Promise<string | null> {

        const body = new URLSearchParams({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
        });

        try {
            const response: any = await firstValueFrom(
                this.http.post('https://oauth2.googleapis.com/token', body.toString(), {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                })
            );

            const { access_token, expires_in, refreshToken } = response;

            const authTokenData: AuthTokenData = {
                accessToken: access_token,
                expiresInSeconds: expires_in,
                refreshToken: refreshToken,
                expiresAt: Date.now() + expires_in * 1000, // convierte a timestamp en ms
            };

            await this.storageService.setGmailAccessToken(authTokenData);

            return access_token;

        } catch (err) {
            console.error('Error al refrescar token', err);
            return null;
        }
    }

    async getValidAccessToken(): Promise<string | null> {

        const { accessToken, expiresAt, refreshToken } = await this.storageService.getGmailAccessToken();

        // Si no hay token o expiró
        if (!accessToken || !expiresAt || !refreshToken) {
            //this.login();
        }
        else if (Date.now() >= expiresAt) {
            // Invoca refreshAccessToken()
            const newAccessToken = await this.refreshAccessToken(refreshToken);
            return newAccessToken;
        }

        return accessToken;
    }




}
