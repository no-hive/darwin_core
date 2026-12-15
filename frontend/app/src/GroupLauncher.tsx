import {useState,useEffect} from 'react';
import {Button,TextInput,Textarea,Stack,Text,Group,Paper,Alert} from '@mantine/core';
import {Icon,ui} from './ui';
import type {Locale} from './types';

const registryAbi=[
 'function walletAccount(address) view returns(bytes32)',
 'function names(bytes32) view returns(string)',
 'function accountAddress(bytes32) view returns(address)',
 'function account(string) view returns(address,address)',
 'function register(string)',
 'function requestWalletChange(string,address)',
 'function cancelWalletChange(string)',
 'function acceptWalletChange(string)'
];
const valid=(name:string)=>/^[a-z0-9_]{3,32}$/.test(name);
const size=(value:string)=>new TextEncoder().encode(value.trim()).length;

async function connect(){
 const injected=(window as any).ethereum;
 if(!injected)throw Error('Open this page in a browser with an Ethereum wallet.');
 const response=await fetch('/group-network.json',{cache:'no-store'});
 if(!response.ok||!response.headers.get('content-type')?.includes('json'))throw Error('This site has no group network configured.');
 const config=await response.json();
 const eth=await import('ethers');
 const provider=new eth.BrowserProvider(injected);
 const chain=(await provider.getNetwork()).chainId;
 if(chain!==BigInt(config.chainId))throw Error('Switch your wallet to chain '+config.chainId+'.');
 const signer=await provider.getSigner();
 const registry=new eth.Contract(config.registry,registryAbi,signer);
 const id=await registry.walletAccount(signer.address);
 const name:string=await registry.names(id);
 const pending=name?(await registry.account(name))[1]:eth.ZeroAddress;
 return {eth,config,provider,signer,registry,id,name,pending};
}
type Session=Awaited<ReturnType<typeof connect>>;

