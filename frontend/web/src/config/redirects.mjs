// Explicit entry-point redirects only. Do not generate locale/legacy aliases.
export const REDIRECTS=Object.freeze({
 '/':'/en/concept/',
 '/en/':'/en/concept/',
 '/en/api/':'/en/developers/',
 '/en/sdk/':'/en/developers/'
});

export const PRESERVE_REDIRECT_QUERY=new Set(Object.keys(REDIRECTS));
