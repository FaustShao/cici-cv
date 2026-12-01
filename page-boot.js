// No animation or minimum wait: paint only the actual current document's first layout.
(() => {
  const root=document.documentElement;
  root.dataset.pageBoot='pending';
  const releaseId = document.querySelector('meta[name="cecilia-release"]')?.content;
  window.CeciliaAssetURL=value=>{
    const url=new URL(value,location.href);
    const optimized=url.origin===location.origin&&window.CeciliaImageFormats?.get(url.pathname);
    if(optimized)url.pathname=optimized;
    if(releaseId&&url.origin===location.origin)url.searchParams.set('build',releaseId);
    return url.href;
  };
  try { if(parent!==window && parent.CeciliaProjectReader)root.dataset.readerHost='portfolio'; } catch {}
  const phone = matchMedia('(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (max-width: 1024px) and (max-height: 600px)');
  const previewNodes = () => document.querySelectorAll('[data-preview-src]');
  const sourceAttribute = image => image instanceof SVGElement ? 'href' : 'src';
  let enlarged = false, detailObserver;
  function fittedSource(image) {
    const pixels = innerWidth * devicePixelRatio;
    if (phone.matches || pixels <= Number(image.dataset.previewLimit)) return image.dataset.previewSrc;
    if (pixels <= Number(image.dataset.mediumLimit)) return image.dataset.mediumSrc;
    return image.dataset.fullSrc;
  }
  function setSource(image, src) {
    const attr = sourceAttribute(image);
    if (image.getAttribute(attr) !== src) image.setAttribute(attr, src);
  }
  window.CeciliaSetArtwork = (image, value, lazy = false, boardFraction = 0) => {
    if (lazy && image instanceof HTMLImageElement) image.loading = 'lazy';
    const full = window.CeciliaAssetURL(value);
    const preview = window.CeciliaMobilePreviews?.get(new URL(full).pathname);
    if (preview && (boardFraction || phone.matches)) {
      const medium = boardFraction && window.CeciliaReaderPreviews?.[preview];
      image.dataset.mediumLimit = medium ? medium.width / boardFraction : 0;
      if (medium) image.dataset.mediumSrc = window.CeciliaAssetURL(medium.src);
      image.dataset.fullSrc = full;
      image.dataset.previewSrc = window.CeciliaAssetURL(preview);
      image.dataset.previewLimit = boardFraction ? (window.CeciliaPreviewWidths?.[preview] || 0) / boardFraction : 0;
      detailObserver?.observe(image);
      setSource(image, enlarged && !detailObserver ? full : fittedSource(image));
    } else {
      delete image.dataset.fullSrc;
      delete image.dataset.previewSrc;
      delete image.dataset.previewLimit;
      delete image.dataset.mediumLimit;
      delete image.dataset.mediumSrc;
      detailObserver?.unobserve(image);
      setSource(image, full);
    }
  };
  window.CeciliaZoomArtwork = zoom => {
    enlarged = zoom;
    detailObserver?.disconnect();
    detailObserver = null;
    if (zoom && 'IntersectionObserver' in window) {
      detailObserver = new IntersectionObserver((entries, observer) => {
        if (observer !== detailObserver) return;
        for (const {target, isIntersecting} of entries) {
          setSource(target, isIntersecting ? target.dataset.fullSrc : fittedSource(target));
        }
      }, {rootMargin: '120px'});
    }
    for (const image of previewNodes()) {
      if (detailObserver) detailObserver.observe(image);
      else setSource(image, zoom ? image.dataset.fullSrc : fittedSource(image));
    }
  };
  addEventListener('resize', () => {
    if (!enlarged) for (const image of previewNodes()) setSource(image, fittedSource(image));
  });
  const release=()=>{root.dataset.pageBoot='ready';};
  addEventListener('error',event=>{if(event.target===window)release();});
  document.addEventListener('DOMContentLoaded',()=>{
    release();
    try { window.frameElement?.dispatchEvent(new Event('cecilia-project-ready')); } catch {}
  },{once:true});
  addEventListener('pageshow',event=>{if(event.persisted)release();});
})();