export function GroupLauncher({locale}:{locale:Locale}){
 const [open,setOpen]=useState(false),[session,setSession]=useState<Session>();
 const [nickname,setNickname]=useState(''),[wallet,setWallet]=useState(''),[title,setTitle]=useState(''),[description,setDescription]=useState('');
 const [members,setMembers]=useState<string[]>([]),[busy,setBusy]=useState(''),[error,setError]=useState(''),[receipt,setReceipt]=useState('');
 const [groups,setGroups]=useState<string[]>([]);
 const label=ui(locale,'Create Group','Crear grupo');
 useEffect(()=>{
  const injected=(window as any).ethereum;
  function reset(){setSession(undefined);setMembers([]);setGroups([]);setWallet('');setReceipt('');}
  injected?.on?.('accountsChanged',reset);
  injected?.on?.('chainChanged',reset);
  return ()=>{injected?.removeListener?.('accountsChanged',reset);injected?.removeListener?.('chainChanged',reset);};
 },[]);
 async function run(task:()=>Promise<void>){
  setBusy('Checking wallet…');setError('');
  try{await task();}catch(e:any){setError(e.shortMessage||e.message||'Request failed.');}finally{setBusy('');}
 }
 async function refresh(){
  const s=await connect();
  setSession(s);setNickname('');setWallet('');setMembers([]);
  setGroups(JSON.parse(localStorage.getItem(key(s))||'[]'));
 }
 function key(s:Session){return ['darwin.groups',s.config.chainId,s.config.registry,s.id].join('.');}
 function change(method:string,...args:string[]){
  return run(async()=>{
   setBusy('Confirm in your wallet…');
   const tx=await session!.registry[method](...args);
   setBusy('Waiting for confirmation…');await tx.wait();await refresh();
  });
 }
 async function add(){
  const s=session!;
  if(!valid(nickname)||[s.name,...members].includes(nickname))throw Error('Enter a different registered nickname.');
  if(await s.registry.accountAddress(s.eth.id(nickname))===s.eth.ZeroAddress)throw Error('Nickname not registered on this network.');
  setMembers([...members,nickname]);setNickname('');
 }
 async function create(){
  const s=session!;
  const ids=[s.id,...members.map(n=>s.eth.id(n))];
  const response=await fetch('/group.json',{cache:'no-store'});
  if(!response.ok)throw Error('Group deployment artifact unavailable.');
  const artifact=await response.json();
  if(s.eth.sha256(artifact.bytecode)!=='0x'+artifact.sha256)throw Error('Group bytecode checksum failed.');
  if(await s.registry.walletAccount(s.signer.address)!==s.id)throw Error('Reconnect your wallet.');
  const factory=new s.eth.ContractFactory(artifact.abi,artifact.bytecode,s.signer);
  setBusy('Confirm group creation in your wallet…');
  const args=[s.config.registry,s.config.moduleAddress,title.trim(),description.trim(),ids];
  const tx=await factory.getDeployTransaction(...args);
  if(s.eth.dataLength(tx.data)>49152)throw Error('Group exceeds the network deployment limit. Reduce the founder list or description.');
  const contract=await factory.deploy(...args);
  setReceipt(contract.deploymentTransaction()!.hash);
  setBusy('Waiting for the group to be deployed…');
  await contract.waitForDeployment();
  const group=new s.eth.Contract(contract.target,artifact.abi,s.provider);
  const summary=title.trim()+' · DAO '+await group.daoId()+' · '+contract.target;
  const updated=[summary,...groups];
  setGroups(updated);setTitle('');setDescription('');setMembers([]);
  localStorage.setItem(key(s),JSON.stringify(updated));
 }
 const s=session;
 const nick=<TextInput label="Nickname" description="3–32 lowercase letters, digits or underscores" value={nickname} onChange={e=>setNickname(e.currentTarget.value.trim().toLowerCase())}/>;
 return <Stack mt="lg" align="stretch">
 <Group><Button aria-expanded={open} leftSection={<Icon name="plus" size={16}/>} onClick={()=>setOpen(!open)}>{label}</Button></Group>
 {open&&<Paper withBorder radius="md" p="lg" maw={680}>
 <Stack>
 <Text fw={600}>On-chain groups</Text>
 <Text size="sm">Use a registered account. Demo profiles and groups are separate.</Text>
 {!s?<Button disabled={!!busy} onClick={()=>run(refresh)}>Connect wallet</Button>:<>
 <Text size="xs" style={{overflowWrap:'anywhere'}}>Chain {s.config.chainId} · {s.signer.address}</Text>
 {!s.name?<>{nick}<Group>
 <Button disabled={!!busy||!valid(nickname)} onClick={()=>change('register',nickname)}>Register account</Button>
 <Button variant="default" disabled={!!busy||!valid(nickname)} onClick={()=>change('acceptWalletChange',nickname)}>Accept wallet transfer</Button>
 </Group></>:<>
 <details><summary>Account @{s.name} · Change wallet</summary><Stack mt="sm">
 <Text size="sm">The new wallet must accept with this nickname. You keep your account address and scores.</Text>
 <TextInput label="New wallet address" value={wallet} onChange={e=>setWallet(e.currentTarget.value.trim())}/>
 <Button disabled={!!busy||!s.eth.isAddress(wallet)} onClick={()=>change('requestWalletChange',s.name,wallet)}>Request transfer</Button>
 {s.pending!==s.eth.ZeroAddress&&<><Text>Pending · {s.pending}</Text><Button disabled={!!busy} onClick={()=>change('cancelWalletChange',s.name)}>Cancel transfer</Button></>}
 </Stack></details>
 <TextInput required label="Group name" value={title} onChange={e=>setTitle(e.currentTarget.value)} error={size(title)>128?'Maximum 128 bytes':null}/>
 <Textarea required label="Public description" value={description} onChange={e=>setDescription(e.currentTarget.value)} error={size(description)>1024?'Maximum 1024 bytes':null}/>
 <Text fw={500}>Founders · 1 point each</Text>
 <Group><Text>@{s.name} (you)</Text>{members.map(n=><Button key={n} variant="light" disabled={!!busy} onClick={()=>setMembers(members.filter(m=>m!==n))}>@{n} ×</Button>)}</Group>
 {nick}<Button variant="default" disabled={!!busy||!valid(nickname)} onClick={()=>run(add)}>Add member</Button>
 <Text size="sm">Public on-chain data · +1 per journal submission, including unverified records. Voting lasts 21,600 blocks after snapshot activation. Quorum 50% rounded down. Execution delay 24 hours.</Text>
 <Button disabled={!!busy||!!nickname||!size(title)||!size(description)||size(title)>128||size(description)>1024} onClick={()=>run(create)}>Deploy group</Button>
 {groups.length>0&&<Text fw={500}>Created on this device</Text>}
 {groups.map(g=><Text size="sm" key={g} style={{overflowWrap:'anywhere'}}>{g}</Text>)}
 </>}
 </>}
 {busy&&<Text role="status">{busy}</Text>}
 {receipt&&<Text size="xs" style={{overflowWrap:'anywhere'}}>Transaction · {receipt}</Text>}
 {error&&<Alert color="red" role="alert">{error}</Alert>}
 </Stack></Paper>}
 </Stack>;
}
