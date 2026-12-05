const BUNDLE_PATTERN = /assets\/index-[A-Za-z0-9_-]+\.js/;
const FORM_ROUTE = /\/(new|edit|clone)(\/|$)/;

function onFormRoute(): boolean {
  return FORM_ROUTE.test(window.location.hash.replace(/^#/, ''));
}

function runningBundle(): string | null {
  for (const script of Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]'))) {
    const match = script.src.match(BUNDLE_PATTERN);
    if (match) return match[0];
  }
  return null;
}

async function deployedBundle(): Promise<string | null> {
  const response = await fetch(`./index.html?ts=${Date.now()}`, { cache: 'no-store' });
  if (!response.ok) return null;
  const html = await response.text();
  return html.match(BUNDLE_PATTERN)?.[0] ?? null;
}

export function reloadWithLatest(): void {
  const url = new URL(window.location.href);
  url.searchParams.set('v', Date.now().toString(36));
  window.location.replace(url.toString());
}

export function watchForUpdates(): () => void {
  let checking = false;
  let lastCheck = 0;

  const check = async () => {
    if (checking || document.visibilityState === 'hidden') return;
    if (Date.now() - lastCheck < 60 * 1000) return;
    lastCheck = Date.now();
    checking = true;
    try {
      const running = runningBundle();
      const deployed = await deployedBundle();
      if (running && deployed && running !== deployed && !onFormRoute()) reloadWithLatest();
    } catch {
      // 离线或被拦截时下次再查
    } finally {
      checking = false;
    }
  };

  const timer = window.setInterval(check, 5 * 60 * 1000);
  const onVisible = () => {
    if (document.visibilityState === 'visible') void check();
  };
  const onPageShow = () => void check();
  const onRoute = () => {
    if (!onFormRoute()) void check();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', onVisible);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('hashchange', onRoute);
  void check();

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('focus', onVisible);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('hashchange', onRoute);
  };
}
