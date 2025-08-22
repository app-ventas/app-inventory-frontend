import { CheckboxParam } from "./checkbox-param";

export interface DataFormParam {
  keyCode: string;
  label: string;
  valueName?: string;
  inputType?: string;
  class?: string;
  placeholder?: string;
  value?: string;
  required?: boolean;
  readonly?: boolean;
  disabled: boolean;
  height?: number;
  width?: number;
  default?: string;
  labelPlacement?: 'start' | 'end' | 'fixed' | 'stacked' | 'floating';
  clearInput?: boolean;
  clearOnEdit?: boolean;
  fill?: string;
  errorText?: string;
  counter?: boolean;
  maxlength?: number;
  position?: string;
  borderWidth ?: number;
  borderStyle?: string;
  borderColor?: string;
  margin?: string;
  bgColor?: string;
  fontColor?: string;
  fontSize?: number;
  slotLabel?: string;
  //labelColor?: string;
  textAlign?: string;
  opacity?: number;
  paddingLeft?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingRight?: number;
  marginLeft?: number;
  marginTop?: number;
  marginBottom?: number;
  marginRight?: number;

  checkbox?: CheckboxParam;

  // Propiedades específicas para `ion-textarea`
  textarea?: {
    rows?: number;              // Número de líneas visibles en el textarea
    autoGrow?: boolean;         // Si el textarea crece automáticamente al escribir
    spellcheck?: boolean;       // Habilita la corrección ortográfica
    wrap?: "hard" | "off" | "soft";  // Control de ajuste de texto
    shape?: "round";            // Forma del textarea (redondeado)
  }
}
