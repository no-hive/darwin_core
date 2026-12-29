import {PROJECT_LINKS} from '../config/site.mjs';

/** App navigation uses the public header with direct links and account controls. */
export function prepareAppHeader(document) {
  const header = document.querySelector('.redesign-header');
  header.classList.add('app-public-header');
  header.querySelector('nav').innerHTML = `<div class="bar app-direct-nav"><a class="trigger" href="/en/app/intro/">Intro</a><a class="trigger" href="/en/app/search/">Search</a><a class="trigger" href="/en/app/feed/">Feed</a><a class="trigger" href="/en/app/groups/">Groups</a><a class="trigger" href="/en/app/records/new/">New finding +</a><a class="trigger" href="${PROJECT_LINKS.docs}" target="_blank" rel="noopener noreferrer">Docs ↗</a></div>`;
  const account = `<div class="app-account"><a class="app-profile app-account-icon" href="/en/app/profile/" aria-label="Open profile" title="Profile" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg></a><button class="app-connect" type="button">Connect</button><button class="app-disconnect app-account-icon" type="button" aria-label="Disconnect wallet" title="Disconnect" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/></svg></button></div>`;
  const oldAccount=header.querySelector('.app-account');
  if(oldAccount)oldAccount.remove();
  const language=header.querySelector('.redesign-language');
  if(language)language.outerHTML=account;
  else header.insertAdjacentHTML('beforeend',account);
}

export function prepareAppFooter(document) {
  const column = [...document.querySelectorAll('.redesign-footer .footer-columns > div')].find(node => node.querySelector('h3')?.textContent === 'App');
  if (column) column.innerHTML = `<h3>App</h3><a href="/en/app/intro/">Intro</a><a href="/en/app/search/">Search</a><a href="/en/app/feed/">Feed</a><a href="/en/app/groups/">Groups</a><a href="/en/app/records/new/">New finding</a><a href="${PROJECT_LINKS.docs}" target="_blank" rel="noopener noreferrer" class="footer-external">Docs</a><a href="/en/app/profile/">My profile</a><a aria-disabled="true">Data Tools <span class="soon-label">Soon</span></a>`;
}
