import { Injectable } from '@angular/core';
import { CanActivate } from '@angular/router';
import { RedirectService, StorageService } from '@app/core/services';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(
    private readonly redirectService: RedirectService,
    private readonly storageService: StorageService
  ) { }

  public async canActivate(): Promise<boolean> {
    
    const userAuth = await this.storageService.getUserAuth();
    if (userAuth) {
      return true;
    }
    this.redirectService.redirectTo('/login');
    return false;
  }
}
