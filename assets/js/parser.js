/* Commit parser — pure, testable, no DOM.
   Accepts: git log --oneline, conventional commits, full git log blocks
   (commit/Author:/Date: + body with BREAKING CHANGE / Co-authored-by),
   and plain lines. */
export const GROUPS = [
  { id:'breaking', label:'Breaking Changes', stamp:'BREAKING' },
  { id:'features', label:'Features', stamp:'NEW' },
  { id:'fixes', label:'Fixes', stamp:'FIXED' },
  { id:'performance', label:'Performance', stamp:'FASTER' },
  { id:'docs', label:'Documentation', stamp:'DOCS' },
  { id:'chores', label:'Chores & Internal', stamp:'INTERNAL' },
];
const TYPE_GROUP = { feat:'features', feature:'features', fix:'fixes', bugfix:'fixes', perf:'performance',
  docs:'docs', doc:'docs', chore:'chores', refactor:'chores', test:'chores', ci:'chores', build:'chores', style:'chores', revert:'fixes' };
const CONV = /^(\w+)(\(([^)]+)\))?(!)?:\s*(.+)$/;

export function groupFor(type, breaking){
  if(breaking) return 'breaking';
  return TYPE_GROUP[(type||'').toLowerCase()] || 'chores';
}

function makeCommit({hash='', subject='', author='', coAuthors=[], body=''}){
  let type='', scope='', breaking=false, text=subject.trim();
  const m = text.match(CONV);
  if(m && TYPE_GROUP[m[1].toLowerCase()] !== undefined || (m && ['feat','fix','perf','docs','chore','refactor','test','ci','build','style','revert'].includes(m[1].toLowerCase()))){
    type=m[1].toLowerCase(); scope=m[3]||''; breaking=!!m[4]; text=m[5].trim();
  }
  if(/BREAKING[ -]CHANGE/i.test(body) || /BREAKING[ -]CHANGE/i.test(subject)) breaking=true;
  // footers inside body
  const co = [...body.matchAll(/Co-authored-by:\s*([^<\n]+)(?:<[^>]*>)?/gi)].map(x=>x[1].trim());
  coAuthors = [...new Set([...coAuthors, ...co])];
  return { id: (hash||subject).slice(0,40)+Math.random().toString(36).slice(2,7),
    hash: hash.slice(0,12), type, scope, subject:text, raw:subject, breaking,
    author: author.replace(/<[^>]*>/g,'').trim(), coAuthors,
    group: groupFor(type, breaking), excluded:false };
}

/** @typedef {{id:string,hash:string,type:string,scope:string,subject:string,
 *   raw:string,breaking:boolean,author:string,coAuthors:string[],
 *   group:string,excluded:boolean}} Commit */
/**
 * Parse git history in any of the supported shapes.
 * @param {string} input full `git log`, `--oneline`, conventional or plain lines
 * @returns {Commit[]} structured commits, grouped and credit-ready
 */
export function parseCommits(input){
  const text = String(input||'').replace(/\r\n/g,'\n').trim();
  if(!text) return [];
  const commits=[];
  // Full git log blocks: lines starting "commit <sha>"
  if(/^commit [0-9a-f]{7,40}\b/m.test(text)){
    const blocks = text.split(/\n(?=commit [0-9a-f]{7,40}\b)/);
    for(const block of blocks){
      const lines = block.split('\n');
      const hash = (lines[0].match(/^commit ([0-9a-f]+)/)||[])[1]||'';
      let author='', bodyLines=[], subject='';
      for(const line of lines.slice(1)){
        if(/^Author:/i.test(line)) author=line.replace(/^Author:\s*/i,'');
        else if(/^(Date|Merge):/i.test(line)) continue;
        else { const t=line.replace(/^ {4}/,''); if(!subject && t.trim()) subject=t.trim(); else bodyLines.push(t); }
      }
      if(subject) commits.push(makeCommit({hash, subject, author, body:bodyLines.join('\n')}));
    }
    return commits;
  }
  for(const rawLine of text.split('\n')){
    const line = rawLine.trim();
    if(!line || line.startsWith('#')) continue;
    // git log --oneline : "<hash> <subject>"  (hash 7-40 hex, must contain a digit or be >=7)
    let m = line.match(/^([0-9a-f]{7,40})\s+(.+)$/i);
    if(m && /[0-9]/.test(m[1])){ commits.push(makeCommit({hash:m[1], subject:m[2]})); continue; }
    let subject=line.replace(/^[-*]\s+/,'');
    commits.push(makeCommit({subject}));
  }
  return commits;
}

/** Count authors + co-authors over active (non-excluded) commits.
 *  @param {Commit[]} commits
 *  @returns {{name:string,commits:number,coAuthored:number,total:number}[]} */
export function extractCredits(commits){
  const map = new Map();
  const add = (name, role) => {
    const key = name.trim().toLowerCase(); if(!key) return;
    if(!map.has(key)) map.set(key,{name:name.trim(), commits:0, coAuthored:0, total:0});
    const e=map.get(key); if(role==='author') e.commits++; else e.coAuthored++; e.total++;
  };
  for(const c of commits){ if(c.excluded) continue; if(c.author) add(c.author,'author'); (c.coAuthors||[]).forEach(n=>add(n,'co')); }
  return [...map.values()].sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name));
}

export function creditsMarkdown(credits){
  if(!credits.length) return '';
  return '## Contributors\n\n' + credits.map(c=>`- ${c.name} — ${c.total} contribution${c.total===1?'':'s'}${c.coAuthored?` (${c.coAuthored} co-authored)`:''}`).join('\n') + '\n';
}

export const SAMPLE = `a1b2c3d feat(parser): support git log --oneline input
e4f5a6b feat!: drop Node 16 support
7c8d9e0 fix(editor): escape HTML in live preview
1a2b3c4 perf(charts): render SVG in one pass
5d6e7f8 docs: document the semver method
9a0b1c2 chore(ci): pin actions to SHAs
3d4e5f6 feat(export): GitHub release draft JSON
7a8b9c0 fix: semver pre-1.0 breaking bump`;
export const SAMPLE_FULL = `commit 9f31ac2e77b04d1a
Author: Mohan Rathod <mohan@example.com>
Date:   Mon Dec 22 10:00:00 2026 +0530

    feat(api)!: rename /v1/notes to /v2/notes

    BREAKING CHANGE: clients must update the base path.
    Co-authored-by: Pawan Rathod <pawan@example.com>`;
