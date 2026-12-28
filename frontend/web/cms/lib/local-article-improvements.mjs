// Local editorial additions. Sanity documents remain unchanged.
const examples = {
  'what-is-darwin-core-standard': {
    heading: 'An example occurrence record',
    intro: 'Imagine recording a flowering plant during a field visit. A simple occurrence record might describe the observation using these Darwin Core terms. The values below are fictional and illustrate the fields, not a verified identification.',
    rows: [
      ['Term', 'Example value', 'Meaning'],
      ['occurrenceID', 'survey-2026-0042', 'A stable identifier for this record'],
      ['scientificName', 'Poa annua', 'The scientific name recorded for the organism'],
      ['eventDate', '2026-05-14', 'The date of the observation'],
      ['decimalLatitude / decimalLongitude', '45.26 / 19.85', 'The reported location in decimal degrees'],
      ['basisOfRecord', 'HumanObservation', 'The kind of evidence represented'],
    ],
    note: 'These fields do not prove the identification or make coordinates precise. Keep evidence, coordinate uncertainty, permissions and the source of the identification alongside the record where appropriate. Check the destination’s current requirements before publishing.',
    links: [
      ['Prepare a biodiversity CSV', 'prepare-biodiversity-csv-darwin-core'],
      ['Understand event dates', 'darwin-core-event-date-format'],
    ],
  },
  'prepare-biodiversity-csv-darwin-core': {
    heading: 'A small mapping example',
    intro: 'Suppose one row in a source spreadsheet describes one observation. First confirm what each source column means with the person who collected it. This fictional example uses a period-only date to avoid inventing a day.',
    rows: [
      ['Source column', 'Source value', 'Darwin Core term', 'Exported value'],
      ['record_id', 'obs-0042', 'occurrenceID', 'obs-0042'],
      ['species', 'Poa annua', 'scientificName', 'Poa annua'],
      ['survey_date', '2026-05', 'eventDate', '2026-05'],
      ['lat', '45.26', 'decimalLatitude', '45.26'],
      ['lon', '19.85', 'decimalLongitude', '19.85'],
    ],
    note: 'A corresponding CSV header is occurrenceID,scientificName,eventDate,decimalLatitude,decimalLongitude. Preserve the identifier as text, verify the coordinate reference system, and keep an untouched source. The table is a mapping example, not a complete publishing template.',
    links: [
      ['Learn what Darwin Core describes', 'what-is-darwin-core-standard'],
      ['Review dates and intervals', 'darwin-core-event-date-format'],
    ],
  },
  'darwin-core-event-date-format': {
    heading: 'Examples for a review queue',
    intro: 'The following fictional inputs show how a curator might document the precision and ambiguity of a date before export.',
    rows: [
      ['Source value', 'Possible eventDate', 'Decision'],
      ['2026-05-14', '2026-05-14', 'A specific day, if the source confirms it'],
      ['May 2026', '2026-05', 'A month without an invented day'],
      ['2026-05-14 to 2026-05-16', '2026-05-14/2026-05-16', 'An interval, if both endpoints are known'],
      ['03/04/2026', 'Review required', 'Could mean 3 April or 4 March'],
      ['Unknown', 'Blank', 'Do not substitute the import date'],
    ],
    note: 'Record the original value and the reason for each decision. Confirm the accepted precision and interval syntax with the destination and the Darwin Core term guidance before publishing.',
    links: [
      ['Prepare a biodiversity CSV', 'prepare-biodiversity-csv-darwin-core'],
      ['Review possible duplicates', 'biodiversity-data-deduplication'],
    ],
  },
  'biodiversity-data-deduplication': {
    heading: 'A fictional three-row review',
    intro: 'These rows could appear similar after combining two exports. Similarity is a reason to investigate, not proof that records are duplicates.',
    rows: [
      ['Row', 'Identifier and observation', 'Review decision'],
      ['A', 'obs-0042; Poa annua; 2026-05-14; same location and photo as B', 'Keep the source and compare its provenance with B'],
      ['B', 'obs-0042; Poa annua; 2026-05-14; same location and photo as A', 'Possibly a re-export of A; verify before linking or excluding'],
      ['C', 'obs-0043; Poa annua; 2026-05-14; same site, different photo', 'Keep separate unless evidence shows the records represent the same occurrence'],
    ],
    note: 'Record the evidence and reviewer decision, preserve each source row, and make any exclusion reversible. A shared identifier is useful evidence, but source systems can reuse or corrupt identifiers.',
    links: [
      ['Prepare a biodiversity CSV', 'prepare-biodiversity-csv-darwin-core'],
      ['Review dates and intervals', 'darwin-core-event-date-format'],
    ],
  },

  'research-contributor-credit-beyond-authorship': {
    heading: 'An example contribution record',
    intro: 'Imagine three people preparing a public dataset. The following fictional records show how a project could describe contributions without turning them into a score or making an authorship decision.',
    rows: [
      ['Contributor', 'Contribution', 'Evidence and review'],
      ['Field observer', 'Collected and documented observations', 'Field log linked to the dataset release'],
      ['Data curator', 'Checked coordinates and documented corrections', 'Reviewed correction log'],
      ['Software contributor', 'Prepared a validation script', 'Reviewed code change and version'],
    ],
    note: 'These labels describe a proposed local record, not formal CRediT classifications. Ask contributors to review the wording, public name and evidence before publication. If using CRediT, choose the official role that fits the work and follow the relevant publication’s authorship policy.',
    links: [
      ['From observation to evidence', 'citizen-science-biodiversity-data'],
      ['Maintaining a biodiversity data commons', 'biodiversity-data-commons-desci'],
    ],
  },
  'ipfs-research-data-persistence': {
    heading: 'A release and retrieval checklist',
    intro: 'A fictional research team deposits a dataset and notebook. This example records the work needed to make the release understandable and retrievable.',
    rows: [
      ['Record', 'What the team keeps'],
      ['Release', 'A version identifier, release date and description of the files'],
      ['Content identifier', 'The CID together with the import and packaging method'],
      ['Verification', 'A file manifest and checksums for an independently downloaded copy'],
      ['Preservation', 'Responsible operators, independent copies, retention period and contact'],
      ['Retrieval test', 'Date, retrieval route, result and action taken if a check fails'],
    ],
    note: 'A CID identifies a content representation; it does not fund storage or guarantee future availability. Document an alternative repository or retrieval route and review whether the data can be shared before distribution.',
    links: [
      ['Prepare data for a release', 'prepare-biodiversity-csv-darwin-core'],
      ['Care for shared data infrastructure', 'biodiversity-data-commons-desci'],
    ],
  },
  'darwin-core-vs-gbif': {
    heading: 'How the pieces fit together',
    intro: 'A local collection wants to share a table of observations. The example below separates the data vocabulary from the publishing network.',
    rows: [
      ['Part', 'Role in the example'],
      ['Darwin Core, maintained by TDWG', 'Provides terms such as scientificName and eventDate for describing biodiversity information'],
      ['Collection or publisher', 'Maps its data, supplies metadata and chooses appropriate sharing conditions'],
      ['GBIF network and infrastructure', 'Helps publishers share datasets and makes indexed biodiversity data discoverable'],
      ['Data user', 'Reviews the source, terms and limitations before reuse'],
    ],
    note: 'A Darwin Core-formatted table is not automatically published through GBIF. A publisher must follow the appropriate GBIF publishing process and its requirements for the dataset type.',
    links: [
      ['Learn what Darwin Core describes', 'what-is-darwin-core-standard'],
      ['Prepare a biodiversity CSV', 'prepare-biodiversity-csv-darwin-core'],
    ],
  },
  'darwin-core-occurrence-event-taxon': {
    heading: 'One field visit, three concepts',
    intro: 'During a fictional survey, a researcher visits one meadow and records a plant. The concepts answer different questions about that visit.',
    rows: [
      ['Concept', 'Example', 'Question it answers'],
      ['Event', 'A survey of a meadow on 14 May 2026', 'When and where did the sampling activity happen?'],
      ['Taxon', 'Poa annua, as identified in this example', 'Which named organism or taxonomic concept is involved?'],
      ['Occurrence', 'A documented observation of Poa annua during that survey', 'What evidence records the organism in that context?'],
    ],
    note: 'One event may have several occurrence records. Identifications can change, and the way records are linked depends on the dataset and publishing format. Keep the evidence and identification history needed to interpret them.',
    links: [
      ['Learn the Darwin Core basics', 'what-is-darwin-core-standard'],
      ['Prepare an occurrence CSV', 'prepare-biodiversity-csv-darwin-core'],
    ],
  },
  'citizen-science-biodiversity-data': {
    heading: 'From a photograph to a reusable observation',
    intro: 'A volunteer photographs a plant during a fictional local survey. Each step below adds context without requiring an immediate or certain species identification.',
    rows: [
      ['Step', 'Information to retain'],
      ['Observation', 'The original photograph, observation date and location at an appropriate precision'],
      ['Identification', 'A proposed name, who identified it and any uncertainty or later correction'],
      ['Community review', 'The evidence considered and the status or outcome of the review'],
      ['Sharing', 'Permission, reuse terms and any restrictions needed to protect sensitive locations'],
    ],
    note: 'A photograph can support review but may not contain enough evidence for a species-level identification. Sharing exact coordinates or a person’s details requires decisions appropriate to the observation and community.',
    links: [
      ['See an example Darwin Core record', 'what-is-darwin-core-standard'],
      ['Record contributor credit', 'research-contributor-credit-beyond-authorship'],
    ],
  },
  'what-is-desci-decentralized-science': {
    heading: 'Follow one proposed research workflow',
    intro: 'A community wants to review biodiversity observations. This fictional example shows where decentralized coordination could be tested and where ordinary research responsibilities still apply.',
    rows: [
      ['Activity', 'Possible approach', 'Question to resolve'],
      ['Coordinate', 'Members discuss priorities and a group makes a decision', 'Who participates and how are disagreements handled?'],
      ['Fund work', 'Contributors propose a small data-quality task', 'Who checks delivery and manages available funds?'],
      ['Review evidence', 'Researchers inspect observations and document decisions', 'What evidence and expertise are needed?'],
      ['Share results', 'A dataset and its methods are made available for reuse', 'Who maintains access, permissions and corrections?'],
    ],
    note: 'These are illustrative choices, not claims about deployed Darwin Core Protocol features. Decentralized decision-making does not by itself verify a scientific claim or guarantee sustainable data access.',
    links: [
      ['Explore shared biodiversity infrastructure', 'biodiversity-data-commons-desci'],
      ['Understand the Darwin Core standard', 'what-is-darwin-core-standard'],
    ],
  },
  'biodiversity-data-commons-desci': {
    heading: 'A small example of shared maintenance',
    intro: 'Imagine a local collection that has a useful spreadsheet but no documented export process. The proposal below describes an illustrative contribution, not a completed project.',
    rows: [
      ['Need', 'Possible contribution', 'How to check the outcome'],
      ['Unclear column meanings', 'Create a reviewed mapping to relevant Darwin Core terms', 'A custodian checks the mapping against source records'],
      ['Repeated manual work', 'Document a repeatable export and validation process', 'A second person reproduces the export from the same input'],
      ['Unclear corrections', 'Keep a change log and a contact for reported errors', 'Readers can find the log and understand how to report a problem'],
      ['Future access', 'Agree who retains the release and for how long', 'Test retrieval and record the result'],
    ],
    note: 'Agree the task with the collection’s custodians and document permissions and ongoing costs. A successful one-time export does not guarantee maintenance or preservation.',
    links: [
      ['Prepare a biodiversity CSV', 'prepare-biodiversity-csv-darwin-core'],
      ['Plan retrieval and preservation', 'ipfs-research-data-persistence'],
    ],
  },
};

