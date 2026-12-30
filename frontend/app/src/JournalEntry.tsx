import {Anchor,Box,Group,Paper,Text} from '@mantine/core';
import {text} from '../../web/src/site/app/prototype-core.mjs';
import {findingName,type FeedEvent} from './feed';
import {proposalStatus,proposalTitle,kindLabel} from './journal-ui';
import {Icon,Source,ui} from './ui';
import type {AppRepository} from './repository';
import type {Locale} from './types';
/** Shared event presentation for Journal and Main. */
export function JournalEntry({event,repository,locale,minimal=false}:{event:FeedEvent;repository:AppRepository;locale:Locale;minimal?:boolean}){
 const app=repository.model,item=event.item;
 const linkGroup=(id:string)=><Anchor href={app.link('groups',id,locale)}><Source>{app.groups().find((g:any)=>g.id===id)?.name}</Source></Anchor>;
 const displayDate=(date:string,label:string)=>date?<Text component="span" size="sm" c="dimmed">{label} <time dateTime={date}><Source>{date.slice(0,10)}</Source></time></Text>:null;
 const href=(event.type==='finding'||event.type==='verification')?app.link('records',item.id,locale):event.type==='voting'?app.proposalLink(item,locale):event.type==='article'?`/${locale}/blog/${item.slug}/`:event.type==='research'?app.link('research',item.id,locale):app.link('groups',item.groupId||item.id,locale)+'?tab=journal';
 {
  const labels={finding:['New observation','Nuevo hallazgo'],verification:['New verification','Nueva verificación'],voting:['Ongoing voting','Votación en curso'],article:['Article','Artículo'],research:['Research','Investigación'],news:['Group update','Novedad del grupo']} as const;
  const title=item.demoTitle|| ((event.type==='finding'||event.type==='verification')?findingName(item):event.type==='voting'?proposalTitle(item,locale):text(item.title)||app.groups().find((g:any)=>g.id===(item.groupId||item.id))?.name||labels.news[0]);
  const summary=item.demoSummary|| ((event.type==='finding'||event.type==='verification')?item.occurrenceRemarks:event.type==='article'?item.dek:event.type==='news'?item.news||item.description:item.description);
  const group=app.groups().find((g:any)=>g.id===event.groupIds[0]);
  const status=item.demoStatus|| ((event.type==='finding'||event.type==='verification')?({verified:ui(locale,'Verified','Verificado'),pending_verification:ui(locale,'Pending verification','Pendiente de verificación'),not_verified:ui(locale,'Not verified','No verificado')} as any)[app.journal.verification(item).status]:event.type==='voting'?proposalStatus(item.status,locale):'');
  if(minimal)return <article className="work-event main-activity-record" data-event={event.type}><div className="activity-record-heading"><span className="activity-record-type">{ui(locale,...labels[event.type])}</span><time dateTime={event.date||undefined}>{event.date?.slice(0,10)||'—'}</time></div><div className="activity-record-body"><h2><Anchor className="event-primary-link" href={href}><Source>{title}</Source></Anchor></h2>{summary&&<p className="work-event-summary"><Source>{text(summary)}</Source></p>}</div><div className="activity-record-footer"><dl className="activity-record-facts">{group&&<div><dt>{ui(locale,'Journal','Revista')}</dt><dd><Anchor href={app.link('groups',group.id,locale)}><Source>{group.name}</Source></Anchor></dd></div>}{status&&<div><dt>{ui(locale,'Status','Estado')}</dt><dd>{String(status).replaceAll('_',' ')}</dd></div>}</dl><Anchor className="activity-record-action" href={href}>{ui(locale,event.type==='article'?'Read article':event.type==='voting'?'Review vote':(event.type==='finding'||event.type==='verification')?'Review observation':event.type==='research'?'Open research':'Read update',event.type==='article'?'Leer artículo':event.type==='voting'?'Revisar voto':(event.type==='finding'||event.type==='verification')?'Revisar hallazgo':event.type==='research'?'Abrir investigación':'Leer novedad')}</Anchor></div></article>;
  return <article className="work-event" data-event={event.type}><div className="work-event-kind">{ui(locale,...labels[event.type])}</div><div className="work-event-content"><h2><Anchor className="event-primary-link" href={href}><Source>{title}</Source></Anchor></h2>{summary&&<p className="work-event-summary"><Source>{text(summary)}</Source></p>}<div className="work-event-context">{group&&<Anchor href={app.link('groups',group.id,locale)}><Source>{group.name}</Source></Anchor>}{status&&<span>{String(status).replaceAll('_',' ')}</span>}</div></div><div className="work-event-date">{event.date?<time dateTime={event.date}>{event.date.slice(0,10)}</time>:'—'}<Anchor href={href}>{ui(locale,event.type==='article'?'Read':event.type==='voting'?'Review vote':'Open',event.type==='article'?'Leer':event.type==='voting'?'Revisar voto':'Abrir')}</Anchor></div></article>;
 }

}
