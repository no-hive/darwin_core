// Run against an isolated local Anvil and a local build only.
import { chromium } from '@playwright/test';
import { JsonRpcProvider } from 'ethers';
import { ASSETS } from './serve.mjs';
const rpc=new JsonRpcProvider('http://127.0.0.1:18545');
if((await rpc.getNetwork()).chainId!==31337n)throw Error('Expected Anvil');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
const page=await browser.newPage({viewport:{width:1440,height:950}});
page.setDefaultTimeout(10000);
try{
 const wallets=await rpc.send('eth_accounts',[]);
 let wallet=0;
 await page.exposeFunction('testRpc',async({method,params=[]})=>{
  if(['eth_requestAccounts','eth_accounts'].includes(method))return [wallets[wallet]];
  if(!method.startsWith('eth_'))throw Error(method);
  return rpc.send(method,params);
 });
 await page.addInitScript(()=>{window.ethereum={request:window.testRpc};});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='http://localhost:4173')return route.abort();
  const r=await ASSETS.fetch(url);
  await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
 });
 const button=name=>page.getByRole('button',{name,exact:true}).click();
 const prefix='user'+Date.now();
 for(wallet of [1,2]){
  await page.goto('http://localhost:4173/en/app/groups/');
  await button('Create Group');
  await button('Connect wallet');
  await page.getByLabel('Nickname',{exact:true}).fill(prefix+wallet);
  await button('Register account');
  await page.getByText('Account @'+prefix+wallet,{exact:false}).waitFor();
 }
 await page.getByLabel('Group name').fill('Field survey');
 await page.getByLabel('Public description').fill('Test group');
 await page.getByLabel('Nickname',{exact:true}).fill(prefix+1);
 await button('Add member');
 await button('Deploy group');
 console.log(await page.getByText('Field survey · DAO',{exact:false}).innerText({timeout:25000}));
} catch(e){console.error((await page.locator('body').innerText()).slice(-800));throw e;}
finally{await browser.close();rpc.destroy();}
