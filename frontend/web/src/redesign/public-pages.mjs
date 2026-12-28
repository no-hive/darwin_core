const pages = [
  ['home', 'index.html', 'Darwin Core Protocol connects biodiversity observations with verifiable data and contributor credit.'],
  ['vision', 'vision/index.html', 'Explore the Darwin Core Protocol vision for open, verifiable biodiversity research.'],
  ['about', 'about/index.html', 'Learn about Darwin Core Protocol and its approach to biodiversity data.'],
];

export function publicPages() {
  return pages.map(([name, relative, description]) => ({
    source: new URL(`./pages/${name}.html`, import.meta.url),
    relative,
    description,
  }));
}
