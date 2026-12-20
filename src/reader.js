// Loaded before the catalog hydrates. Keep navigation on the directory URLs.
(() => {
  const base = document.baseURI;
  function fix(a) {
    const href = a.getAttribute('href');
    const next = target(href, base);
    if (next && next !== href) a.setAttribute('href', next);
  }
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'attributes') {
        if (change.target.matches('a[href]')) fix(change.target);
        continue;
      }
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches('a[href]')) fix(node);
        node.querySelectorAll('a[href]').forEach(fix);
      }
    }
  }).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['href']});
  window.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    if (document.documentElement.hasAttribute('data-pages-static') && event.target.closest('button[aria-label="主题与配色设置"]')) {
      const dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
    }
    const a = event.target.closest('a[href]');
    if (!a) return;
    fix(a);
    if ([site,primary].includes(a.origin)) event.stopPropagation();
  }, true);
  const read = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, base);
    if (url.pathname === '/api/analytics/events') return Promise.resolve(new Response(null, {status:204}));
    const local = resource(url, base);
    return read(local ? input instanceof Request ? new Request(new URL(local, base), input) : local : input, init);
  };
  if (navigator.sendBeacon) {
    const send = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => new URL(url,base).pathname !== '/api/analytics/events' && send(url,data);
  }
  // React may use either an IDL property or an HTML attribute for preloads.
  for (const [element, property] of [[HTMLLinkElement, 'href'], [HTMLImageElement, 'src'], [HTMLScriptElement, 'src'], [SVGUseElement, 'href']]) {
    const proto = element.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, property);
    if (descriptor?.set) Object.defineProperty(proto,property,{...descriptor,set(value) {
      descriptor.set.call(this, resource(value, base) ?? value);
    }});
    const attribute = proto.setAttribute;
    proto.setAttribute = function(name,value) {
      attribute.call(this,name,name.toLowerCase() === property ? resource(value,base) ?? value : value);
    };
  }
})();
