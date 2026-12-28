import React from "react";
type Props={state?:"happy"|"thinking"|"sleepy"|"celebrate";className?:string;alt?:string};
/** Placeholder-safe mascot wrapper. Replace state mapping as individual transparent mascot poses are added. */
const stateAsset:Record<NonNullable<Props["state"]>,string>={happy:"mascot-original-strip.webp",thinking:"mascot-original-strip.webp",sleepy:"mascot-original-strip.webp",celebrate:"mascot-original-strip.webp"};
export function MbMascot({state="happy",className,alt="Mandarin Bloom flower mascot"}:Props){return <img className={className} src={`/mandarin-bloom/characters/mascot/reference/${stateAsset[state]}`} alt={alt} loading="lazy"/>;}
