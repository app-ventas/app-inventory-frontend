import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogService, TemplateFile, TemplateService } from '@app/core';
import { PreviewDataParamsComponent } from '@app/pages/preview-data-params/preview-data-params.component';
import { IonicModule, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-select-template',
  templateUrl: './select-template.component.html',
  styleUrls: ['./select-template.component.scss'],
  standalone: true,
  imports: [
    CommonModule, IonicModule, FormsModule, ReactiveFormsModule,
    PreviewDataParamsComponent]
})
export class SelectTemplateComponent implements OnInit {

  @Input() typeFile: 'notify' | 'form' = 'notify'; // tipo de template
  @Input() email!: string;
  @Input() token!: string;

  templateList: TemplateFile[] = []; 

  constructor(
    private readonly templateService: TemplateService,
    private readonly dialogService: DialogService,
    private readonly modalCtrl: ModalController
  ) { }

  ngOnInit() {
    this.loadTemplates();
  }

  async loadTemplates() {
    
    const templateList = await this.templateService.getTemplatesByType(this.typeFile).catch(e=>{
      this.dialogService.showMessageError(JSON.stringify(e))
    });
    if(templateList){
      this.templateList = templateList;
    }
  }

  onTemplateChange(tpl: TemplateFile | undefined = undefined) {
    const data = tpl?.content || [];
    this.modalCtrl.dismiss(data);
  }
}