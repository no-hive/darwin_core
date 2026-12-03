/** Preview-facing identifiers. Internal relationships and Darwin Core identifiers stay intact. */
export function shortFindingId(id){const raw=String(id);if(/^[0-9a-f]{4}-[0-9a-f]{4}$/i.test(raw))return raw.toLowerCase();let hash=2166136261;for(const ch of raw){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619);}const hex=(hash>>>0).toString(16).padStart(8,'0');return hex.slice(0,4)+'-'+hex.slice(4);}
export function profileHandle(profile){return String(profile?.id||profile?.key||profile?.name||'').replace(/\.darwincore\.ath$/i,'').trim().toLowerCase().replace(/\s+/g,'-');}
