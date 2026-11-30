// Instalação do CotaFlow no celular (página /instalar).

// O Chrome avisa que o app pode ser instalado pelo evento "beforeinstallprompt",
// que pode chegar antes de a página terminar de carregar. Este trecho roda no
// <head> e guarda o evento para o botão "Instalar". Só na /instalar ele segura a
// faixa automática do Chrome (lá quem instala é o nosso botão).
export const INSTALL_PROMPT_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){if(location.pathname==="/instalar")e.preventDefault();window.__cfInstall=e;window.dispatchEvent(new Event("cf-installable"))});`;

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallEnv =
  | "instalado" // já aberto pelo ícone (app instalado)
  | "android-chrome"
  | "android-outro" // navegador do WhatsApp, Samsung, Firefox...
  | "iphone-safari"
  | "iphone-outro" // Chrome do iPhone, navegador do WhatsApp...
  | "computador";

export const INSTALL_ENVS: InstallEnv[] = ["instalado", "android-chrome", "android-outro", "iphone-safari", "iphone-outro", "computador"];

// Navegadores embutidos em outros apps e navegadores que não são o Chrome/Safari.
const IN_APP = /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|TikTok|musical_ly|Telegram/i;
const ANDROID_NOT_CHROME = /; wv\)|EdgA|OPR\/|SamsungBrowser|Firefox|YaBrowser|MiuiBrowser|HeyTapBrowser|UCBrowser|Brave|DuckDuckGo|Version\/\d/i;
const IOS_NOT_SAFARI = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|YaBrowser|DuckDuckGo|Brave/i;

export function detectInstallEnv(ua: string, standalone: boolean, touchMac: boolean): InstallEnv {
  if (standalone) return "instalado";
  const ios = /iPhone|iPad|iPod/i.test(ua) || touchMac;
  if (ios) return /Safari\//.test(ua) && !IOS_NOT_SAFARI.test(ua) && !IN_APP.test(ua) ? "iphone-safari" : "iphone-outro";
  if (/Android/i.test(ua)) {
    return /Chrome\/\d/.test(ua) && !ANDROID_NOT_CHROME.test(ua) && !IN_APP.test(ua) ? "android-chrome" : "android-outro";
  }
  return "computador";
}

// Abre a página no Chrome do Android (se o Chrome não estiver instalado, vai para a Play Store).
export function chromeIntentUrl(host: string, path: string, scheme = "https") {
  return `intent://${host}${path}#Intent;scheme=${scheme};package=com.android.chrome;end`;
}

// Abre a página no Safari do iPhone (funciona a partir do iOS 17).
export function safariUrl(host: string, path: string, scheme = "https") {
  return `x-safari-${scheme}://${host}${path}`;
}
