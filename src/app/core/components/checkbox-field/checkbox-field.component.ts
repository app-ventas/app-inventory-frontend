import { CommonModule } from "@angular/common";
import { Component, OnInit, Input, Output, EventEmitter } from "@angular/core";
import { ReactiveFormsModule, FormArray, FormControl } from "@angular/forms";
import { CheckboxParam } from "@app/core/models/checkbox-param";
import { DataFormParam } from "@app/core/models/data-form-param";
import { IonicModule } from "@ionic/angular";

@Component({
  selector: 'app-checkbox-field',
  templateUrl: './checkbox-field.component.html',
  styleUrls: ['./checkbox-field.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule]
})
export class CheckboxFieldComponent implements OnInit {

  @Input() dataFormParam!: DataFormParam;
  @Input() checkbox!: CheckboxParam;
  @Output() selectionChange = new EventEmitter<any[]>();

  formArray!: FormArray;

  ngOnInit() {

    const selected = this.checkbox.selectedValues || [];
    this.formArray = new FormArray(
      this.checkbox.items.map(item =>
        new FormControl(selected.includes(item.value))
      )
    );
  }

  onCheckboxChange(changedIndex: number): void {
    const selected = this.formArray.value
      .map((checked: boolean, i: number) => checked ? this.checkbox.items[i].value : null)
      .filter((v: any) => v !== null);

    if (!this.checkbox?.multiple) {
      this.formArray.controls.forEach((control, i) => {
        (control as FormControl).setValue(i === changedIndex);
      });
    }

    if (!this.checkbox.multiple && selected.length > 1) {
      // si no se permite múltiple, desactiva los otros
      this.formArray.controls.forEach((ctrl, i) =>
        ctrl.setValue(i === this.formArray.value.indexOf(true))
      );
      this.selectionChange.emit([selected[0]]);
    } else {
      this.selectionChange.emit(selected);
    }
  }

  getFormControl(index: number): FormControl {
    return this.formArray.at(index) as FormControl;
  }
}
