export function newsletter(lang, variant='article') {
 const es=lang==='es';
 const popup=variant==='modal';
 const eyebrow=popup?`<span class="newsletter-eyebrow"><svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="1" y="1" width="18" height="14" rx="2"/><path d="m2 3 8 6 8-6"/></svg>Darwin Core</span>`:'';
 return `<div class="newsletter-card newsletter-card--${variant}">${eyebrow}<h2${popup?' id="newsletter-heading"':''}>${es?'Suscríbete a las novedades':'Subscribe to updates'}</h2><div class="newsletter-action"><label><span class="newsletter-sr-only">${es?'Tu correo electrónico':'Your email'}</span><input type="email" placeholder="${es?'Tu correo electrónico':'Your email'}" disabled></label><button type="button" aria-label="${es?'Suscribirse':'Subscribe'}" disabled>→</button></div></div>`;
}
