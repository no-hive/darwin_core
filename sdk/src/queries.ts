const meta =
  "_meta { deployment hasIndexingErrors block { number hash timestamp } }";
const observation =
  "id version journalId journalEnabled name confidence recordType ipfsLink observedAt latitudeE6 longitudeE6 quantity method verified";
const provenance = "transactionHash logIndex blockNumber blockHash timestamp";
const current = `${observation} author recordId createdAt updatedAt latestVersion { id ${provenance} }`;
const snapshot = `${observation} finding { id author } ${provenance}`;
export const status = `query Status { ${meta} }`;
export const finding = `query Finding($id: ID!) { ${meta} finding(id:$id) { ${current} } }`;
export const version = `query Version($id: ID!) { ${meta} findingVersion(id:$id) { ${snapshot} } }`;
export const findings = `query Findings($where: Finding_filter!, $first: Int!) {
 ${meta} findings(where:$where, first:$first, orderBy:id, orderDirection:asc) { ${current} }
}`;
export const history = `query History($where: FindingVersion_filter!, $first: Int!) {
 ${meta} findingVersions(where:$where, first:$first, orderBy:version, orderDirection:asc) { ${snapshot} }
}`;
