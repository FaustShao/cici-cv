// Check the published revision before revealing an entry, including a restored page.
(() => {
  const root = document.documentElement;
  const meta = name => document.querySelector(`meta[name="${name}"]`)?.content;
  const expected = meta('cecilia-release');
  const directory = meta('cecilia-release-root');
  if (!expected || !directory) return;
  const manifest = new URL('release.json', new URL(directory, location.href)).href;
  let confirmed, checkedAt = 0, pending;
  const revisions = {
    manifest,
    read(force) {
      if (pending) return pending;
      if (!force && confirmed && Date.now() - checkedAt < 60000) return confirmed;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      pending = fetch(manifest, {cache: 'no-store', signal: controller.signal})
        .then(response => response.ok ? response.json() : null)
        .then(data => {
          if (typeof data?.revision !== 'string') return null;
          checkedAt = Date.now();
          return confirmed = data.revision;
        }).catch(() => null).finally(() => {
          clearTimeout(timer);
          pending = null;
        });
      return pending;
    },
  };
  let source = revisions;
  try {
    if (parent !== window && parent.CeciliaRelease?.manifest === manifest) source = parent.CeciliaRelease;
  } catch {}
  window.CeciliaRelease = source;

  let generation = 0;
  async function check(restored = false) {
    const visit = ++generation;
    root.dataset.releaseState = 'checking';
    // A mismatched document or an independent visit must consult the server.
    const url = new URL(location.href);
    const pinned = url.searchParams.get('build');
    const force = restored || source === revisions || pinned !== expected;
    const revision = await source.read(force);
    if (visit !== generation) return;
    if (revision && revision !== expected && pinned !== revision) {
      url.searchParams.set('build', revision);
      location.replace(url.href);
    } else {
      delete root.dataset.releaseState;
    }
  }
  check();
  addEventListener('pagehide', event => {
    if (event.persisted) {
      generation++;
      root.dataset.releaseState = 'checking';
    }
  });
  addEventListener('pageshow', event => { if (event.persisted) check(true); });
})();
