/**
 * @file Small shared helpers. Everything user-supplied is escaped before it
 * reaches the DOM; mdToHtml escapes first, then applies its inline rules,
 * so raw HTML in notes can never execute.
 */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid = () => Math.random().toString(36).slice(2,9) + Date.now().toString(36).slice(-4);
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export function download(name, text, type='text/plain'){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),800);
}
export async function copyText(text, btn){
  try{ await navigator.clipboard.writeText(text); if(btn){const o=btn.textContent; btn.textContent='Copied ✓'; setTimeout(()=>btn.textContent=o,1600);} return true; }
  catch{ const ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return true; }
}
/* Minimal, XSS-safe markdown -> HTML. Input is escaped first, then a small
   set of inline/block rules run on the escaped text, so raw HTML never passes. */
export function mdToHtml(md){
  const lines = esc(md).split(/\r?\n/); let html='', inList=false, inCode=false;
  const inline = t => t
    .replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" rel="noopener noreferrer" target="_blank">$1</a>');
  for(const raw of lines){
    const line = raw;
    if(line.startsWith('```')){ html += inCode?'</code></pre>':'<pre><code>'; inCode=!inCode; continue; }
    if(inCode){ html += line+'\n'; continue; }
    if(inList && !/^\s*[-*] /.test(line)){ html+='</ul>'; inList=false; }
    let m;
    if(m=line.match(/^(#{1,4}) (.+)/)) html+=`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`;
    else if(/^\s*---+\s*$/.test(line)) html+='<hr>';
    else if(m=line.match(/^\s*[-*] (.+)/)){ if(!inList){html+='<ul>';inList=true;} html+=`<li>${inline(m[1])}</li>`; }
    else if(m=line.match(/^&gt; (.+)/)) html+=`<blockquote>${inline(m[1])}</blockquote>`;
    else if(line.trim()==='') html+='';
    else html+=`<p>${inline(line)}</p>`;
  }
  if(inList) html+='</ul>'; if(inCode) html+='</code></pre>';
  return html;
}
export const fmtDate = d => new Date(d).toISOString().slice(0,10);
