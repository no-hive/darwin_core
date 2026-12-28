import {SITE} from './config/site.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';
import {articles} from './content/articles.mjs';import {localizedArticles} from './content/article-catalog.mjs';
import {recommendArticles,validateArticleTags} from './lib/article-recommendations.mjs';
validateArticleTags(articles);
const current={slug:'current',tags:['habitats','field-notes','field-notes']};
const candidate=(slug,tags,isoDate='2026-01-01')=>({slug,tags,isoDate});
const catalog=[candidate('current',current.tags),candidate('newer',['habitats'],'2026-11-10'),candidate('best',['habitats','field-notes'],'2025-01-01'),candidate('older',['habitats']),candidate('unrelated',['marine'])];
assert.deepEqual(recommendArticles(current,catalog).map(({article})=>article.slug),['best','newer','older'],'Tag overlap takes precedence over date; unrelated and self are excluded');
assert.equal(recommendArticles(current,[candidate('duplicate',['habitats','habitats'])])[0].sharedTags.length,1,'A repeated tag never boosts rank');
assert.equal(recommendArticles(current,catalog,0).length,0);assert.equal(recommendArticles({slug:'empty'},catalog).length,0);
assert.throws(()=>validateArticleTags([candidate('bad',['misspelled'])]),/Unknown article tag/);
assert.throws(()=>validateArticleTags([candidate('bad',[])]),/needs internal tags/);
for(const lang of SITE.locales){
 const catalog=localizedArticles(lang);
 for(const article of catalog){
  const {document}=parseHTML(fs.readFileSync(`dist/${lang}/blog/${article.slug}/index.html`,'utf8'));
  const expected=(article.relatedArticles||[]).slice(0,2).map(id=>catalog.find(candidate=>candidate.id===id)).filter(Boolean);
  const cards=[...document.querySelectorAll('.article-related a.related-card')];
  assert.deepEqual(cards.map(card=>card.getAttribute('href')),expected.map(item=>`/${lang}/blog/${item.slug}/`));
  if(cards.length)assert.equal(document.querySelector('.article-related'),document.querySelector('main').lastElementChild);
  assert(!document.querySelector('.article-tags'),'Internal tags do not clutter the article');
 }
}
console.log('OK: recommendation ranking and published CMS related links.');
