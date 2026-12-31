// The Graph's block argument applies to both the result and its metadata.
const meta =
  "_meta(block:$block) { deployment hasIndexingErrors block { number hash timestamp } }";
const observation =
  "id version journalId journalEnabled name confidence recordType ipfsLink observedAt latitudeE6 longitudeE6 quantity method verified";
const provenance =
  "transactionHash logIndex blockNumber blockHash timestamp eventType actor";
const current = `${observation} author recordId createdAt updatedAt latestVersion { id ${provenance} }`;
const snapshot = `${observation} finding { id author } ${provenance}`;
export const status = `query Status($block:Block_height) { ${meta} }`;
export const finding = `query Finding($id:ID!, $block:Block_height) { ${meta} finding(id:$id,block:$block) { ${current} } }`;
export const version = `query Version($id:ID!, $block:Block_height) { ${meta} findingVersion(id:$id,block:$block) { ${snapshot} } }`;
export const findings = `query Findings($where:Finding_filter!, $first:Int!, $block:Block_height) {
 ${meta} findings(where:$where,first:$first,block:$block,orderBy:id,orderDirection:asc) { ${current} }
}`;
export const history = `query History($where:FindingVersion_filter!, $first:Int!, $block:Block_height) {
 ${meta} findingVersions(where:$where,first:$first,block:$block,orderBy:version,orderDirection:asc) { ${snapshot} }
}`;
