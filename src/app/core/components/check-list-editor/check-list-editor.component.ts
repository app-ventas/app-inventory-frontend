import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular';

interface ItemCss {
  label: string;
  value: string;
}

@Component({
  selector: 'app-check-list-editor',
  templateUrl: './check-list-editor.component.html',
  styleUrls: ['./check-list-editor.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class CheckListEditorComponent {

  @Input() checkItems: ItemCss[] = [];
  newItem: ItemCss = { label: '', value: '' };
  hasChange = false;
  showError = '';

  constructor(private readonly modalCtrl: ModalController) { }

  addItem() {
    if (this.newItem.label.length > 0 && this.newItem.value.length > 0) {
      this.checkItems.push(this.newItem);
      this.newItem = { label: '', value: '' };
      this.hasChange = false;
    }
    else {
      this.showError = 'Campos requeridos';
    }
  }

  onHasChange() {
    this.hasChange = !!(this.newItem.label.length || this.newItem.value.length);
    this.showError = '';
  }

  removeItem(index: number) {
    this.checkItems.splice(index, 1);
  }

  saveAndClose() {
    if (this.hasChange) {
      this.showError = 'Confirma para guardar cambios';
    }
    else {
      const indexEmpty = this.checkItems.findIndex(c=>c.label.length == 0 || c.value.length == 0);
      if(indexEmpty >= 0){
        this.showError = `Campos requeridos para el registro ${indexEmpty + 1}`;
      }
      else {
        this.modalCtrl.dismiss(this.checkItems);
      }
    }
  }

}
