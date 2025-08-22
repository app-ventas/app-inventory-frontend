import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

import * as CryptoJS from 'crypto-js';
import { StorageService } from '../storage/storage.services';
import { Location } from '@angular/common';
import { Router } from '@angular/router';

const SECRET_KEY = 'clave-secreta-123456'; // Usa una clave segura y oculta en variables de entorno

@Injectable({
    providedIn: 'root',
})
export class RedirectService {

    //Change Page method
    private readonly paginationChange = new Subject<string>();
    paginationChange$ = this.paginationChange.asObservable();


    //login method
    private readonly logoutSubject = new Subject<void>();
    logout$ = this.logoutSubject.asObservable();

    constructor(
        private readonly router: Router, 
        private readonly location: Location,
        private readonly storageServices: StorageService
    ) { }

    async redirectTo(page: string, data?: any, reload?: boolean, disableBack?: boolean) {
        
        await this.storageServices.setParamsPage(data ? { page, data } : undefined);
        
        this.paginationChange.next(page);

        this.router.navigate([page], { state: { data }, replaceUrl: true }).then(() => {
            if (disableBack) {
                // Reemplaza la entrada actual en el historial para que no haya "página previa"
                this.location.replaceState(page);
            }
            if (reload) {
                window.location.reload();
            }
        });
    }


    encryptParams(data: any): string {
        const jsonString = JSON.stringify(data); // Convertir objeto a string JSON
        const encrypted = CryptoJS.AES.encrypt(jsonString, SECRET_KEY).toString(); // Cifrar con AES
        return encodeURIComponent(encrypted); // Codificar para URL
    }

    decryptParams(encryptedString: string): any {
        const decodedString = decodeURIComponent(encryptedString); // Decodificar desde la URL
        const bytes = CryptoJS.AES.decrypt(decodedString, SECRET_KEY); // Descifrar con AES
        const jsonString = bytes.toString(CryptoJS.enc.Utf8); // Convertir a string UTF-8
        return jsonString ? JSON.parse(jsonString) : null; // Convertir a objeto JSON
    }

    reloadApp(href?: string) {
        location.href = href ?? ''
    }

    async goToHome() {
        await this.redirectTo('/client-list')
    }
    
    async goToLogin() {
        await this.redirectTo('/login')
    }

    onLogIn() {
        this.logoutSubject.next();
    }
}
