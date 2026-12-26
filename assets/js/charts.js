import { esc } from './utils.js';
/* Hand-drawn inline SVG bar charts — ink on paper, no chart library. */
/** Hand-drawn inline SVG bar chart.
 *  @param {{label:string,value:number,red?:boolean}[]} data
 *  @param {{w?:number,h?:number,unit?:string}} [opts] @returns {string} SVG markup */
export function barChart(data, {w=520,h=190,unit=''}={}){
  if(!data.length) return '<p class="muted">Nothing to chart yet. Archive a release first.</p>';
  const max=Math.max(...data.map(d=>d.value),1), padL=34, padB=34, padT=18;
  const bw=(w-padL-12)/data.length;
  let bars='', labels='';
  data.forEach((d,i)=>{
    const bh=(h-padB-padT)*(d.value/max), x=padL+i*bw+4, y=h-padB-bh;
    bars+=`<rect x="${x}" y="${y}" width="${Math.max(bw-8,4)}" height="${bh}" class="bar${d.red?' bar-red':''}"><title>${esc(d.label)}: ${d.value}${unit}</title></rect>
      <text x="${x+(bw-8)/2}" y="${y-5}" text-anchor="middle" class="chart-val">${d.value}</text>`;
    labels+=`<text x="${x+(bw-8)/2}" y="${h-padB+16}" text-anchor="middle" class="chart-lab">${esc(d.label)}</text>`;
  });
  const grid=[0,.5,1].map(f=>{const y=h-padB-(h-padB-padT)*f;return `<line x1="${padL}" x2="${w-8}" y1="${y}" y2="${y}" class="grid"/><text x="${padL-6}" y="${y+4}" text-anchor="end" class="chart-lab">${Math.round(max*f)}</text>`;}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart: ${esc(data.map(d=>d.label+' '+d.value).join(', '))}" class="chart">${grid}${bars}${labels}<line x1="${padL}" x2="${w-8}" y1="${h-padB}" y2="${h-padB}" class="axis"/></svg>`;
}
export function releasesPerMonth(archive){
  const m=new Map();
  archive.forEach(r=>{ const k=String(r.date||'').slice(0,7); if(k) m.set(k,(m.get(k)||0)+1); });
  return [...m.entries()].sort().slice(-8).map(([label,value])=>({label:label.slice(2),value}));
}
export function commitsByType(commits){
  const order=[['feat','feat'],['fix','fix'],['perf','perf'],['docs','docs'],['chore','chore'],['','plain']];
  const counts={}; commits.forEach(c=>{const k=c.breaking?'breaking':(c.type||''); counts[k]=(counts[k]||0)+1;});
  const out=[]; if(counts.breaking) out.push({label:'breaking',value:counts.breaking,red:true});
  order.forEach(([k,label])=>{ if(counts[k]) out.push({label,value:counts[k]}); });
  Object.keys(counts).forEach(k=>{ if(k&&k!=='breaking'&&!order.some(o=>o[0]===k)) out.push({label:k,value:counts[k]}); });
  return out;
}
