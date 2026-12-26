/* Original, documented semver method — see docs/METHOD.md.
   Rules (standard semver + conventional commits):
     breaking -> major | feat -> minor | fix/perf -> patch | docs/chore only -> patch (configurable: none)
   Pre-1.0 (SemVer spec item 4, opt-in toggle): breaking -> minor, feat -> patch. */
export function parseVersion(v){
  const m = String(v||'').trim().replace(/^v/i,'').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/);
  if(!m) return null;
  return { major:+m[1], minor:+m[2], patch:+m[3], pre:m[4]||'' };
}
export const formatVersion = v => `${v.major}.${v.minor}.${v.patch}${v.pre?'-'+v.pre:''}`;

/**
 * Compute the next semantic version, with its working shown.
 * @param {string} current e.g. "1.4.2" (v-prefix / prerelease allowed)
 * @param {import('./parser.js').Commit[]} commits active set decides the bump
 * @param {{preOneRules?:boolean, choreBump?:('patch'|'none')}} [opts]
 * @returns {{current:string,next:string,bump:string,pre1Applied:boolean,
 *   counts:object,reasons:{hash:string,subject:string,why:string}[]}
 *   | {error:string}} an error object, never a guessed version
 */
export function computeNext(current, commits, opts={}){
  const { preOneRules=true, choreBump='patch' } = opts;
  const cur = parseVersion(current);
  if(!cur) return { error:'Enter a valid version like 1.4.2 (optionally v1.4.2 or 1.0.0-beta.1).' };
  const active = (commits||[]).filter(c=>!c.excluded);
  const breaking = active.filter(c=>c.breaking);
  const feats = active.filter(c=>!c.breaking && c.type==='feat');
  const fixes = active.filter(c=>!c.breaking && ['fix','perf','revert'].includes(c.type));
  const others = active.filter(c=>!breaking.includes(c) && !feats.includes(c) && !fixes.includes(c));
  const pre1 = cur.major===0 && preOneRules;
  let bump='none', reasons=[];
  const cite = (list, why) => list.forEach(c=>reasons.push({hash:c.hash||'—', subject:c.subject, why}));
  if(breaking.length){ bump = pre1 ? 'minor' : 'major'; cite(breaking, pre1?'breaking change (pre-1.0: minor, not major)':'breaking change'); }
  else if(feats.length){ bump = pre1 ? 'patch' : 'minor'; cite(feats, pre1?'new feature (pre-1.0: patch)':'new feature'); }
  else if(fixes.length){ bump='patch'; cite(fixes,'fix / performance'); }
  else if(others.length && choreBump==='patch'){ bump='patch'; cite(others,'docs/chore only — patch by your setting'); }
  else if(others.length){ cite(others,'docs/chore only — no bump by your setting'); }

  const next = {...cur, pre:''};
  if(bump==='major'){ next.major++; next.minor=0; next.patch=0; }
  else if(bump==='minor'){ next.minor++; next.patch=0; }
  else if(bump==='patch'){ next.patch++; }
  return { current:formatVersion(cur), next:formatVersion(next), bump, pre1Applied:pre1 && (breaking.length>0||feats.length>0),
    counts:{breaking:breaking.length, features:feats.length, fixes:fixes.length, other:others.length, total:active.length}, reasons };
}
