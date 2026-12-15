// Build once per revision. Only public constructor inputs and creation bytecode reach the browser.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
const cwd=import.meta.dirname;
execFileSync('forge',['build','--no-lint','src/Group.sol'],{cwd,stdio:'inherit'});
const artifact=JSON.parse(readFileSync(path.join(cwd,'out/Group.sol/Group.json')));
const bytecode=artifact.bytecode.object;
if(!/^0x([0-9a-f]{2})+$/i.test(bytecode)||bytecode.length>2+2*49152) throw Error('Invalid group creation code');
const abi=artifact.abi.filter(item=>item.type==='constructor'||item.type==='event'||item.stateMutability==='view');
const dir=path.join(cwd,'out');
mkdirSync(dir,{recursive:true});
writeFileSync(path.join(dir,'group.json'),JSON.stringify({
  abi,bytecode,sha256:createHash('sha256').update(Buffer.from(bytecode.slice(2),'hex')).digest('hex')
}));
