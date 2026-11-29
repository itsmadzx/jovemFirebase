// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  // Chave do reCAPTCHA Enterprise (App Check), necessária quando o site for publicado
  recaptchaSiteKey: '',
  firebaseConfig : {
  apiKey: "AIzaSyDY4x89oW-6NOKK-AdPtAfT4anhTc6idtU",
  authDomain: "impulsojovem-70836.firebaseapp.com",
  projectId: "impulsojovem-70836",
  storageBucket: "impulsojovem-70836.firebasestorage.app",
  messagingSenderId: "32518332194",
  appId: "1:32518332194:web:95e2d047921de38f7e8f7b",
  measurementId: "G-QR87E6DZK2"
}

};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
