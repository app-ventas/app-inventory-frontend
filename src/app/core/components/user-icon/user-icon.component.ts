import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { UserAuth } from '@app/core/models/user-auth';
import { StorageService } from '@app/core/services';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-user-icon',
  templateUrl: './user-icon.component.html',
  styleUrls: ['./user-icon.component.scss'],
  imports: [CommonModule, IonicModule]
})
export class UserIconComponent  implements OnInit {

  @Input() userAuth!: UserAuth;
  @Input() size: number = 5;

  constructor(
    private readonly storageService: StorageService
  ) { }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {
    if(!this.userAuth) {
      this.userAuth = await this.storageService.getUserAuth() as UserAuth;
    }
  }

}
