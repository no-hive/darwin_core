// Use only a dedicated local Anvil node with unlocked development accounts.
import {ContractFactory,JsonRpcProvider} from 'ethers';
import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['../../contracts/integration/prepare-group.mjs'],{stdio:'inherit'});
await copyFile('../../contracts/integration/out/group.json','dist/group.json');
// Shared contracts have a separate runtime-oriented profile.
execFileSync('forge',['build','--no-lint','src/Group.sol'],{cwd:'../../contracts/integration',stdio:'inherit',env:{...process.env,FOUNDRY_PROFILE:'default'}});
const provider=new JsonRpcProvider('http://127.0.0.1:18545');
if ((await provider.getNetwork()).chainId!==31337n || !(await provider.send('web3_clientVersion',[])).toLowerCase().includes('anvil')) throw Error('Expected local Anvil');
const signer=await provider.getSigner(0);
async function deploy(name,...args){
  const artifact=JSON.parse(await readFile('../../contracts/integration/out/'+name+'.sol/'+name+'.json'));
  const contract=await new ContractFactory(artifact.abi,artifact.bytecode.object,signer).deploy(...args);
  await contract.waitForDeployment();
  return contract.target;
}
const registry=await deploy('AccountRegistry');
const scores=await deploy('ScoreStorage');
const protocol=await deploy('DarwinCoreProtocol',await signer.getAddress(),scores);
const moduleAddress=await deploy('DarwinScoreModule',protocol,scores);
const config={chainId:31337,registry,moduleAddress,protocol,scores};
await writeFile('dist/group-network.json',JSON.stringify(config));
console.log(config);
