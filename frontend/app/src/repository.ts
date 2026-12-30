import {announceSuccess} from './SuccessFeedback';
import {createPrototype,STORAGE_KEY} from '../../web/src/site/app/prototype-core.mjs';
import {createJournalMock,proposalTally,type MockProposal} from './journal-mock';
import type {Seed,Locale,FindingInput,LocalMaterial} from './types';

export type Model = ReturnType<typeof createPrototype> & {journal:ReturnType<typeof createJournalMock>;proposals:()=>MockProposal[]};
export interface AppRepository {
  readonly model: Model;
  subscribe(listener:()=>void):()=>void;
  getSnapshot():number;
  getServerSnapshot():number;
  restore(storage:Storage):void;
  join(id:string):string;
  proposeRules(id:string,draft:Parameters<Model['journal']['proposeRules']>[1],reason:string):string;
  finishProposal(id:string,scenario?:string):void;
  objectFinding(id:string):string;
  confirmFinding(id:string):void;
  endOptimistic(id:string,scenario?:string):void;
  previewVerification(id:string,scenario:string):void;
  acceptDemoInvitation(id:string):void;
  addNews(group:string,title:string,body:string):void;
  leave(id:string):void;
  attach(record:string,group:string):void;
  vote(id:string,choice:string):void;
  addRecord(input:FindingInput,materials?:LocalMaterial[]):string;
  materials(id:string):LocalMaterial[];
  updateProfile(profile:Parameters<Model['updateProfile']>[0]):void;
  reset():void;
}
/** In-memory mock interactions. Legacy browser data is read once, never erased. */
export function createLocalRepository(seed:Seed,locale:Locale):AppRepository {
  let version=0;
  const localMaterials=new Map<string,LocalMaterial[]>();
  const listeners=new Set<()=>void>();
  const persist=(_state:unknown)=>{};
  let base=createPrototype(seed,null,persist);
  const compose=()=>{const journal=createJournalMock(base);return {...base,journal,proposals:journal.proposals,proposalLink:(p:any,lang='en')=>base.seed.proposals.some((old:any)=>old.id===p.id)?base.proposalLink(p,lang):`/${lang}/app/groups/${p.groupId}/?tab=voting&proposal=${encodeURIComponent(p.id)}`,groups:()=>base.groups().map((g:any)=>({...g,rules:journal.rules(g.id).statement})),records:()=>base.records().map((r:any)=>({...r,verification:journal.verification(r)})),totals:(p:any)=>p.policy?proposalTally(p):base.totals(p)};};
  let model:Model=compose();
  const notify=()=>{version++;listeners.forEach(listener=>listener());};
  const ok=(en:string,es:string,href?:string)=>announceSuccess(locale==='es'?es:en,href);
  const change=(operation:()=>void,message?:[string,string])=>{operation();notify();if(message)ok(...message);};
  return {
    get model(){return model;},
    subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    getSnapshot:()=>version,getServerSnapshot:()=>0,
    restore(nextStorage){
      let raw=null;
      try{raw=JSON.parse(nextStorage.getItem(STORAGE_KEY)||'null');}catch{}
      base=createPrototype(seed,raw,persist);model=compose();
      notify();
    },
    join(id){const result=model.journal.requestJoin(id);notify();if(model.member(id))ok('You joined the group.','Te has unido al grupo.');else ok('Membership request submitted.','Solicitud de adhesión enviada.');return result;},
    proposeRules(id,draft,reason){const result=model.journal.proposeRules(id,draft,reason);notify();const p=model.proposals().find(p=>p.id===result);ok('Rules proposal created; current rules remain active.','Propuesta de reglas creada; las actuales siguen vigentes.',p?model.proposalLink(p,locale):undefined);return result;},
    finishProposal:(id,scenario)=>change(()=>model.journal.finish(id,scenario),['Voting preview updated.','Simulación de votación actualizada.']),
    objectFinding(id){const result=model.journal.object(id);notify();ok('Objection recorded.','Objeción registrada.');return result;},
    confirmFinding:id=>change(()=>model.journal.confirm(id),['Confirmation recorded.','Confirmación registrada.']),
    endOptimistic:(id,scenario)=>change(()=>model.journal.endOptimistic(id,scenario),['Verification preview updated.','Simulación de verificación actualizada.']),
    previewVerification:(id,scenario)=>change(()=>model.journal.previewVerification(id,scenario)),
    acceptDemoInvitation:id=>change(()=>model.journal.invite(id)),
    addNews:(id,title,body)=>change(()=>model.journal.addNews(id,title,body),['Journal update published.','Novedad de la revista publicada.']),
    leave:id=>change(()=>model.leave(id),['You left the group.','Has salido del grupo.']),
    attach:(record,group)=>change(()=>model.attach(record,group),['Observation linked to the journal.','Hallazgo vinculado a la revista.']),vote:(id,choice)=>{const changed=Boolean(model.proposals().find(p=>p.id===id)?.votes[model.seed.currentId]);change(()=>model.journal.vote(id,choice),changed?['Your vote was updated.','Tu voto se ha actualizado.']:['Your vote was recorded.','Tu voto se ha registrado.']);},
    addRecord(input,materials=[]){const access=model.journal.publishing(input.groupId),r=model.journal.rules(input.groupId);if(!access.allowed)throw Error('permission');if(!r.publishing.basis.includes(input.basisOfRecord))throw Error('dwc:basisOfRecord');if(r.publishing.requireMaterials&&!materials.length&&!input.associatedMedia&&!input.associatedReferences)throw Error('dwc:associatedMedia');if(r.publishing.requireCoordinates&&(!input.decimalLatitude||!input.decimalLongitude))throw Error('dwc:decimalLatitude,decimalLongitude');const id=base.addRecord(input,{candidate:access.candidate});localMaterials.set(id,materials.map(file=>({...file})));model.journal.startVerification(base.records().find((record:any)=>record.id===id));notify();ok('Observation published.','Hallazgo publicado.',model.link('records',id,locale));return id;},
    materials:id=>localMaterials.get(id)||[],
    updateProfile:profile=>change(()=>model.updateProfile(profile),['Profile saved.','Perfil guardado.']),reset:()=>change(()=>{for(const files of localMaterials.values())for(const file of files)if(file.previewUrl)URL.revokeObjectURL(file.previewUrl);localMaterials.clear();base.reset();model=compose();}),
  };
}
