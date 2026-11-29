import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { CustomProvider, ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check';

import { environment } from '../../environments/environment';

// App Check: o Firebase AI Logic só responde a quem prova ser este aplicativo.
// No computador (localhost) usamos um código de teste, cadastrado uma vez no console.
const CHAVE = 'impulso-appcheck';
let ligado = false;
let codigo = '';

export function codigoDeTeste(): string {
  return codigo;
}

function lerCodigo(): string {
  try {
    const salvo = localStorage.getItem(CHAVE) || crypto.randomUUID();
    localStorage.setItem(CHAVE, salvo);
    return salvo;
  } catch {
    return crypto.randomUUID();
  }
}

// O Lumi usa uma conexão separada: assim o App Check não interfere no login nem no banco
export function appDoLumi(): FirebaseApp {
  const app = getApps().find(a => a.name === 'lumi') ?? initializeApp(environment.firebaseConfig, 'lumi');
  ligarProtecao(app);
  return app;
}

function ligarProtecao(app: FirebaseApp): void {
  if (ligado) {
    return;
  }

  try {
    if (['localhost', '127.0.0.1'].includes(location.hostname)) {
      codigo = lerCodigo();
      (self as unknown as Record<string, unknown>)['FIREBASE_APPCHECK_DEBUG_TOKEN'] = codigo;
      initializeAppCheck(app, {
        // Nunca é chamado: no modo de teste o Firebase usa o código acima
        provider: new CustomProvider({ getToken: () => Promise.reject(new Error('app-check')) }),
        isTokenAutoRefreshEnabled: true
      });
    } else if (environment.recaptchaSiteKey) {
      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(environment.recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true
      });
    }
    ligado = true;
  } catch (erro) {
    console.error('Não foi possível ligar o App Check:', erro);
  }
}
