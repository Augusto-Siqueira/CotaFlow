"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink, buttonClasses } from "@/components/Button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  INSTALL_ENVS,
  chromeIntentUrl,
  detectInstallEnv,
  safariUrl,
  type InstallEnv,
  type InstallPromptEvent,
} from "@/lib/installApp";

// Página de instalação do app no celular (aberta sem login). Vê em que
// navegador o motorista está e mostra o caminho certo: botão de instalar no
// Chrome do Android, passos do Safari no iPhone, ou o botão para sair do
// navegador do WhatsApp (ou outro) e abrir no Chrome/Safari.

declare global {
  interface Window {
    __cfInstall?: InstallPromptEvent;
  }
}

const PATH = "/instalar";

export default function InstalarPage() {
  const [env, setEnv] = useState<InstallEnv | null>(null);
  const [host, setHost] = useState("");
  const [scheme, setScheme] = useState("https");
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [waited, setWaited] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const touchMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    // ?modo=... força uma das telas (para conferir e tirar print).
    const forced = new URLSearchParams(location.search).get("modo") as InstallEnv | null;
    const pick = () => {
      setEnv(forced && INSTALL_ENVS.includes(forced) ? forced : detectInstallEnv(navigator.userAgent, standalone, touchMac));
      setHost(location.host);
      setScheme(location.protocol.replace(":", ""));
      if (window.__cfInstall) setPrompt(window.__cfInstall);
    };
    queueMicrotask(pick);
    const onReady = () => setPrompt(window.__cfInstall ?? null);
    const onInstalled = () => setDone(true);
    window.addEventListener("cf-installable", onReady);
    window.addEventListener("appinstalled", onInstalled);
    // Sem o aviso do Chrome em alguns segundos: mostra os passos pelo menu.
    const t = setTimeout(() => setWaited(true), 3000);
    return () => {
      window.removeEventListener("cf-installable", onReady);
      window.removeEventListener("appinstalled", onInstalled);
      clearTimeout(t);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") setDone(true);
    window.__cfInstall = undefined;
    setPrompt(null);
  }

  async function copy() {
    const url = `${scheme}://${host}${PATH}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const address = host ? `${host}${PATH}` : "";
  const copyButton = (
    <Button variant="secondary" onClick={copy} className="w-full">
      {copied ? "Endereço copiado" : "Copiar o endereço"}
    </Button>
  );

  return (
    <div className="relative mx-auto w-full max-w-md flex-1 px-5 py-8">
      <ThemeToggle className="absolute right-4 top-4 text-navy-500 hover:text-navy-900" />
      <div className="flex items-center gap-2 text-xl font-bold tracking-tight text-navy-900">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand-500" />
        CotaFlow
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-navy-900">Instalar no celular</h1>
      <p className="mt-1 text-sm text-navy-500">É só fazer uma vez: depois o CotaFlow fica na tela do celular, como um aplicativo.</p>

      <div className="mt-6">
        {env === null ? null : done || env === "instalado" ? (
          <Card tone="ok" title={done ? "Pronto, o CotaFlow foi instalado!" : "O CotaFlow já está instalado"}>
            <p>Abra sempre pelo ícone verde do CotaFlow na tela do celular e entre com o seu CPF e a sua senha.</p>
            {!done && (
              <ButtonLink href="/login" variant="primary" className="mt-4 w-full">
                Entrar
              </ButtonLink>
            )}
          </Card>
        ) : env === "android-chrome" ? (
          prompt ? (
            <Card title="Toque no botão para instalar">
              <p>O Chrome vai perguntar se pode instalar. Toque em &quot;Instalar&quot;.</p>
              <Button variant="primary" onClick={install} className="mt-4 w-full">
                Instalar o CotaFlow
              </Button>
            </Card>
          ) : waited ? (
            <>
              <Card title="Instale pelo menu do Chrome">
                <Steps
                  items={[
                    "Toque nos 3 pontinhos lá em cima, à direita.",
                    "Toque em \"Instalar e criar atalho\" (ou \"Adicionar à tela inicial\").",
                    "Toque em \"Instalar\" e confirme.",
                  ]}
                />
                <p className="mt-3 text-xs text-navy-500">Se no menu aparecer &quot;Abrir aplicativo&quot;, o CotaFlow já está instalado.</p>
              </Card>
              <Card tone="warn" title="Não achou no menu?" className="mt-4">
                <p>Você pode estar dentro do navegador do WhatsApp. Toque no botão para abrir esta página no Google Chrome.</p>
                <a href={chromeIntentUrl(host, PATH, scheme)} className={`${buttonClasses("primary")} mt-4 w-full`}>
                  Abrir no Chrome
                </a>
              </Card>
            </>
          ) : (
            <p className="text-sm text-navy-500">Preparando a instalação...</p>
          )
        ) : env === "android-outro" ? (
          <Card tone="warn" title="Abra no Google Chrome">
            <p>Este não é o Google Chrome (pode ser o navegador do WhatsApp ou outro). Para instalar o CotaFlow, toque no botão abaixo.</p>
            <a href={chromeIntentUrl(host, PATH, scheme)} className={`${buttonClasses("primary")} mt-4 w-full`}>
              Abrir no Chrome
            </a>
            <p className="mt-4 text-xs text-navy-500">Se o botão não funcionar: copie o endereço, abra o Google Chrome e cole na barra de endereço.</p>
            <div className="mt-2">{copyButton}</div>
          </Card>
        ) : env === "iphone-safari" ? (
          <Card title="Adicione à Tela de Início">
            <Steps
              items={[
                "Toque no botão de compartilhar: o quadrado com a seta para cima. No iPhone mais novo, toque antes no menu ao lado do endereço, lá embaixo, e depois em \"Compartilhar\".",
                "Toque em \"Adicionar à Tela de Início\". Se não aparecer, role a lista ou toque em \"Ver Mais\".",
                "Deixe \"Abrir como app web\" ligado e toque em \"Adicionar\".",
              ]}
            />
            <p className="mt-3 text-xs text-navy-500">O ícone verde do CotaFlow aparece na tela do iPhone.</p>
          </Card>
        ) : env === "iphone-outro" ? (
          <Card tone="warn" title="Abra no Safari">
            <p>No iPhone, o CotaFlow é instalado pelo Safari. Você está em outro navegador (pode ser o do WhatsApp ou o Chrome). Toque no botão abaixo.</p>
            <a href={safariUrl(host, PATH, scheme)} className={`${buttonClasses("primary")} mt-4 w-full`}>
              Abrir no Safari
            </a>
            <p className="mt-4 text-xs text-navy-500">Se o botão não funcionar: copie o endereço, abra o Safari e cole na barra de endereço.</p>
            <div className="mt-2">{copyButton}</div>
          </Card>
        ) : (
          <Card title="Abra este endereço no celular">
            <p>A instalação é feita no celular do motorista: no Android pelo Google Chrome, no iPhone pelo Safari.</p>
            <p className="mt-3 break-all rounded-lg bg-navy-50 px-3 py-2 font-semibold text-navy-900">{address}</p>
            <div className="mt-3">{copyButton}</div>
          </Card>
        )}
      </div>

      {env && env !== "instalado" && !done && (
        <p className="mt-8 text-center text-sm text-navy-500">
          Já instalou?{" "}
          <a href="/login" className="font-medium text-brand-700 underline">
            Entrar
          </a>
        </p>
      )}
    </div>
  );
}

function Card({
  title,
  tone = "info",
  className = "",
  children,
}: {
  title: string;
  tone?: "info" | "warn" | "ok";
  className?: string;
  children: React.ReactNode;
}) {
  const box =
    tone === "warn"
      ? "border-amber-300 bg-amber-50"
      : tone === "ok"
        ? "border-brand-300 bg-brand-50"
        : "border-navy-200 bg-white";
  return (
    <section className={`rounded-xl border p-5 text-sm text-navy-700 shadow-sm ${box} ${className}`}>
      <h2 className="mb-2 text-base font-semibold text-navy-900">{title}</h2>
      {children}
    </section>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
          <span>{t}</span>
        </li>
      ))}
    </ol>
  );
}
