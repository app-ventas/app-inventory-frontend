import { AgendaParam } from "./agenda-param";
import { CheckboxParam } from "./checkbox-param";
import { DataFormParam } from "./data-form-param";
import { FormParam } from "./form-param";
import { NotifyParam } from "./notify-param";
import { Process } from "./process";

export interface Step {
  id: number;
  keyCode: string;
  label: string;
  labelKey: string;
  comments?: string;
  sourceIdConnect?: number[],
  targetConnect?: boolean;
  targets?: any[],
  coords?: any
  class?: any;
  subClass?: any;
  processId?: number;
  process?: Process;
  form?: FormParam;
  notify?: NotifyParam;
  agenda?: AgendaParam;
  validity?: Validity;
  checkbox?: CheckboxParam,
  state: string;
}

export interface Validity {
  formatLeft: string; //format of the left part
  moduleLeft?: ModuleLeft; //module of the left part
  itemLeft?: ItemTypeLeft; //item check of the model of the left part

  action?: { operator: string, sign: string }; //operator to apply >, <, <=, >=, !=, in 
  valueRight: string;
  formatValidity: string;

  commentsYes: string;
  commentsNo: string;
  labelYes: string;
  labelNo: string;
  anchorPartYes?: string;
  anchorPartNo?: string;
  positionLabel: { left: number, top: number };
  positionPartYes: { left: number, top: number };
  positionPartNo: { left: number, top: number };
  widthLabel: number;
  widthLabelPartYes: number;
  widthLabelPartNo: number;
  typeSelected: string;
}

export interface ModuleLeft {
  name: string;
  type: string;
  id: number;
}

export interface ItemTypeLeft {
  name: string;
  type: string;
}

export interface Coords {
  x: number,
  y: number
};
