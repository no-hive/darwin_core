import type {ReactNode} from 'react';
export function ContextPanel({title,children}:{title:string;children:ReactNode}){return <aside className="work-context"><div className="context-title">{title}</div><div className="work-context-body">{children}</div></aside>}
