import {parentPort,workerData,threadId} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {File} from 'node:buffer';
const directory=process.env.TOOLS_REPORT_DIR || path.join(workerData.root,'.migration/tools');
const scope=vm.createContext({TextEncoder,TextDecoder,Blob,File,ArrayBuffer,Uint8Array,DataView,URL,setTimeout,clearTimeout,setImmediate,console,postMessage:value=>{
  if (process.env.TOOLS_REPORT_DIR)
    writeFileSync(path.join(directory,threadId+'.hits'),JSON.stringify(scope.__coverage__));
  parentPort.postMessage(value);
}});
scope.self=scope;
scope.importScripts=name=>vm.runInContext(readFileSync(path.join(!process.env.TOOLS_REPORT_DIR && name.startsWith('vendor/') ? path.join(workerData.root,'archive/tools/assets') : directory,name),'utf8'),scope,{filename:name});
vm.runInContext(readFileSync(path.join(directory,'processing-worker.js'),'utf8'),scope);
parentPort.on('message',message=>{
 if(message.action==='probe'){parentPort.postMessage({id:message.id,value:{zipLoaded:Boolean(scope.JSZip),runtimeLoaded:Boolean(scope.DwcToolRuntime)}});return;}
 if(message.payload?.file?.fixtureBytes){const value=message.payload.file;message.payload.file=new File([value.fixtureBytes],value.name);}
 parentPort.postMessage({started:message.id});scope.onmessage({data:message});
});
