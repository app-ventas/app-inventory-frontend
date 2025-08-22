// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.


export const environment = {
  production: false,
  appName: 'appJuridica',
  urlServer: 'http://localhost/appJuridica/api-services',
  googleAuth: {
    clientId: '439936720779-1rnn7v3m8tni8tcan593ntiagcor9ccb.apps.googleusercontent.com',
    clientSecret: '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',
    redirectUri: 'http://localhost:8100',
    scope: 'https://www.googleapis.com/auth/calendar',
  },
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
