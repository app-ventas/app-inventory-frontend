import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface ScreenSize {
    innerWidth: number,
    isLandscape: boolean,
    isMediumScreen: boolean,
    isSmallScreen: boolean,
}

@Injectable({
    providedIn: 'root',
})
export class ScreenSizeService {
    private readonly screenSizeSubject = new Subject<ScreenSize>();
    public isLandscape: boolean = false;
    public isMediumScreen: boolean = false;
    public isSmallScreen: boolean = false;

    // Observable que emite true si el dispositivo está en modo landscape, false si está en modo portrait
    isLandscape$ = this.screenSizeSubject.asObservable();

    constructor() {
        this.checkScreenSize();
        window.addEventListener('resize', () => this.checkScreenSize());
    }

    // Método para verificar el tamaño de la pantalla y emitir el resultado al observable
    checkScreenSize() {
        this.isLandscape = window.innerWidth > 992;
        this.isSmallScreen = window.innerWidth < 460;
        this.isMediumScreen = window.innerWidth > 460 && window.innerWidth <= 992;

        this.screenSizeSubject.next(
            {   innerWidth: window.innerWidth,
                isLandscape: this.isLandscape,
                isSmallScreen: this.isSmallScreen,
                isMediumScreen: this.isMediumScreen
            });
    }

}
