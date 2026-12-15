import { readFileSync } from 'node:fs';

const current = JSON.parse(readFileSync(0, 'utf8'));
const indexed = JSON.parse(readFileSync(new URL('./abis/DarwinCoreProtocol.json', import.meta.url), 'utf8'));
const names = ['RecordUpdated', 'RecordVerified', 'VerificationCancelled'];
const signature = (abi, name) => abi.filter(item => item.type === 'event' && item.name === name).map(item => ({
  name: item.name, anonymous: item.anonymous,
  inputs: item.inputs.map(({name, type, indexed}) => ({name, type, indexed}))
}));
for (const name of names) {
  const expected = signature(current, name);
  if (expected.length !== 1 || JSON.stringify(expected) !== JSON.stringify(signature(indexed, name))) {
    console.error(`${name} differs from the contract ABI. Regenerate: cd contracts/main-protocol && forge inspect DarwinCoreProtocol abi --json > ../../subgraph/abis/DarwinCoreProtocol.json`);
    process.exit(1);
  }
}
console.log('Subgraph event ABI matches Main Protocol.');
