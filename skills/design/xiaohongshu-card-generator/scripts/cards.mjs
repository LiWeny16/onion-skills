import {readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync, renameSync, rmSync, mkdtempSync} from 'node:fs';
import {resolve, dirname, relative, sep, extname, join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {chromium} from 'playwright';

const [src, dest] = process.argv.slice(2);
if(!src || !dest) throw Error('node scripts/cards.mjs master.md new-output-folder');
const file = realpathSync(src), root = dirname(file), out = resolve(dest);
if(existsSync(out)) throw Error('请指定一个新目录，保留原稿和上一版。');
const digest = data => createHash('sha256').update(data).digest('hex');
const original = readFileSync(file,'utf8');
const text = original.split('<!-- /cards -->')[0].trim();
const opt = JSON.parse(text.match(/^<!-- cards (\{.*\}) -->/m)?.[1] ?? '{}');
const pad = i => String(i).padStart(2,'0');
const images = [];
function source(path, alt) {
  if (/^(?:[a-z]:|[\\/])/i.test(path)) throw Error('图片地址必须是相对路径。');
  const local = realpathSync(resolve(root,path));
  const rel = relative(root,local);
  const type = {'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp','.svg':'svg+xml'}[extname(local).toLowerCase()];
  if(!type || rel.startsWith('..'+sep) || resolve(root,rel)!==local || /^[A-Z]:/i.test(rel)) throw Error('截图请使用母稿目录内的 PNG、JPEG、SVG 或 WebP 文件。');
  const bytes=readFileSync(local);
  if(type==='svg+xml' && /<script|<foreignObject|(?:href|src)\s*=|\bon\w+\s*=|@import|url\s*\(/i.test(bytes.toString())) throw Error('请使用无脚本和外部依赖的静态 SVG。');
  images.push({path:rel.split(sep).join('/'),alt,sha256:digest(bytes)});
  return {alt,src:'data:image/'+type+';base64,'+bytes.toString('base64')};
}
const pages=[];
let cur;
for(const raw of text.split(/\r?\n/)) {
  const line=raw.trim();
  if(!line || /^<!-- cards .* -->$/.test(line)) continue;
  const title = line.match(/^(#{1,2}) +(.+)$/);
  if(title) {
    if((title[1]==='#') !== (pages.length===0)) throw Error('首行用一个 # 标题，内页用 ## 标题');
    const pair=title[2].split(' / ');
    cur={topic:pair.length>1?pair.shift():'', title:pair.join(' / '), note:'', intro:[], items:[]};
    pages.push(cur); continue;
  }
  if(!cur) throw Error('缺少 # 封面标题');
  if(line.startsWith('<!--') || line.startsWith('###')) throw Error('请把编辑备注放在 <!-- /cards --> 后面，图卡用两级标题。');
  const photo=line.match(/^!\[([^\]]*)\]\((.+)\)$/);
  if(photo) {
    if(cur.photo) throw Error('每节只放一张截图');
    cur.photo=source(photo[2],photo[1]);
  } else if(line.startsWith('> ')) cur.note+=line.slice(2);
  else if(/^[-*] /.test(line)) {
    const [_,name,info]=line.match(/^[-*] (?:\*\*(.+?)\*\* *)?(.*)$/);
    cur.items.push({name:name||'',info:info.replace(/\s*\[S\]$/,''),skill:info.endsWith('[S]')});
  } else cur.intro.push(line);
}
if(pages.length<2 || pages[0].items.length) throw Error('封面用短引言，清单放在 ## 内页。');
if(pages.slice(1).some(p=>!p.intro.length && !p.photo && !p.items.length && !p.note)) throw Error('内页不能只有标题');
const entries=pages.slice(1).flatMap(p=>p.items);
const total=entries.length, flagged=entries.filter(i=>i.skill).length;
const unit=opt.unit || '项', legend=opt.legend || '标记项';
const brand=opt.brand || 'ONIO', series=opt.series || 'FIELD NOTES';
const stats=[pages.length-1+(opt.sectionUnit || ' 个环节'), flagged?flagged+' 项'+legend:null].filter(Boolean).join('   /   ');
const word=(tag,className,...children)=>h(tag,{className},...children);
const div=(cls,...kids)=>word('div',cls,...kids);
const span=(cls,...kids)=>word('span',cls,...kids);
const mark=()=>h('svg',{viewBox:'0 0 66 64',width:58,height:56,fill:'none',stroke:'currentColor',strokeWidth:4,'aria-hidden':true},
  h('path',{d:'M32 4C31 15 6 20 6 39C6 53 19 60 33 60C47 60 60 53 60 39C60 20 36 15 32 4Z M33 17C31 22 17 30 17 40C17 50 25 59 33 59C41 59 49 50 49 40C49 30 35 22 33 17Z M33 31Q23 45 33 59Q43 45 33 31Z'}));
function chart() {
  const list=pages.slice(1), max=Math.max(1,...list.map(p=>p.items.length));
  return div('chart',...list.map(p=>div('column',span('count',p.items.length),div('meter',
    h('i',{style:{height:(100*p.items.length/max)+'%'}})),span('category',p.topic||p.title))));
}
function figure(photo,caption=true){
  return photo?h('figure',null,h('img',photo),caption?word('figcaption','',photo.alt):null):null;
}
function screen(p,i,platform) {
  const top=word('header','',div('logo',mark(),brand),span('series',series+'   /   '+(opt.issue||'01')),span('page',pad(i+1)+'  /  '+pad(pages.length)));
  const bottom=word('footer','',span('source',i===0?(opt.credit||'资料整理'):(flagged?'S  =  '+legend:series)),span('ai',opt.disclosure||''));
  const headings=div('headings',span('section',pad(i)+'   /   '+(p.topic||series)),word('h2','',p.title),
     ...p.intro.map(t=>word('p','intro',t)));
  const note=p.note?word('aside','',p.note):null;
  const list=div('list',...p.items.map((item,j)=>div('entry',span('index',pad(j+1)),div('description',
     item.name?word('strong','',item.name):null,span('explain',item.info)),item.skill?span('signal','S'):null)));
  const label=div('title',word('h1','',p.topic&&span('subject',p.topic),span('name',p.title)),
    opt.stats!==false && total?div('metric',span('value',total),span('unit',unit)):null);
  const cover=word('main','cover',div('titleblock',label,opt.stats!==false?div('stats',stats):null,...p.intro.map(t=>word('p','hook',t))),
    div('proof',figure(p.photo,false),opt.stats!==false&&total&&pages.length<=11&&pages.slice(1).every(s=>(s.topic||s.title).length<=5)?chart():null,note));
  const content=word('main','stage',div('scene',headings,figure(p.photo)),list,note);
  return h('section',{key:i,id:platform+'-'+pad(i+1),className:['pageboard',platform,i?'inside':'front',p.photo?'photo':'',p.items.length>=7?'dense':'',!p.items.length?'essay':''].join(' ')},
    top,i?content:cover,bottom);
}
const css=readFileSync(new URL('../assets/onio.css',import.meta.url),'utf8');
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Onio · Print proofs</title><style>'+css+'</style><body>'+
  ['xhs','x'].map(k=>pages.map((p,i)=>renderToStaticMarkup(screen(p,i,k))).join('')).join('')+'</body></html>';
mkdirSync(dirname(out),{recursive:true});
const stage=mkdtempSync(join(dirname(out),'.onio-'));
const info={source:relative(root,file),sourceSha256:digest(original),pages:pages.length,entries:total,marked:flagged,disclosure:opt.disclosure||null,images,outputs:[]};
let browser;
try {
  for(const folder of ['xhs','x'])mkdirSync(join(stage,folder));
  writeFileSync(join(stage,'index.html'),html);
  browser=await chromium.launch({headless:true,...(process.env.ONIO_BROWSER?{channel:process.env.ONIO_BROWSER}:{})});
  const page=await browser.newPage({viewport:{width:1700,height:1780},deviceScaleFactor:1,javaScriptEnabled:false});
  await page.route(/^https?:/,route=>route.abort());
  await page.goto(pathToFileURL(join(stage,'index.html')).href);
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
  for (const board of await page.locator('.pageboard').all()) {
    const {id,w,h,bad}=await board.evaluate(el=>{
      const bounds=el.getBoundingClientRect(),bad=[];
      for(const e of el.querySelectorAll('main,div,aside,figure,figcaption,p,h1,h2,span,strong,header,footer')){
        const r=e.getBoundingClientRect();
        if(r.width && (r.left<bounds.left-1||r.right>bounds.right+1||r.bottom>bounds.bottom+1||
            e.clientWidth && (e.scrollWidth>e.clientWidth+2||(e.matches('main,header,footer,.scene,.list,.entry,.proof,.titleblock') && e.scrollHeight>e.clientHeight+5))))
          bad.push(e.className||e.tagName);
      }
      return {id:el.id,w:bounds.width,h:bounds.height,bad};
    });
    const [platform,num]=id.split('-');
    if((platform==='xhs'?w!==1242||h!==1660:w!==1600||h!==900)||bad.length)
      throw Error(id+' 排版超出可用空间，请拆页或缩短内容 '+[...new Set(bad)].join(' / '));
    const name=platform+'/'+num+'.png';
    await board.screenshot({path:join(stage,name),animations:'disabled'});
    info.outputs.push({name,w,h});
  }
  writeFileSync(join(stage,'manifest.json'),JSON.stringify(info,null,2)+'\n');
  await browser.close();browser=null;
  renameSync(stage,out);
  console.log(pages.length+' pages × 2, '+total+' entries, '+flagged+' marked, '+images.length+' visuals');
}finally{
  await browser?.close();
  if(existsSync(stage)&&dirname(stage)===dirname(out))rmSync(stage,{recursive:true,force:true});
}
