import React from "react";
type Props={name:string;size?:number;className?:string;title?:string};
/** Loads a local SVG icon by stable name. Keep icon files in public/mandarin-bloom/icons. */
export function MbIcon({name,size=24,className,title}:Props){return <img src={`/mandarin-bloom/icons/${name}.svg`} width={size} height={size} className={className} alt={title??""} aria-hidden={!title}/>;}
