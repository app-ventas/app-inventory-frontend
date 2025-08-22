export interface CheckboxParam {
  layout?: 'row' | 'column'; // 'column' por defecto
  multiple?: boolean; // cardinalidad
  items: { label: string; value: any }[]; // cada checkbox con valor
  selectedValues?: any[]; // valores preseleccionados
}
