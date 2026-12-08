export function newsletter(lang, variant='article') {
 const es=lang==='es';
 return `<div class="newsletter-card newsletter-card--${variant}"><h2>${es?'Suscríbete a las novedades':'Subscribe to updates'}</h2><div class="newsletter-action"><label><span class="newsletter-sr-only">${es?'Tu correo electrónico':'Your email'}</span><input type="email" placeholder="${es?'Tu correo electrónico':'Your email'}" disabled></label><button type="button" aria-label="${es?'Suscribirse':'Subscribe'}" disabled>→</button></div></div>`;
}
