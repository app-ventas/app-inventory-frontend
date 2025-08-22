import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { StorageService } from '../storage/storage.services';
import { EmailNotify } from '@app/core/models/email-notify';
import { ApiService } from '../api.services/api.service';
import { firstValueFrom } from 'rxjs';
import { UserAuth } from '@app/core/models/user-auth';

@Injectable({
    providedIn: 'root',
})
export class EmailService {

    private readonly apiSendEmail = '/send_email_service.php';

    constructor(
        private readonly storageService: StorageService,
        private readonly apiService: ApiService,
        private readonly http: HttpClient) { }

    async sendEmail(emailNotify: EmailNotify): Promise<any> {
        const userAuth = await this.storageService.getUserAuth() as UserAuth;

        const configProxy = await this.storageService.getConfig();
        const url = `${configProxy}/${this.apiSendEmail}`;
        const data = {
            email: userAuth.email,
            token: userAuth.token,
            ...emailNotify
        }
        try {
            const response = await firstValueFrom(this.http.post(url, data));
            return response;
        } catch (error) {
            this.apiService.handleError(error);
            throw error;
        }
    }
}
