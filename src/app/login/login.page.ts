import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { ApiService, DialogService, RedirectService, StorageService, UserAuth } from '@app/core';
import { environment } from '@env/environment';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class LoginPage implements OnInit {

  appName = environment.appName;
  urlServer = environment.urlServer;
  errorMessage = '';
  userAuthList: UserAuth[] = [];
  EMAILPATTERN = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/i;

  loginForm = new FormGroup({
    email: new FormControl('davithc01@gmail.com', [Validators.required, Validators.pattern(this.EMAILPATTERN)]),
    password: new FormControl('1234', Validators.required),
  });

  validation_messages = {
    'email': [
      { type: 'email', message: 'Email inválido' },
      { type: 'required', message: 'Campo requerido' }
    ],
    'password': [
      { type: 'required', message: 'Campo requerido' }
    ]
  };

  listUserAuthCache: UserAuth[] = [];

  constructor(
    private readonly dialogService: DialogService,
    private readonly apiService: ApiService,
    private readonly storageService: StorageService,
    private readonly redirectService: RedirectService
  ) { }

  ngOnInit(): void {
    this.initialize();
    setTimeout(() => this.initializeConfigProxy(), 1000);
  }

  async initialize() {
    const userAuth = await this.storageService.getUserAuth();
    if(userAuth){
      this.redirectService.redirectTo('/legal-case-list');
    }

    const userAuthList = await this.storageService.getUserAuthList();
    if (userAuthList) {
      this.userAuthList = userAuthList;
    }
  }

  private async initializeConfigProxy(): Promise<void> {
    const config = await this.storageService.getConfig();
    if (!config) {
      await this.storageService.setConfig(this.urlServer);
    }
  }

  async onLogin(): Promise<void> {
    if (this.loginForm.valid) {
      const loadingElement = await this.dialogService.showLoading();
      const { email = '', password = '' } = this.loginForm.value;

      this.apiService.login(email as string, password as string)
        .then(userAuth => userAuth && this.loginSuccess(userAuth, loadingElement))
        .catch(error => {
          loadingElement.dismiss();
          this.dialogService.showMessageError(JSON.stringify(error), 3000);
        });
    }
  }

  async loginSuccess(userAuth: UserAuth, loadingElement: any): Promise<void> {
    const userAuthList = await this.storageService.getUserAuthList() || [];
    const userIndex = userAuthList?.findIndex(u => u.id === userAuth.id);

    if (userIndex !== undefined && userIndex !== -1 && userAuthList) {
      // Mezcla profunda recursiva
      userAuthList[userIndex] = this.deepMerge(
        { ...userAuthList[userIndex] }, // copia existente
        userAuth                       // actualizaciones
      );

      userAuth = userAuthList[userIndex];
    }

    // Asignar color si no tiene
    userAuth.profileColor ??= this.makeColor();

    await this.storageService.setUserAuth(userAuth);
    await this.storageService.setUserAuthList(userAuthList);

    this.apiService.onLogIn();
    loadingElement.dismiss();
    this.goToHome();
  }


  private async goToHome(): Promise<void> {
    this.redirectService.redirectTo('/inicio');
  }

  private deepMerge(target: any, source: any): any {
    for (const key of Object.keys(source)) {
      const sourceValue = source[key];
      const targetValue = target[key];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue)
      ) {
        // Si ambos son objetos, hacer merge recursivo
        target[key] = this.deepMerge(
          targetValue && typeof targetValue === 'object' ? targetValue : {},
          sourceValue
        );
      } else {
        // Si es valor primitivo o array, sobreescribir
        target[key] = sourceValue;
      }
    }
    return target;
  }


  async onShowConfig(): Promise<void> {
    const urlConfigCache = await this.storageService.getConfig();

    this.dialogService.showAlert({
      inputs: [
        { placeholder: this.urlServer, value: urlConfigCache },
        { placeholder: 'Eliminar caché [si/no] ?' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'OK',
          role: 'confirm',
          handler: async (data: any) => {
            if (data?.[0]) {
              this.urlServer = data[0];
              await this.storageService.setConfig(this.urlServer);
            }
            if (data?.[1]?.toUpperCase() === 'SI') {
              await this.storageService.clearCache();
              this.dialogService.showAlert({ message: 'Memoria Cache borrada!!' }, 2000);
              this.urlServer = environment.urlServer;
              await this.storageService.setConfig(this.urlServer);
              this.listUserAuthCache = [];
            }
          }
        }
      ]
    });
  }

  onLoginWithGoogle() { }
  onLoginWithFacebook() { }

  makeColor() {
    const listLength: number = this.userAuthList.length;
    const colors = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'];
    const background = ['#cb4335', '#7d3c98', '#2e86c1', '#138d75', '#28b463', '#d68910', '#ca6f1e', '#ba4a00', '#a93226', '#884ea0', '#2471a3', '#17a589', '#229954', '#d4ac0d'];
    return { color: colors[listLength], background: background[listLength] };
  }

}