function textBlock(key, text, style = 'normal') {
  return {_key:key, _type:'block', style, markDefs:[], children:[{_key:`${key}-text`, _type:'span', marks:[], text}]};
}

function linkBlock(key, links) {
  return {
    _key:key, _type:'block', style:'normal',
    markDefs:links.map(([label, slug], index) => ({_key:`${key}-link-${index}`, _type:'link', href:`/en/blog/${slug}/`})),
    children:links.flatMap(([label], index) => [
      ...(index ? [{_key:`${key}-separator-${index}`, _type:'span', marks:[], text:' · '}] : []),
      {_key:`${key}-label-${index}`, _type:'span', marks:[`${key}-link-${index}`], text:label},
    ]),
  };
}

export function applyLocalArticleImprovements(snapshot) {
  for (const article of snapshot.catalogs.en) {
    if (article.slug === 'darwin-core-occurrence-event-taxon') {
      article.seoDescription = 'Learn the difference between an occurrence, an event and a taxon, and explore field-survey modelling questions for your dataset.';
    }
    const example = examples[article.slug];
    if (!example) continue;
    const prefix = 'local-practical-example';
    article.body = [
      ...article.body.filter(block => !block._key?.startsWith(prefix)),
      textBlock(`${prefix}-heading`, example.heading, 'h2'),
      textBlock(`${prefix}-intro`, example.intro),
      {_key:`${prefix}-table`, _type:'table', firstRowHeader:true, rows:example.rows.map((cells, index) => ({_key:`${prefix}-row-${index}`, _type:'row', cells}))},
      textBlock(`${prefix}-note`, example.note),
      textBlock(`${prefix}-more-heading`, 'Continue reading', 'h2'),
      linkBlock(`${prefix}-links`, example.links),
    ];
    article.relatedArticles = example.links.map(([, slug]) => slug);
  }
  return snapshot;
}
