import { Storage } from '@ionic/storage-angular';
import { AuthTokenData, KeyValueList, Process, UserAuth } from '@app/core';
import { Inject, Injectable } from '@angular/core';

const PREFIX = 'appjs1-';
const USER_AUTH = PREFIX + 'UserAuth';
const USER_AUTH_LIST = PREFIX + 'UserAuthList';
const CLIENT_LIST = PREFIX + 'Clients';
const CONFIG = PREFIX + 'config';
const PARAM_PAGES = PREFIX + 'paramPages';
const PROCESS_LIST = PREFIX + 'Process';
const REDIRECT_AGENDA_TOKEN = PREFIX + 'redirectAgendaToken';
const GMAIL_ACCESS_TOKEN = PREFIX + 'setGmailAccessToken';
const KEY_VALUE_LIST = PREFIX + 'keyValueList';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  private _storage: Storage | null = null;

  constructor(@Inject(Storage) private readonly storage: Storage) { }

  async initialize() {
    // Si se usa, define drivers aquí: await this.storage.defineDriver(/*...*/);
    this._storage = await this.storage.create();
  }

  //User authentication
  async setUserAuth(value: UserAuth) {
    await this.storageInitialized();
    await this._storage!.set(USER_AUTH, value);

    const userAuthList = await this.getUserAuthList();
    const existingUserAuth = userAuthList?.findIndex(u => u.id === value.id);
    if (userAuthList) {
      if (existingUserAuth && existingUserAuth !== -1) {
        userAuthList[existingUserAuth] = value;
      } else {
        userAuthList?.push(value);
      }
      await this.setUserAuthList(userAuthList);
    }
    return value;
  }

  async getUserAuth(): Promise<UserAuth | undefined> {
    await this.storageInitialized();
    return this._storage?.get(USER_AUTH);
  }

  async removeUserAuth() {
    await this.storageInitialized();
    await this._storage?.remove(USER_AUTH);
  }

  //User authentication
  async setUserAuthList(value: UserAuth[]) {
    await this.storageInitialized();
    await this._storage!.set(USER_AUTH_LIST, value);
    return value;
  }

  async getUserAuthList(): Promise<UserAuth[] | undefined> {
    await this.storageInitialized();
    return this._storage?.get(USER_AUTH_LIST);
  }

  async pushUserAuthList(userAuth: UserAuth) {
    const userAuthList = await this.getUserAuthList() || [];
    const findIndex = userAuthList.findIndex(u => u.id === userAuth.id);
    if (findIndex !== -1) {
      userAuthList[findIndex] = userAuth;
    } else {
      userAuthList.push(userAuth);
    }
    await this.setUserAuthList(userAuthList);
  }

  async removeUserAuthList() {
    await this.storageInitialized();
    await this._storage?.remove(USER_AUTH_LIST);
  }

  async removeAllData(userAuth: UserAuth) {
    await this.storageInitialized();
    const keyClient = `${CLIENT_LIST}-id-${userAuth?.id}`;
    await this._storage?.remove(keyClient);
  }

  async clearCache() {
    await this.storageInitialized();
    await this.storage.clear();
    console.log('Cache cleared');
  }

  //Config
  async setConfig(value: string) {
    await this.storageInitialized();
    return this._storage?.set(CONFIG, value);
  }

  async getConfig(): Promise<string | undefined> {
    await this.storageInitialized();
    return this._storage?.get(CONFIG);
  }

  //ParamsPage
  async setParamsPage(value: any) {
    await this.storageInitialized();
    return this._storage?.set(PARAM_PAGES, value);
  }

  async getParamsPage(): Promise<any> {
    await this.storageInitialized();
    return this._storage?.get(PARAM_PAGES);
  }

  //Redirect Agenda Token Param
  async setRedirectAgendaToken(value: any) {
    await this.storageInitialized();
    return this._storage?.set(REDIRECT_AGENDA_TOKEN, value);
  }

  async getRedirectAgendaToken(): Promise<any> {
    await this.storageInitialized();
    return this._storage?.get(REDIRECT_AGENDA_TOKEN);
  }

  //Gmail AccessToken
  async setGmailAccessToken(authTokenData: AuthTokenData): Promise<void> {
    await this.storageInitialized();
    await this._storage?.set(GMAIL_ACCESS_TOKEN, authTokenData);
  }

  async getGmailAccessToken(): Promise<AuthTokenData> {
    await this.storageInitialized();
    return this._storage?.get(GMAIL_ACCESS_TOKEN);
  }

  //return Processes
  async getProcesses(userAuth: UserAuth): Promise<Process[]> {
    await this.storageInitialized();
    const key = `${PROCESS_LIST}-id-${userAuth?.id}`;
    return this._storage ? this._storage.get(key).then(data => data ?? []) : Promise.resolve([]);
  }

  async pushProcess(userAuth: UserAuth, process: Process, processId: number) {
    await this.storageInitialized();
    let processes = await this.getProcesses(userAuth);
    const selectedIndex = processes.findIndex((pr) => pr.id == processId);
    if (selectedIndex !== -1) {
      processes[selectedIndex] = process;
    } else {
      processes.push(process);
    }

    const key = `${PROCESS_LIST}-id-${userAuth?.id}`;
    return this._storage?.set(key, processes);
  }

  private async storageInitialized() {
    this._storage ??= await this.storage.create();
  }


  //key value list
  async setKeyValueList(data: KeyValueList[]) {
    await this.storageInitialized();
    return this._storage?.set(KEY_VALUE_LIST, data);
  }

  async getKeyValueList(): Promise<KeyValueList[] | undefined> {
    await this.storageInitialized();
    return this._storage?.get(KEY_VALUE_LIST);
  }

  async pushKeyValueList(keyItem: KeyValueList) {
    await this.storageInitialized();
    const keyValueList = await this.getKeyValueList();
    if (keyValueList) {
      const existingItemIndex = keyValueList.findIndex(item => item.keyItem === keyItem.keyItem);
      if (existingItemIndex !== -1) {
        keyValueList[existingItemIndex] = keyItem;
      } else {
        keyValueList.push(keyItem);
      }
      await this.setKeyValueList(keyValueList);
    }
  }

}
