import { Component, ErrorHandler, ViewChild } from '@angular/core';
import { IonicModule, IonicRouteStrategy, IonMenu, PopoverController } from '@ionic/angular';
import { ApiService, DialogService, GlobalErrorHandlerService, OrgAuth, RedirectService, StorageService, UserAuth } from './core';
import { NavigationStart, Router, RouteReuseStrategy, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LayoutService } from './core/services/layout.service/layout.service';
import { GoogleCalendarAuthService } from './core/services/google-calendar-auth/google-calendar-auth.service';
import tippy from 'tippy.js';
import { UiCleanerService } from './core/services/ui-cleaner-service/ui-cleaner-service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandlerService,
    }
  ],
  imports: [
    IonicModule,
    RouterModule,
    CommonModule
  ]
})
export class AppComponent {

  @ViewChild(IonMenu, { static: false }) menu: IonMenu | undefined;
  orgAuth!: OrgAuth;
  userAuth!: UserAuth;
  currentPage: string = 'folder';

  public appPages = [
    { id: 1, title: 'Inicio', url: '/inicio', icon: 'home' },
    { id: 2, title: 'Expedientes', url: '/legal-case-list', icon: 'albums' },
    { id: 3, title: 'Clientes', url: '/client-list', icon: 'people' },
    { id: 4, title: 'Notificaciones', url: '/folder/outbox', icon: 'paper-plane' },
    { id: 5, title: 'Mis Turnos', url: '/mis-turnos', icon: 'clipboard' },
    { id: 6, title: 'Ventas', url: '/ventas', icon: 'cash' },
    { id: 7, title: 'Agenda', url: '/agenda-calendar', icon: 'calendar-clear' },
  ];

  public adminPages = [
    { id: 8, title: 'Lista de productos', url: '/configuracion/catalogo', icon: 'cube' },
    { id: 9, title: 'Lista de servicios', url: '/configuracion/servicios', icon: 'bookmark' },
    { id: 10, title: 'Inventario', url: '/inventario', icon: 'archive' },
  ];

  public isMenuCompact = false;
  tippyInstances: any[] = [];

  constructor(
    private readonly storageService: StorageService,
    private readonly redirectService: RedirectService,
    private readonly dialogService: DialogService,
    private readonly apiService: ApiService,
    private readonly layoutService: LayoutService,
    private readonly googleCalendarAuthService: GoogleCalendarAuthService,
    private readonly uiCleanerService: UiCleanerService
  ) {

    this.redirectService.paginationChange$.subscribe((currentPage) => {
      this.currentPage = currentPage;
    });

    this.redirectService.logout$.subscribe(() => {
      this.onLogout();
    });

    this.layoutService.compactMenu$.subscribe(value => {
      this.isMenuCompact = value;
      this.disableToolTip();
    });

    this.initialize();

  }

  initialize() {
    this.checkOAuthResponse();
    this.initializeEvents();
    this.initializeUserAuth();
    this.uiCleanerService.cleanupUi();
  }

  initializeUserAuth() {
    this.storageService.getUserAuth().then(userAuth => {
      if (userAuth) {
        this.userAuth = userAuth;
        this.orgAuth = userAuth.orgAuth!;
        console.log('User Auth retrieved:', userAuth);
        this.initializeKeyValue();
      }
    }).catch(error => {
      console.error('Error retrieving User Auth:', error);
    });
  }

  initializeKeyValue() {
    this.apiService.getKeyValueList().then(list => {
      this.storageService.setKeyValueList(list);
    })
  }

  initializeEvents() {

    this.apiService.login$.subscribe(async () => {
      const userAuth = await this.storageService.getUserAuth();
      if (userAuth) {
        this.userAuth = userAuth;
        this.orgAuth = userAuth.orgAuth!;
        console.log('User Auth retrieved:', userAuth);
        this.initializeKeyValue();
      }
    });
  }

  goToRouterLink(url: string) {
    this.redirectService.redirectTo(url);
  }

  async presentAlerLogout() {
    const alert = await this.dialogService.showAlert({
      header: '¿Seguro que desea cerrar la sesión?',
      subHeader: '',
      message: 'Esta acción cerrará su sesión actual.',
      buttons: [
        {
          text: 'Cancelar',
          cssClass: "alert-button-cancel",
          role: 'cancel',
          handler: () => { },
        },
        {
          text: 'Cerrar sesión',
          cssClass: 'alert-success-confirm',
          handler: () => {
            this.onLogout();
          },
        },
      ],
    });

    await alert.present();
  }

  async onLogout() {
    // Eliminar datos de caché
    await this.storageService.removeUserAuth();

    // Redirigir a la página de login
    setTimeout(() => {
      this.redirectService.redirectTo('login');
      this.dialogService.showMessageSuccess('Sesión finalizada exitosamente');
    }, 1000);
  }

  toggleMenuCompact() {
    this.isMenuCompact = !this.isMenuCompact;
    this.disableToolTip();
  }

  async checkOAuthResponse() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      await this.googleCalendarAuthService.getAccessTokenFromCode(code);
    }
  }

  initializeToolTip() {
    this.tippyInstances = [];
    const allPages = [...this.appPages, ...this.adminPages, ...[{ id: 'close-session', title: 'Cerrar sesión' }]];
    allPages.forEach(({ id, title }) => {
      setTimeout(() => {
        const element = document.querySelector("#button-menu-" + id) as HTMLElement;
        const instance = tippy(element, {
          content: title,
          placement: 'right',
          animation: 'scale',
          duration: [150, 0]
        });
        this.tippyInstances.push(instance);



      }, 100);
    });

  }

  disableToolTip() {
    if (this.isMenuCompact) {
      this.initializeToolTip();
    }
    else {
      this.tippyInstances?.forEach((t: any) => t.destroy());
    }

  }
}
