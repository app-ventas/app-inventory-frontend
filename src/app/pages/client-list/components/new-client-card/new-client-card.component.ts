import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ModalController, IonicModule } from '@ionic/angular';
import { ApiService, Client, DialogService, Process, RedirectService, StorageService, UserAuth } from '@app/core';

@Component({
  selector: 'app-new-client-card',
  templateUrl: './new-client-card.component.html',
  styleUrls: ['./new-client-card.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IonicModule]
})
export class NewClientCardComponent implements OnInit {

  client: Client = { id: new Date().getTime(), name: '', state: 'A', balance: 0, email: '', identificationNumber: '', identificationType: '', legalCasesIds: [] };
  isNew = true;
  userAuth: UserAuth | undefined;
  services: Process[] = [];

  clientForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    processId: new FormControl(''),
    documentType: new FormControl('', [Validators.required]),
    documentNumber: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email])
  });

  hasChangeName = false;
  clientId: number | undefined;

  private readonly storageService = inject(StorageService);
  private readonly dialogService = inject(DialogService);
  private readonly apiService = inject(ApiService);
  private readonly modalCtrl = inject(ModalController);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly redirectService = inject(RedirectService);

  ngOnInit() {
    this.initialize();
  }

  async initialize() {
    this.userAuth = await this.storageService.getUserAuth();

    let response = await this.apiService.getProcessList().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response && response.processList) {
      this.services = response.processList;
    }
    if (!this.services || this.services.length === 0) {
      this.clientForm.get('processId')?.disable();
    } else {
      this.clientForm.get('processId')?.enable();
    }

    // Retrieve parameters from the URL
    this.getQueryParams();
  }

  async getQueryParams() {

    this.activatedRoute.queryParams.subscribe(async (params) => {
      this.clientId = params['clientId'];

      if (this.clientId) {
        await this.initializeClient();
      }
    });
  }

  async initializeClient() {
    const client = await this.apiService.getClientById(this.clientId as number).catch((e) =>
      this.dialogService.showMessageError(JSON.stringify(e))
    );
    if (client) {
      this.client = client;
    }
    this.isNew = false;
    this.clientForm.get('name')?.setValue(this.client.name);
  }

  onInputName(event: any) {
    this.hasChangeName = true;
  }

  validateSaveClient() {
    if (this.clientForm.valid) {
      if (!this.isNew && !this.hasChangeName) {
        this.closeModal();
        return;
      }
      this.saveClient();
    }
  }

  async saveClient() {
    const name = this.clientForm.value.name ?? '';
    const hasValidateName = !this.hasChangeName || await this.validateChangeName(name);

    if (!hasValidateName) return;

    this.client.name = name;
    this.client.email = this.clientForm.value.email ?? '';
    this.client.identificationNumber = this.clientForm.value.documentNumber ?? '';
    this.client.identificationType = this.clientForm.value.documentType ?? '';
    const processId = this.clientForm.value.processId;
    const clientId = this.client.id;

    const response = await this.apiService.saveClient(this.client).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (response) {
      const dataResponse = response['saveClient-' + clientId];
      if (dataResponse) {
        this.dialogService.showMessageSuccess('Cliente guardado correctamente');
        const data = dataResponse['insert'] ?? dataResponse['update'];
        this.client.id = Number(data['id']);
        await this.modalCtrl.dismiss({ 'client': this.client, 'action': 'confirm', 'processId': processId });
      }
      else {
        this.dialogService.showMessageError('Error al guardar el cliente');
      }
    }
  }

  async closeModal() {
    await this.modalCtrl.dismiss(null, 'cancel');
  }

  async validateChangeName(name: string): Promise<boolean> {
    const clients = await this.apiService.getClients().catch((e) =>
      this.dialogService.showMessageError(JSON.stringify(e))
    );;
    const indexClient = clients?.findIndex((client) => {
      return client.name.toLocaleLowerCase().trim() == name.toLocaleLowerCase().trim();
    });

    if (indexClient != -1) {
      this.closeModal();
      this.dialogService.showErrorAlert({
        header: 'Error nombre duplicado',
        message: 'El nombre ' + name + ' ya se encuentra en uso, por favor indica otro nombre',
        backdropDismiss: false,
        buttons: [
          {
            text: 'Cerrar',
            cssClass: "alert-medium-confirm",
            role: 'cancel',
            handler: () => { },
          },
        ]
      });

      return false;
    }

    return true;
  }

  goToClientDetail(clientId: number) {
    this.redirectService.redirectTo('tabs/client-detail', { clientId: clientId });
  }
}
