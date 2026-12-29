import { readFileSync } from 'node:fs';
import {bindProjectLinks} from './project-links.mjs';

const header = readFileSync(new URL('./header.html', import.meta.url), 'utf8');
const footer = readFileSync(new URL('./footer.html', import.meta.url), 'utf8');

export function renderPublicHeader() {
  return bindProjectLinks(header);
}

export function renderPublicFooter() {
  return bindProjectLinks(footer);
}
