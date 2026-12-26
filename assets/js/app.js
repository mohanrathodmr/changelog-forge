import { parseCommits, extractCredits, creditsMarkdown, GROUPS, SAMPLE, SAMPLE_FULL } from './parser.js';
import { computeNext } from './semver.js';
import { load, save, saveNow } from './store.js';
import { barChart, releasesPerMonth, commitsByType } from './charts.js';
import { esc, cap, download, copyText, mdToHtml, fmtDate, uid } from './utils.js';

const $ = id => document.getElementById(id);
let state = load();
const active = () => state.commits.filter(c => !c.excluded);
const semver = () => computeNext(state.currentVersion, state.commits, { preOneRules: state.preOne, choreBump: state.choreBump });

/* ---------- notes generation ---------- */
function grouped(){
  return GROUPS.map(g => ({ ...g, items: active().filter(c => c.group === g.id) })).filter(g => g.items.length);
}
function line(c, github){
  const scope = c.scope ? `**${c.scope}:** ` : '';
  const hash = c.hash ? (github ? ` (${c.hash})` : ` \`${c.hash}\``) : '';
  return `- ${scope}${cap(c.subject)}${hash}`;
}
export function buildNotes(){
  const sv = semver(); const version = sv.error ? state.currentVersion : sv.next;
  const date = fmtDate(Date.now()); const project = state.project || 'your-project';
  const credits = extractCredits(state.commits);
  const groups = grouped();
  if (state.template === 'minimal') {
    let out = `# ${project} ${version} (${date})\n\n`;
    groups.forEach(g => { out += `## ${g.label}\n` + g.items.map(c => line(c)).join('\n') + '\n\n'; });
    if (credits.length) out += creditsMarkdown(credits);
    return out.trim() + '\n';
  }
  if (state.template === 'github') {
    let out = `## What's Changed in ${version}\n\n`;
    const breaking = groups.find(g => g.id === 'breaking');
    if (breaking) out += `> **Breaking:** read the migration notes before upgrading.\n\n`;
    groups.forEach(g => { out += `### ${g.label}\n` + g.items.map(c => line(c, true)).join('\n') + '\n\n'; });
    if (credits.length) out += `### Contributors\n` + credits.map(c => `- @${c.name.replace(/\s+/g,'')} (${c.name})`).join('\n') + '\n\n';
    out += `**Full Changelog**: compare \`v${state.currentVersion}...v${version}\`\n`;
    return out;
  }
  // Keep a Changelog
  let out = `# Changelog\n\nAll notable changes to ${project} are documented here.\nFormat follows Keep a Changelog; versioning follows Semantic Versioning.\n\n## [${version}] - ${date}\n\n`;
  const kacl = { breaking:'Changed', features:'Added', fixes:'Fixed', performance:'Changed', docs:'Changed', chores:'Changed' };
  const merged = {};
  groups.forEach(g => { (merged[kacl[g.id]] ||= []).push(...g.items.map(c => ({...c, _g:g.label}))); });
  ['Added','Changed','Fixed'].forEach(k => {
    if (!merged[k]?.length) return;
    out += `### ${k}\n` + merged[k].map(c => c._g === 'Breaking Changes' ? `- **BREAKING:** ${cap(c.subject)}${c.hash?` \`${c.hash}\``:''}` : line(c)).join('\n') + '\n\n';
  });
  if (credits.length) out += creditsMarkdown(credits) + '\n';
  return out.trim() + '\n';
}

/* ---------- rendering ---------- */
function renderSummary(){
  const a = active(); const sv = semver();
  if (!state.commits.length) { $('parseSummary').innerHTML=''; return; }
  const cells = [[state.commits.length,'commits set'],[a.length,'in release'],
    [a.filter(c=>c.breaking).length,'breaking'],[a.filter(c=>c.type==='feat').length,'features'],
    [sv.error?'?':sv.next,'next version']];
  $('parseSummary').innerHTML = cells.map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
}
function renderBoard(){
  const wrap = $('boardWrap');
  if (!state.commits.length) { wrap.innerHTML = '<p class="empty">The drawers are empty. Feed commits into No. 01 above — or load the sample to see the press work.</p>'; return; }
  wrap.innerHTML = GROUPS.map(g => {
    const items = state.commits.filter(c => c.group === g.id);
    if (!items.length) return '';
    return `<div class="drawer"><div class="drawer-head"><h3>${g.label}</h3>
      <span class="drawer-stamp">${g.stamp}</span><span class="count">${items.filter(c=>!c.excluded).length} / ${items.length} in</span></div>
      ${items.map(c => `<div class="commit${c.excluded?' excluded':''}" data-id="${esc(c.id)}">
        <span class="hash">${esc(c.hash||'—')}</span>
        <span><input type="text" value="${esc(c.subject)}" data-edit="${esc(c.id)}" aria-label="Edit change text">
        <span class="meta">${esc([c.type, c.scope, c.author, c.breaking?'BREAKING':''].filter(Boolean).join(' · '))}</span></span>
        <span class="actions">
          <label class="muted small">Move <select data-move="${esc(c.id)}" aria-label="Move to group">
            ${GROUPS.map(o=>`<option value="${o.id}"${o.id===c.group?' selected':''}>${o.label}</option>`).join('')}
          </select></label>
          <button class="icon-btn" type="button" data-exclude="${esc(c.id)}" aria-pressed="${c.excluded}" title="${c.excluded?'Include in release':'Exclude from release'}" aria-label="${c.excluded?'Include':'Exclude'}: ${esc(c.subject)}">${c.excluded?'+':'×'}</button>
        </span></div>`).join('')}
    </div>`;
  }).join('');
}
function renderSemver(){
  const sv = semver();
  $('rsProject').textContent = state.project || 'your-project';
  if (sv.error) {
    $('rsFrom').textContent = state.currentVersion || '?'; $('rsTo').textContent = '—';
    $('rsBump').textContent = sv.error; $('rsCounts').textContent = ''; $('semverTrail').innerHTML = '';
    return sv;
  }
  $('rsFrom').textContent = sv.current; $('rsTo').textContent = sv.next;
  $('rsBump').textContent = sv.bump === 'none' ? 'no bump' : `${sv.bump} bump${sv.pre1Applied?' · pre-1.0 rules applied':''}`;
  $('rsCounts').textContent = `${sv.counts.total} changes · ${sv.counts.breaking} breaking · ${sv.counts.features} features · ${sv.counts.fixes} fixes`;
  $('stampText').textContent = `v${sv.next} FORGED`;
  $('semverTrail').innerHTML = `<h3>Why ${esc(sv.next)}? The working:</h3>` + (sv.reasons.length
    ? `<ul>${sv.reasons.map(r=>`<li><code>${esc(r.hash)}</code> ${esc(cap(r.subject))} — <span class="why">${esc(r.why)}</span></li>`).join('')}</ul>`
    : '<p class="muted">No active commits yet, so nothing forces a bump.</p>');
  return sv;
}
function renderCredits(){
  const credits = extractCredits(state.commits); const wrap = $('creditsWrap');
  if (!credits.length) { wrap.innerHTML = '<p class="empty">No authors found. Paste a full <code>git log</code> (with Author: lines) and every contributor is counted here.</p>'; return; }
  const max = credits[0].total;
  wrap.innerHTML = `<table class="credits"><thead><tr><th>Contributor</th><th>Commits</th><th>Co-authored</th><th>Total</th><th aria-hidden="true"></th></tr></thead>
    <tbody>${credits.map(c=>`<tr><td><strong>${esc(c.name)}</strong></td><td class="num">${c.commits}</td><td class="num">${c.coAuthored}</td><td class="num">${c.total}</td>
      <td><div class="credit-bar-wrap"><div class="credit-bar" style="width:${Math.round(c.total/max*100)}%"></div></div></td></tr>`).join('')}</tbody></table>`;
}
function renderNotes(regen=false){
  if (regen || !state.notesTouched) { state.notes = buildNotes(); state.notesTouched = false; }
  if ($('notesMd').value !== state.notes) $('notesMd').value = state.notes;
  $('preview').innerHTML = mdToHtml(state.notes);
}
function checklistItems(sv){
  const breaking = active().some(c=>c.breaking);
  return [
    ['tests','Full test suite passes on the release commit'],
    ['ci','CI is green; no skipped required checks'],
    ['docs','Docs / README updated for user-facing changes'],
    ...(breaking ? [['migration','Migration notes written for every breaking change', true],
                    ['major','Major version communicated to users in advance', true]] : []),
    ['changelog','CHANGELOG entry matches these notes'],
    ['tag','Tag pushed and release draft reviewed by a second pair of eyes'],
    ['rollback','Rollback / yank plan known if the release is bad'],
  ];
}
function renderExport(){
  const sv = semver(); const version = sv.error ? '—' : sv.next;
  const tag = `v${version}`; $('tagName').textContent = tag;
  const draft = { tag_name: tag, target_commitish: 'main',
    name: `${state.project||'Release'} ${tag}`, body: state.notes, draft: true,
    prerelease: /-/.test(version), generate_release_notes: false };
  $('draftJson').textContent = JSON.stringify(draft, null, 2);
  const items = checklistItems(sv);
  $('checklist').innerHTML = items.map(([id,label,warn]) =>
    `<label class="checklist-item${state.checklist[id]?' done':''}">
       <input type="checkbox" data-check="${id}" ${state.checklist[id]?'checked':''}>
       <span>${esc(label)}${warn?' <span class="warn">BREAKING</span>':''}</span></label>`).join('');
}
function renderArchive(){
  $('chartMonths').innerHTML = barChart(releasesPerMonth(state.archive));
  $('chartTypes').innerHTML = barChart(commitsByType(active()));
  const q = ($('archiveSearch').value || '').toLowerCase();
  const list = state.archive.filter(r => !q || JSON.stringify(r).toLowerCase().includes(q));
  $('archiveList').innerHTML = list.length ? list.map(r =>
    `<div class="archive-item"><span class="ver">v${esc(r.version)}</span>
      <span><strong>${esc(r.project||'project')}</strong> <span class="meta">${esc(r.date)} · ${r.commitCount} commits · ${esc(r.bump)} bump</span></span>
      <span class="row" style="margin:0">
        <button class="btn btn-small" type="button" data-load="${esc(r.id)}">Load notes</button>
        <button class="btn btn-small" type="button" data-del="${esc(r.id)}">Remove</button></span></div>`).join('')
    : '<p class="empty">No back issues yet. Archive a release from No. 06 and it is kept here, in your browser only.</p>';
}
function renderAll(regenNotes=false){
  renderSummary(); renderBoard(); renderSemver(); renderCredits();
  renderNotes(regenNotes); renderExport(); renderArchive(); save(state);
}

/* ---------- events ---------- */
function doParse(){
  state.raw = $('raw').value; state.project = $('project').value.trim();
  state.commits = parseCommits(state.raw); state.notesTouched = false;
  $('intakeStatus').textContent = state.commits.length
    ? `${state.commits.length} commits set in type.` : 'Nothing parsed — check the format, or load the sample.';
  renderAll(true);
}
$('parseBtn').addEventListener('click', doParse);
$('sampleBtn').addEventListener('click', () => { $('raw').value = SAMPLE; if(!$('project').value) $('project').value='changelog-forge'; doParse(); });
$('sampleFullBtn').addEventListener('click', () => { $('raw').value = SAMPLE_FULL + '\n\n' + SAMPLE; if(!$('project').value) $('project').value='changelog-forge'; doParse(); });
$('clearBtn').addEventListener('click', () => { $('raw').value=''; state.raw=''; state.commits=[]; state.notesTouched=false; $('intakeStatus').textContent='Sheet cleared.'; renderAll(true); });
$('project').addEventListener('input', e => { state.project = e.target.value.trim(); renderSemver(); renderNotes(); renderExport(); save(state); });
$('raw').addEventListener('input', e => { state.raw = e.target.value; save(state); });

$('boardWrap').addEventListener('input', e => {
  const id = e.target.dataset?.edit; if (!id) return;
  const c = state.commits.find(x=>x.id===id); if (c) { c.subject = e.target.value; state.notesTouched=false; renderSummary(); renderSemver(); renderNotes(); renderExport(); save(state); }
});
$('boardWrap').addEventListener('change', e => {
  const id = e.target.dataset?.move; if (!id) return;
  const c = state.commits.find(x=>x.id===id); if (!c) return;
  c.group = e.target.value; c.breaking = c.group === 'breaking'; state.notesTouched=false; renderAll(true);
});
$('boardWrap').addEventListener('click', e => {
  const id = e.target.dataset?.exclude; if (!id) return;
  const c = state.commits.find(x=>x.id===id); if (!c) return;
  c.excluded = !c.excluded; state.notesTouched=false; renderAll(true);
});

$('currentVersion').addEventListener('input', e => { state.currentVersion = e.target.value.trim(); state.notesTouched=false; renderAll(true); });
$('preOne').addEventListener('change', e => { state.preOne = e.target.checked; state.notesTouched=false; renderAll(true); });
$('choreBump').addEventListener('change', e => { state.choreBump = e.target.value; state.notesTouched=false; renderAll(true); });

$('stampBtn').addEventListener('click', () => {
  renderAll(true);
  const stamp = $('stamp'), sheet = $('releaseSheet'), burst = $('stampBurst');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stamp.classList.remove('pressed'); sheet.classList.remove('struck'); burst.classList.remove('go');
  /* ember burst: 18 sparks thrown from the stamp's point of impact */
  burst.innerHTML = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + Math.random() * 0.5, d = 70 + Math.random() * 110;
    return `<i style="--tx:${Math.cos(a) * d}px;--ty:${Math.sin(a) * d - 26}px"></i>`;
  }).join('');
  void stamp.offsetWidth;
  stamp.classList.add('pressed');
  if (!reduced) setTimeout(() => { sheet.classList.add('struck'); burst.classList.add('go'); }, 250);
  /* let the stamp land before travelling to the notes */
  setTimeout(() => $('notes').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }),
    reduced ? 0 : 1150);
});

$('copyCredits').addEventListener('click', e => {
  const md = creditsMarkdown(extractCredits(state.commits));
  copyText(md || 'No contributors found yet.', e.target);
});
$('template').addEventListener('change', e => { state.template = e.target.value; renderAll(true); });
$('regenBtn').addEventListener('click', () => { renderAll(true); $('notesStatus').textContent='Regenerated from the board.'; });
$('notesMd').addEventListener('input', e => { state.notes = e.target.value; state.notesTouched = true; $('preview').innerHTML = mdToHtml(state.notes); renderExport(); save(state); });
$('copyNotes').addEventListener('click', e => copyText(state.notes, e.target));
$('dlNotes').addEventListener('click', () => {
  const sv = semver(); download(`release-notes-${sv.error?'draft':sv.next}.md`, state.notes, 'text/markdown');
});
$('copyTag').addEventListener('click', e => copyText($('tagName').textContent, e.target));
$('copyDraft').addEventListener('click', e => copyText($('draftJson').textContent, e.target));
$('dlDraft').addEventListener('click', () => download('github-release-draft.json', $('draftJson').textContent, 'application/json'));
$('checklist').addEventListener('change', e => {
  const id = e.target.dataset?.check; if (!id) return;
  state.checklist[id] = e.target.checked; renderExport(); save(state);
});
$('archiveBtn').addEventListener('click', () => {
  const sv = semver();
  if (sv.error || !active().length) { $('exportStatus').textContent = 'Set some commits and a valid version first.'; return; }
  state.archive.unshift({ id: uid(), project: state.project, version: sv.next, from: sv.current,
    bump: sv.bump, date: fmtDate(Date.now()), commitCount: active().length, notes: state.notes });
  saveNow(state); renderArchive();
  $('exportStatus').textContent = `v${sv.next} filed in the archive.`;
  $('archive').scrollIntoView({ behavior:'smooth' });
});
$('archiveSearch').addEventListener('input', renderArchive);
$('archiveList').addEventListener('click', e => {
  const loadId = e.target.dataset?.load, delId = e.target.dataset?.del;
  if (loadId) { const r = state.archive.find(x=>x.id===loadId); if (r) { state.notes = r.notes; state.notesTouched = true; renderNotes(); renderExport(); save(state); $('notes').scrollIntoView({behavior:'smooth'}); } }
  if (delId) { state.archive = state.archive.filter(x=>x.id!==delId); saveNow(state); renderArchive(); }
});
$('exportArchive').addEventListener('click', () =>
  download('changelog-forge-archive.json', JSON.stringify({ app:'changelog-forge', exportedAt:new Date().toISOString(), archive:state.archive }, null, 2), 'application/json'));
$('importArchive').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const rows = Array.isArray(data) ? data : data.archive;
    if (!Array.isArray(rows)) throw new Error('shape');
    const clean = rows.filter(r => r && typeof r.version === 'string')
      .map(r => ({ id: String(r.id||uid()), project:String(r.project||''), version:r.version,
        from:String(r.from||''), bump:String(r.bump||''), date:String(r.date||fmtDate(Date.now())),
        commitCount:+r.commitCount||0, notes:String(r.notes||'') }));
    const ids = new Set(state.archive.map(r=>r.id));
    state.archive = [...clean.filter(r=>!ids.has(r.id)), ...state.archive];
    saveNow(state); renderArchive();
  } catch { alert('That file is not a ChangelogForge archive JSON.'); }
  e.target.value = '';
});

/* share links */
const url = 'https://changelog-forge-scorpion21.vercel.app/';
const text = encodeURIComponent('ChangelogForge — paste commits, get a stamped, versioned release sheet.');
$('shareX').href = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`;
$('shareLi').href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
$('shareWa').href = `https://wa.me/?text=${text}%20${encodeURIComponent(url)}`;
$('copyLink').addEventListener('click', e => copyText(url, e.target));

/* restore */
$('project').value = state.project || ''; $('raw').value = state.raw || '';
$('currentVersion').value = state.currentVersion || '1.4.2';
$('preOne').checked = state.preOne !== false; $('choreBump').value = state.choreBump || 'patch';
$('template').value = state.template || 'keepachangelog';
renderAll(false);
