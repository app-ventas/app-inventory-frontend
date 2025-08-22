import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ItemTypeLeft, ModuleLeft, Process } from '@app/core';
import { IonicModule, ModalController } from '@ionic/angular';

interface ModuleLeftCss {
  module: ModuleLeft,
  items: ItemTypeLeft[];
}

@Component({
  selector: 'app-modal-component',
  templateUrl: './module-selector-component.html',
  styleUrls: ['./validity-format.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class ModuleSelectorComponent implements OnInit {

  @Input() process!: Process;
  @Input() selectedModule!: ModuleLeft | null;
  @Input() selectedItem!: ItemTypeLeft | null;
  modulesCss: ModuleLeftCss[] = [];
  selectedModuleCss!: ModuleLeftCss | null;
  rolesAssigned: ModuleLeftCss[] = [];

  constructor(private readonly modalController: ModalController) { }

  ngOnInit() {
    this.initialize();
  }

  initialize() {
    const process = this.process;

    if (!process.stepList) return;

    process.stepList.forEach(step => {
      if (step.keyCode !== 'form') return;

      const moduleForm: ModuleLeftCss = {
        module: {
          name: step.label,
          type: "Formulario",
          id: step.id
        },
        items: []
      };

      if (step.form?.dataParams) {
        step.form.dataParams.forEach(form => {
          if (!form.valueName) return;

          let item;
          switch (form.keyCode) {
            case 'input':
            case 'textarea':
              item = { name: form.valueName, type: form.inputType || 'text' };
              break;
            case 'checkbox':
              item = { name: form.valueName, type: 'checkbox' };
              break;
            case 'date':
              item = { name: form.valueName, type: 'date' };
              break;
          }

          if (item) {
            moduleForm.items.push(item);

            if (this.selectedItem?.type === item.type && this.selectedItem?.name === item.name) {
              this.selectedItem = item;
            }
          }
        });

        this.modulesCss.push(moduleForm);

        if (!this.selectedModule) {
          this.selectedModuleCss = moduleForm;
        }
      }

      if (this.selectedModule?.type === 'Formulario' && this.selectedModule.id === step.id) {
        this.selectedModuleCss = moduleForm;
      }
    });
  }

  selectModule(module: ModuleLeftCss) {
    this.selectedModuleCss = module;
    this.selectedItem = null;
  }

  selectItem(item: ItemTypeLeft) {
    this.selectedItem = item;
  }

  dismiss() {
    this.modalController.dismiss();
  }

  accept() {
    this.modalController.dismiss({
      module: this.selectedModuleCss?.module,
      item: this.selectedItem
    });
  }
}
