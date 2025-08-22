import { Injectable } from '@angular/core';
import { Router, NavigationStart } from '@angular/router';
import { PopoverController, ModalController, ToastController } from '@ionic/angular';

@Injectable({
  providedIn: 'root'
})
export class UiCleanerService {

  constructor(
    private readonly router: Router,
    private readonly popoverCtrl: PopoverController,
    private readonly modalCtrl: ModalController,
    private readonly toastCtrl: ToastController
  ) {
    // Escuchar todos los cambios de ruta
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.cleanupUi();
      }
    });
  }

  /**
   * Cierra todos los elementos UI abiertos (popovers, modales, toasts)
   */
  async cleanupUi() {
    try {
      await this.popoverCtrl.dismiss(null, undefined).catch(() => {});
      await this.modalCtrl.dismiss(null, undefined).catch(() => {});
      const activeToast = await this.toastCtrl.getTop();
      if (activeToast) {
        await this.toastCtrl.dismiss();
      }
    } catch (err) {
      console.warn('UiCleanerService cleanup error:', err);
    }
  }
}
