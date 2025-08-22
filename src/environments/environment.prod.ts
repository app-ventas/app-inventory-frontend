export const environment = {
  production: false,
  appName: 'appJuridica',
  urlServer: 'https://inventario.appventasglobal.com/api-services',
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
