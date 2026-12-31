import {impact,nextVersion,modules} from './versions.mjs';
/** The first published project release defines the v1 baseline for every scope. */
export function releasePlan(state,head,messages=[]){
  if(state.initial===true)return {
    initial:false,through:head,
    versions:Object.fromEntries([...modules.keys()].map(name=>[name,'1.0.0'])),
    releases:[{tag_name:'repo/v1.0.0',body:'- Initial project release.'}],
  };
  const changes=new Map();
  for(const message of messages){
    const entry=impact(message.trim());if(!entry)continue;
    if(!modules.has(entry.scope))throw Error('Unknown release scope '+entry.scope);
    for(const name of new Set([entry.scope,'repo'])){
      if(!changes.has(name))changes.set(name,[]);
      changes.get(name).push(entry);
    }
  }
  if(!changes.size)return null;
  const next={...state,through:head,versions:{...state.versions},releases:[]};
  for(const [name,entries] of changes){
    const version=state.versions[name]?nextVersion(state.versions[name],entries):'1.0.0';
    next.versions[name]=version;
    next.releases.push({tag_name:name+'/v'+version,body:entries.map(e=>'- '+(name==='repo'?e.scope+' — ':'')+e.description).join('\n')});
  }
  return next;
}
