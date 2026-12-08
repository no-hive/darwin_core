export function newsletter(lang, variant='article') {
 const es=lang==='es';
 return `<div class="newsletter-card newsletter-card--${variant}"><div><span class="newsletter-eyebrow">DARWIN CORE / NEWSLETTER</span><h2>${es?'Sigamos en contacto':'Stay close to the work'}</h2><p>${es?'Novedades del proyecto, herramientas e ideas para la biodiversidad.':'Project updates, tools and ideas for biodiversity.'}</p></div><div class="newsletter-action"><label><span class="newsletter-sr-only">${es?'Tu correo electrónico':'Your email'}</span><input type="email" placeholder="${es?'Tu correo electrónico':'Your email'}" disabled></label><button type="button" disabled>${es?'Suscribirse':'Subscribe'} ↗</button></div></div>`;
}
