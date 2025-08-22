// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.


export const environment = {
  production: false,
  appName: 'appJuridica',
  urlServer: 'http://localhost/app-inventory-backend/api-services',
  configIdEntity: {
    isSecuencyId: true,
    legalCaseCode: '1',
    name: 'Código de Expediente',
    labelEntity: 'Código',
    prefix: undefined,
    posfit: 'Año',
    legalCaseType: 'text',
    posfitType: 'number',
  }
};
