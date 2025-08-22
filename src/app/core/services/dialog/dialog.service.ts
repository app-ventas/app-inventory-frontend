import { Injectable } from '@angular/core';
import { AlertController, ModalController, LoadingController, PopoverController, ToastController, ActionSheetController, AlertOptions, ModalOptions, PopoverOptions, LoadingOptions, ActionSheetButton } from '@ionic/angular';

type Position = "middle" | "top" | "bottom";

@Injectable({
  providedIn: 'root',
})
export class DialogService {

  toastError: HTMLIonToastElement | undefined;
  toastSuccess: HTMLIonToastElement | undefined;
  networkStatus: boolean = true;

  constructor(
    private readonly alertCtrl: AlertController,
    private readonly modalCtrl: ModalController,
    private readonly loadingCtrl: LoadingController,
    private readonly popoverCtrl: PopoverController,
    private readonly toastCtrl: ToastController,
    private readonly actionSheetCtrl: ActionSheetController
  ) {

  }

  public async showAlert(opts?: AlertOptions, timeout?: number): Promise<HTMLIonAlertElement> {
    const alertCreate = await this.alertCtrl.create(opts);
    await alertCreate.present();

    if (timeout) {
      setTimeout(() => {
        alertCreate.dismiss();
      }, timeout);
    }

    return alertCreate;
  }

  public async showErrorAlert(
    opts?: AlertOptions,
    timeout: number | undefined = undefined
  ): Promise<HTMLIonAlertElement> {
    const defaultOpts: AlertOptions = {
      header: 'Error',
      buttons: ['OK'],
    };
    opts = { ...defaultOpts, ...opts };
    return this.showAlert(opts, timeout);
  }

  public async showInputAlert(opts?: AlertOptions): Promise<any> {
    const promise = new Promise((resolve, reject) => {
      const defaultOpts: AlertOptions = {
        header: 'Input',
        inputs: [],
        buttons: [
          {
            text: 'Cancel',
            handler: (data) => {
              resolve(data);
            },
          },
          {
            text: 'Submit',
            handler: (data) => {
              resolve(data);
            },
          },
        ],
      };
      opts = { ...defaultOpts, ...opts };
      this.showAlert(opts);
    });
    return promise;
  }

  public async showModal(opts: ModalOptions): Promise<HTMLIonModalElement> {
    const modal = await this.modalCtrl.create(opts);
    await modal.present();
    return modal;
  }

  public async showPopover(
    opts: PopoverOptions
  ): Promise<HTMLIonPopoverElement> {
    const popover = await this.popoverCtrl.create(opts);
    await popover.present();
    return popover;
  }

  public async showLoading(
    opts?: LoadingOptions
  ): Promise<HTMLIonLoadingElement> {

    const defaultOpts: LoadingOptions = {
      message: 'Cargando...',
    };
    opts = { ...defaultOpts, ...opts };
    const loading = await this.loadingCtrl.create(opts);
    await loading.present();
    return loading;
  }

  async showMessageSuccess(message: string,
    duration: number | undefined = 2000,
    position: Position = 'top',
    color: string = 'success') {

    const auxClass = this.toastError || this.toastSuccess ? 'margin-top-3' : '';

    this.toastSuccess = await this.toastCtrl.create({
      message: message,
      icon: 'checkmark-circle-outline',
      duration: duration,
      color: color,
      position: position,
      positionAnchor: "header",
      cssClass: `${auxClass} ion-text-center  custom-toast-${color}-constrant`
    });

    this.toastSuccess.present();
    return this.toastSuccess;
  }

  async showMessageError(message: any,
    duration: number | undefined = 2000,
    position: "middle" | "top" | "bottom" | undefined = 'top',
    color: string = 'danger') {
    let showText = '';
    if (typeof message === 'string') {
      if (message.indexOf('"statusText":"Unauthorized"') !== -1) return;
      showText = message;
    }
    else if (typeof message.message !== 'undefined') {
      showText = message.message;
    }

    this.toastError = await this.toastCtrl.create({
      message: showText,
      duration: duration,
      color: color,
      position: position,
      positionAnchor: "header",
      cssClass: `ion-text-center custom-toast-${color}-constrant`
    });
    this.toastError.present();

    setTimeout(() => {
      this.toastError = undefined;
    }, duration);
  }

  async showMessageWarning(message: string,
    duration: number | undefined = 2000,
    position: "middle" | "top" | "bottom" | undefined = 'top',
    color: string = 'warning') {

    this.toastError = await this.toastCtrl.create({
      message: message,
      duration: duration,
      color: color,
      position: position,
      positionAnchor: "header",
      cssClass: `ion-text-center custom-toast-warning-constrant`
    });
    this.toastError.present();

    setTimeout(() => {
      this.toastError = undefined;
    }, duration);
  }

  public async showActionSheet(buttons: ActionSheetButton[], header?: string) {
    const actionSheet = await this.actionSheetCtrl.create({
      header: header,
      buttons: buttons
    });
    await actionSheet.present();
  }

  sleep(timeout: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(); // Resuelve la promesa después del tiempo especificado
      }, timeout);
    });
  }

}
