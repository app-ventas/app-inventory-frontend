import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { UserRole } from '@app/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'input-cc',
  templateUrl: './input-cc.component.html',
  styleUrls: ['./input-cc.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class InputCcComponent {

  
  @Input() roleListSelected: UserRole[] = [];
  @Input() roleListFilter: UserRole[] = [];
  @Input() id: string = '';
  @Input() cc: string = '';
  @Output() ngUpdateAgendaCC = new EventEmitter<string>();

  showCCRoleList: boolean = false;
  showInputCC: boolean = true;
  roleControl = new FormControl();

  constructor() {

  }
 
  onSelectRole(event: any) {
    const selectedRol: UserRole = event.detail.value;
    this.onAddRolToAgend(selectedRol);
    this.roleControl.setValue(null);
  }

  onRemoveRoleInAgend(index: number) {
    this.roleListSelected.splice(index, 1);
    this.showCCRoleList = false;
    this.onUpdateAgendaCC();
  }

  onAddRolToAgend(rol: UserRole) {
    this.showCCRoleList = false;
    this.roleListSelected.push(rol);
    this.onUpdateAgendaCC();
  }

  onUpdateAgendaCC() {
    const cc = this.roleListSelected.map(role => role.id).join(',');
    this.ngUpdateAgendaCC.emit(cc);
  }

}
