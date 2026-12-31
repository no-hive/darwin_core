import {shortFindingId} from '../site/app/public-identifiers.mjs';
import {PROTOTYPE} from '../content/prototype.mjs';
export const prototypeRoutes=[
 'app/','app/intro/','app/feed/','app/records/','app/records/new/','app/records/view/','app/groups/','app/search/',
 ...PROTOTYPE.groups.map(g=>`app/groups/${g.id}/`),...PROTOTYPE.records.map(r=>`app/records/${shortFindingId(r.id)}/`),...PROTOTYPE.research.map(r=>`app/research/${r.id}/`),...PROTOTYPE.proposals.map(p=>`app/groups/${p.groupId}/proposals/${p.id}/`)
];
