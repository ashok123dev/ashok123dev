import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const fontFile = fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2');
const THEMES = {
  light: { card:'#FBF3EC', border:'#EAD3CC', text:'#1E0B0C', sub:'#7A5E5A', sq:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'] },
  dark:  { card:'#140A0B', border:'#2E1A1C', text:'#FBF3EC', sub:'#A98F8B', sq:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'] }
};
const real = fs.existsSync('profile/data/github.json');
function sample() {
  const days = [], start = Date.now() - 364 * 864e5;
  for (let i = 0; i < 365; i++) days.push([new Date(start + i * 864e5).toISOString().slice(0,10), (i*7+i%11)%9 < 4 ? 0 : (i*5)%7]);
  return { commits:120, prs:8, issues:4, stars:3, repos:6, followers:5, languages:{ JavaScript:60, HTML:22, CSS:18 }, total: days.reduce((a,d)=>a+d[1],0), days };
}
const data = real ? JSON.parse(fs.readFileSync('profile/data/github.json')) : sample();

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const txt = (x,y,s,size,fill,extra='') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
// pop: element is visible at rest, hides briefly at loop start, then builds in
const pop = (inner, delay, kind='p') => `<g class="${kind}" style="animation-delay:${delay.toFixed(2)}s">${inner}</g>`;
const sq = (x,y,s,fill) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s/5}" fill="${fill}"/>`;

async function svg(w, h, T, body, usesData=false) {
  if (usesData && !real) body += txt(w-20, h-14, 'Sample data', 14, T.sub, 'text-anchor="end"');
  const chars = [...new Set([...body.replace(/<[^>]*>/g,'').replace(/&\w+;/g,'&<>"')])].join('') || ' ';
  const font = (await subsetFont(fontFile, chars, { targetFormat:'woff2' })).toString('base64');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>
@font-face{font-family:J;src:url(data:font/woff2;base64,${font}) format('woff2')}
text{font-family:J,monospace}
.p,.g,.d{transform-box:fill-box;transform-origin:center;animation:12s ease-out infinite both}
.g{transform-origin:bottom}
.p{animation-name:p}.g{animation-name:g}.d{animation-name:d}
@keyframes p{0%{opacity:0;transform:scale(.2)}6%,92%{opacity:1;transform:scale(1)}97%,100%{opacity:0;transform:scale(.2)}}
@keyframes g{0%{opacity:0;transform:scaleY(0)}8%,92%{opacity:1;transform:scaleY(1)}97%,100%{opacity:0;transform:scaleY(0)}}
@keyframes d{0%{opacity:0;transform:translateY(-40px)}8%,92%{opacity:1;transform:none}97%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>${body}</svg>`;
}

// 5x7 pixel font
const GLYPH = {A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 11110 10001 10001 10001 11110',C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 11110 10000 10000 10000 11111',F:'11111 10000 11110 10000 10000 10000 10000',G:'01111 10000 10000 10111 10001 10001 01110',H:'10001 10001 11111 10001 10001 10001 10001',I:'11111 00100 00100 00100 00100 00100 11111',J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 11100 10010 10001 10001 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 01110 00001 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 11011 10001',X:'10001 01010 00100 00100 00100 01010 10001',Y:'10001 01010 00100 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',' ':'00000 00000 00000 00000 00000 00000 00000'};

async function photo() {
  const f = ['avatar.jpg','avatar.jpeg','avatar.png'].map(n=>'profile/'+n).find(fs.existsSync);
  if (!f) return null;
  return (await sharp(f).rotate().resize(40,40,{fit:'cover',position:'attention'}).flatten({background:'#fff'}).greyscale().raw().toBuffer({resolveWithObject:true}));
}
const pic = await photo();

async function header(T, dark) {
  let b = '';
  for (let y=0;y<40;y++) for (let x=0;x<40;x++) {
    let lvl;
    if (pic) {
      const v = pic.data[(y*40+x)*pic.info.channels] / 255;
      lvl = v > .85 ? 0 : Math.max(1, Math.min(4, Math.round((dark ? v : 1-v)*4)));
    } else lvl = Math.hypot(x-19.5,y-15)<9 || (y>26 && Math.abs(x-19.5)<15) ? 2 : 0;
    b += pop(sq(40+x*8.5, 40+y*8.5, 7.3, T.sq[lvl]), (x+y)*.02);
  }
  const name = [...cfg.name.toUpperCase().slice(0,8)].filter(c=>GLYPH[c]);
  const cols = name.length*6-1, c = Math.min(18, 800/(cols+2));
  for (let y=0;y<9;y++) for (let x=0;x<cols+2;x++) {
    const gx = x-1, gy = y-1, ch = name[Math.floor(gx/6)];
    const on = gx>=0 && gy>=0 && gy<7 && gx%6<5 && ch && GLYPH[ch].split(' ')[gy][gx%6]==='1';
    b += pop(sq(420+x*c, 70+y*c, c-2.5, on ? T.sq[3] : T.sq[(x*7+y*13)%11===0?1:0]), on ? .8+x*.04 : (x*y%9)*.05);
  }
  b += txt(420+c, 310, cfg.role, 24, T.text) + txt(420+c, 345, cfg.location, 20, T.sub);
  return svg(1280,420,T,b);
}

async function about(T) {
  const h = 90+cfg.about.length*52;
  let b = txt(32,46,'$ git log --graph',24,T.sq[3]) + `<g class="g" style="transform-origin:top"><rect x="45" y="80" width="4" height="${(cfg.about.length-1)*52}" fill="${T.sq[2]}"/></g>`;
  cfg.about.forEach(([m,d],i) => {
    const y = 80+i*52, hash = crypto.createHash('sha1').update(m).digest('hex').slice(0,7);
    b += pop(sq(39,y-8,16,T.sq[3]) + txt(76,y+7,hash,19,T.sub) + txt(180,y+7,(i?'':'(HEAD -> main) ')+m,21,T.text) + txt(1248,y+7,d,18,T.sub,'text-anchor="end"'), i*.4);
  });
  return svg(1280,h,T,b);
}

function logo(name, x, y, fill) {
  const map = { 'HTML5':'siHtml5','CSS3':'siCss3','JavaScript':'siJavascript','React':'siReact','Node.js':'siNodedotjs','Express':'siExpress','MongoDB':'siMongodb','Three.js':'siThreedotjs','Git':'siGit','GitHub':'siGithub','Instagram':'siInstagram','TypeScript':'siTypescript','Python':'siPython' };
  const i = icons[map[name]];
  return i ? `<path transform="translate(${x} ${y}) scale(1.8)" d="${i.path}" fill="${fill}"/>`
    : `<path transform="translate(${x} ${y}) scale(1.8)" d="M8 6l-6 6 6 6M16 6l6 6-6 6" fill="none" stroke="${fill}" stroke-width="2.5"/>`;
}
async function stack(T) {
  const rows = Math.ceil(cfg.stack.length/8);
  let b = txt(32,46,'Stack',26,T.text);
  cfg.stack.forEach((s,i) => {
    const x = 32+(i%8)*154, y = 70+Math.floor(i/8)*130;
    b += pop(`<rect x="${x}" y="${y}" width="138" height="114" rx="14" fill="${T.sq[0]}"/>` + logo(s,x+47,y+18,T.sq[3]) + txt(x+69,y+94,s,16,T.text,'text-anchor="middle"'), i*.15);
  });
  return svg(1280, 80+rows*130, T, b);
}

async function stats(T) {
  let b = txt(28,46,'Stats',26,T.text);
  [['commits','Commits'],['prs','PRs'],['issues','Issues'],['stars','Stars'],['repos','Repos']].forEach(([k,l],i) => {
    const v = data[k], n = v ? Math.min(10, 1+Math.round(Math.log10(v)*3)) : 0, x = 48+i*115;
    for (let j=0;j<n;j++) b += pop(`<rect x="${x}" y="${320-j*22}" width="72" height="18" rx="4" fill="${T.sq[3]}"/>`, i*.2+j*.1, 'd');
    b += txt(x+36, 320-n*22+8, v, 22, T.text, 'text-anchor="middle"') + txt(x+36,365,l,16,T.sub,'text-anchor="middle"');
  });
  return svg(630,400,T,b,true);
}

async function languages(T) {
  const all = Object.entries(data.languages).sort((a,b)=>b[1]-a[1]);
  const sum = all.reduce((a,l)=>a+l[1],0);
  let top = all.slice(0,4); if (all.length>4) top.push(['Other', all.slice(4).reduce((a,l)=>a+l[1],0)]);
  // largest remainder, so squares always total 100
  const parts = top.map(([n,v]) => ({ n, f: sum ? v/sum*100 : 0 })).map(p => ({ ...p, c: Math.floor(p.f) }));
  if (sum) [...parts].sort((a,b)=>(b.f%1)-(a.f%1)).slice(0, 100-parts.reduce((a,p)=>a+p.c,0)).forEach(p=>p.c++);
  const shade = [T.sq[3],T.sq[4],T.sq[2],T.sq[1],T.sub];
  let b = txt(28,46,'Languages',26,T.text), k = 0;
  parts.forEach((p,i) => {
    for (let j=0;j<p.c;j++,k++) b += pop(sq(28+(k%10)*30, 72+Math.floor(k/10)*30, 26, shade[i]), k*.025);
    b += sq(360,90+i*44,20,shade[i]) + txt(392,107+i*44,`${p.n} ${p.c}%`,18,T.text);
  });
  return svg(630,400,T,b,true);
}

async function streak(T) {
  const days = data.days;
  let best = {len:0,end:0}, run = 0;
  days.forEach(([,c],i) => { run = c ? run+1 : 0; if (run>best.len) best = {len:run,end:i}; });
  let cur = 0, i = days.length-1;
  if (i>=0 && !days[i][1]) i--; // today may still be empty
  const curEnd = i;
  while (i>=0 && days[i][1]) { cur++; i--; }
  const offset = new Date(days[0][0]).getUTCDay(), max = Math.max(1,...days.map(d=>d[1]));
  let b = txt(32,46,'Streak',26,T.text);
  days.forEach(([,c],n) => {
    const p = n+offset, col = Math.floor(p/7), lvl = c ? Math.max(1, Math.ceil(c/max*4)) : 0;
    const rect = sq(32+col*17, 72+(p%7)*17, 14, T.sq[lvl]);
    const k = n-(best.end-best.len+1);
    b += k>=0 && k<best.len ? pop(sq(32+col*17, 72+(p%7)*17, 14, T.sq[4]), 1.5+k*Math.min(.2,4/best.len)) : rect;
  });
  const range = (end,len) => len ? `${days[end-len+1][0]} to ${days[end][0]}` : '';
  [['Total', data.total, 'last year'], ['Current streak', cur+' days', range(curEnd,cur)], ['Longest streak', best.len+' days', range(best.end,best.len)]]
    .forEach(([l,v,d],j) => { const x = 32+j*410; b += txt(x,232,l,17,T.sub) + txt(x,268,v,30,T.text) + txt(x,294,d,14,T.sub); });
  return svg(1280,320,T,b,true);
}

const heading = async T => svg(1280,80,T, txt(32,50,'Projects',28,T.text));
async function project(T, p) {
  const words = p.description.split(' '), lines = [''];
  for (const w of words) { if ((lines.at(-1)+w).length > 46) lines.push(''); lines[lines.length-1] += w+' '; }
  let b = txt(28,52,p.name,26,T.sq[3]) + lines.slice(0,3).map((l,i)=>txt(28,96+i*28,l.trim(),18,T.text)).join('');
  b += pop(sq(28,190,16,T.sq[3]), .4) + txt(54,204,p.language,16,T.sub) + txt(602,204,p.tags.join(', '),16,T.sub,'text-anchor="end"');
  for (let i=0;i<8;i++) b += pop(sq(440+i*20,34,15,T.sq[(i*3)%5]), i*.1);
  return svg(630,230,T,b);
}
const link = async (T,n) => svg(300,90,T, pop(logo(n,48,23,T.sq[3]),.2) + txt(108,53,n,20,T.text));
async function footer(T) {
  let b = txt(32,52,'$ git push origin main',22,T.text);
  for (let i=0;i<60;i++) b += pop(sq(32+i*20.3,74,16,T.sq[3]), i*.07);
  b += pop(txt(32,126,'Everything up-to-date',20,T.sub), 4.6);
  return svg(1280,150,T,b);
}

fs.rmSync('profile/cards', { recursive:true, force:true });
fs.mkdirSync('profile/cards', { recursive:true });
async function card(name, fn) {
  for (const [mode,T] of Object.entries(THEMES)) fs.writeFileSync(`profile/cards/${name}-${mode}.svg`, await fn(T, mode==='dark'));
}
const img = (n, alt, width, href) => {
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
  return href ? `<a href="${esc(href)}">${p}</a>` : p;
};
const md = [];
for (const [n,fn,alt] of [['header',header,`${cfg.name}, ${cfg.role}`],['about',about,'About: '+cfg.about.map(a=>a[0]).join('; ')],['stack',stack,'Stack: '+cfg.stack.join(', ')]]) {
  await card(n,fn); md.push(img(n,alt,'100%'));
}
await card('stats',stats); await card('languages',languages);
md.push(img('stats',`${data.commits} commits, ${data.repos} repos${real?'':' (sample data)'}`,'49%')+'\n'+img('languages','Languages used'+(real?'':' (sample data)'),'49%'));
await card('streak',streak); md.push(img('streak','Contributions in the last year'+(real?'':' (sample data)'),'100%'));
await card('projects',heading); md.push(img('projects','Projects','100%'));
const ps = [];
for (const [i,p] of cfg.projects.entries()) {
  await card('project'+i, T=>project(T,p));
  ps.push(img('project'+i, `${p.name}: ${p.description}`, '49%', `https://github.com/${cfg.username}/${p.name}`));
}
md.push(ps.join('\n'));
const ls = [];
for (const [n,url] of Object.entries(cfg.links)) if (url) {
  await card('link-'+n.toLowerCase(), T=>link(T,n));
  ls.push(img('link-'+n.toLowerCase(), n, '23%', n==='Email' ? 'mailto:'+url : url));
}
md.push(ls.join('\n'));
await card('footer',footer); md.push(img('footer','git push origin main. Everything up-to-date','100%'));
fs.writeFileSync('README.md', md.map(x=>`<p align="center">\n${x}\n</p>`).join('\n')+'\n');
console.log('Cards and README.md written' + (real?'':' (sample data)') + (pic?'':' (no photo yet)'));
