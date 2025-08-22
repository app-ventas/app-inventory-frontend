import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService, DialogService, ProcessType } from '@app/core';
import { ModalController, IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-new-process-name-component',
  templateUrl: './new-process-name.component.html',
  styleUrls: ['./new-process-name.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule]
})
export class NewProcessNameComponent implements OnInit {

  processTypeList: ProcessType[] = [];

  processForm = new FormGroup({
    name: new FormControl('', Validators.required),
    type: new FormControl('', Validators.required),
  });

  constructor(
    private readonly modalCtrl: ModalController,
    private readonly apiService: ApiService,
    private readonly dialogService: DialogService) {
  }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {
    
    const processTypeList = await this.apiService.getProcessType().catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });

    if (processTypeList) {
      this.processTypeList = processTypeList;
    }
  }

  onConfirm() {
    if (this.processForm.valid) {
      const name = this.processForm.value.name;
      const type = this.processForm.value.type;
      this.modalCtrl.dismiss({ name, type });
    }
  }

  onCancel() {
    this.modalCtrl.dismiss();
  }
}
