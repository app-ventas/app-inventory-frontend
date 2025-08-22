# AppVenta

This project uses the [Ionic](https://ionicframework.com/docs/intro) Framework components for apps Android .


```
app-ventas\frontend>ionic info
    ____            _           ____ _     ___
   /  _/___  ____  (_)____     / ___| |   |_ _|
   / // __ \/ __ \/ / ___/    | |   | |    | |
 _/ // /_/ / / / / / /__      | |___| |___ | |
/___/\____/_/ /_/_/\___/       \____|_____|___|
                          



Angular: 
... animations, cdk, common, compiler, compiler-cli, core, forms
... language-service, material, platform-browser
... platform-browser-dynamic, router, service-worker


Ionic:
   Ionic CLI                     : 7.1.5 
   Ionic Framework               : @ionic/angular 7.0.0
   Angular CLI                   : 17.0.7
   Capacitor CLI                 : 5.6.0


System:

   NodeJS : v18.18.1 (C:\Program Files\nodejs\node.exe)
   Package Manager: npm 9.8.1
   OS: win32 x64

```


## Quick start


**Installation prerequisites**

Please make sure latest [Node](https://nodejs.org/es/), [Git](https://git-scm.com/downloads) and [Yarn](https://yarnpkg.com/lang/en/docs/install/) package are installed


**Install Framework**

Install or rebuild last component to Node and IONIC.
```
npm install -g npm
**npm install -g ionic **versiones anteriores a node10
npm install -g @angular/cli
npm install -g @ionic/cli
```

You can verify your installation with the command.
```
ionic --version 
npm --version
```

**GitHub Versioning Tools**

For clone the repository, you can using the git-Cli.

```
git clone https://github.com/app-ventas/frontend.git
```

or you can clone repository in Github Client for Windows.

```
Create your personal account on [Github](https://github.com/)
Download for Windows (msi): [https://desktop.github.com/](https://desktop.github.com/)
```

**Install dependencies package**
```
cd appVentas/
npm install
```

To test server use
```
ionic serve
```

If you have problem run of this commands.

Delete node_modules in Windows

```
rmdir /s /q node_modules
del package-lock.json
```

Clear npm cache 
```
npm cache clean --force
npm cache verify
```

**Adding the Android Platform**

Add platform android to the IONIC proyect.
First, install the @capacitor/android package.

```
ionic capacitor add android
or
npm install @capacitor/android
```


**Exportar front web.**
```
ionic build --prod --base-href=/appJuridica/www/
```


**Build platform android.**

Create for production

```
ionic capacitor build android --prod
npx cap copy android
```

Ready for use in your Native IDE!
To continue, build your project using Android Studio!

```
npx cap open android
npx cap update
npx cap sync
```

**Capacitor Google Auth**


Firebase Authentication
[Add Firebase to your project](https://github.com/capawesome-team/capacitor-firebase/blob/main/docs/firebase-setup.md#android)

[https://developers.google.com/android/guides/client-auth?hl=es-419]:(https://developers.google.com/android/guides/client-auth?hl=es-419)     
[https://firebase.google.com/docs/auth/android/google-signin]:(https://firebase.google.com/docs/auth/android/google-signin)
[https://console.firebase.google.com/]:(https://console.firebase.google.com/)
[https://stackoverflow.com/questions/27037194/keystore-file-doesnt-exist]:(https://stackoverflow.com/questions/27037194/keystore-file-doesnt-exist)


**Generate key SHA1 For windows**

```
keytool -genkeypair -v -keystore keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias appVentas
```


```
keytool -exportcert -keystore debug.keystore -list -v
Introduzca la contrase±a del almacén de claves: appVentas
```

List the keys storage
```
cd %USERPROFILE%\.android
keytool -alias androiddebugkey -keystore debug.keystore -list -v
keytool -alias appVentas -keystore keystore.jks -list -v
```

Create new the keys storage filr
```
keytool -genkey -v -keystore debug.keystore -keyalg RSA -keysize 2048 -validity 10000 -alias androiddebugkey

keytool -list -v -keystore debug.keystore
keytool -list -v  -keystore androiddebugkey.jks
```

keytools is a command in JAVA_HOME_DIRECTORY, example C:\Program Files\Java\jdk1.7.0_76\bin


**Test app in simulator devices**

Downdolad Genymotion [https://www.genymotion.com](https://www.genymotion.com). User account is required for test!.

Add new AVD (Android Virtual Device) lasted API22 and Run AVD.

For testing the app with the AVD running in Genymotion, 

```
ionic run android --device
```
## Liberies / Plugins included 
* [Ionic-Components](https://ionicframework.com/docs/components/)
* [signature_pad](https://www.npmjs.com/package/signature_pad)
* [fingerprint-aio](https://ionicframework.com/docs/native/fingerprint-aio)
* [pdf-maker](https://pdfmake.github.io/docs/)
* [pdf-maker-tutorial](https://ionicacademy.com/create-pdf-files-ionic-pdfmake/)
* [local-storage](https://ionicframework.com/docs/building/storage)
* [LoadingController](https://ionicframework.com/docs/v3/api/components/loading/LoadingController/)
* [ToastController](https://ionicframework.com/docs/v3/api/components/toast/ToastController/)
* [FontAwesome](https://github.com/FortAwesome/angular-fontawesome)

## Copyright and license

AppVentas is licensed for davith01 2024.

Project is developed by [David Camacho](https://github.com/davith01)




## Despligue frontend web

**Verifica la Configuración de Apache**

Asegúrate de que el módulo mod_rewrite esté habilitado en Apache, ya que las reglas de redirección dependen de este módulo.

1. Habilita mod_rewrite (si no está habilitado):
```
sudo a2enmod rewrite
```

2. Asegúrate de que el archivo de configuración de Apache permita la sobrescritura (AllowOverride All):

Edita el archivo de configuración de Apache (generalmente /etc/apache2/apache2.conf o un archivo específico de tu sitio en /etc/apache2/sites-available/).

```
sudo vi /etc/apache2/apache2.conf
```

Busca la sección <Directory /var/www/> y asegúrate de que AllowOverride esté configurado en All:

```
<Directory /var/www/>
    Options Indexes FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>

```
3. Reinicia Apache:

```
sudo systemctl restart apache2
```