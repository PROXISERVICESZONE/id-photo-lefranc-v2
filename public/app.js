const $=id=>document.getElementById(id), video=document.querySelector('video'), c=$('photo'), sheet=$('sheet');
const px=mm=>Math.round(mm/25.4*300), start=()=>({x:0,y:0,z:1,r:0});
let cut=null, engine, img, stream, facing='user', s=start(), past=[], future=[];
const say=t=>$('msg').textContent=t;
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;$('camBox').hidden=true}
async function camera(){
  stop();say('');
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1920},height:{ideal:1440}}});
    video.srcObject=stream;$('camBox').hidden=false}
  catch(e){say('Caméra indisponible. Autorisez-la (site en HTTPS) ou importez une photo.')}
}
function load(src){const i=new Image();i.onload=()=>{img=i;cut=null;$('bg').value='';for(const i of ['lb','lc','lt'])$(i).value=0;s=start();past=[];future=[];$('resume').hidden=false;say('');go(2);draw()};
  i.onerror=()=>say('Image illisible. Choisissez un fichier JPEG ou PNG.');i.src=src}
function draw(){
  if(!img)return;
  const w=+$('pw').value,h=+$('ph').value;c.width=w;c.height=h;
  const g=c.getContext('2d');const color=$('bg').value==='perso'?$('col').value:$('bg').value;
  const src=color&&cut?cut:img;
  g.fillStyle=color&&cut?color:'#fff';g.fillRect(0,0,w,h);
  const k=Math.max(w/src.width,h/src.height)*s.z;
  g.translate(w/2+s.x,h/2+s.y);g.rotate(s.r*Math.PI/180);g.drawImage(src,-src.width*k/2,-src.height*k/2,src.width*k,src.height*k);
  $('z').value=s.z;$('r').value=s.r;$('deg').textContent=s.r+'°';
  light(g,w,h);
  layout();
}
function layout(){
  const n=+$('n').value,w=c.width,h=c.height,gap=20;
  sheet.hidden=n===1;$('dl').disabled=false;say('');if(n===1)return;
  for(const [W,H] of [[1181,1772],[1772,1181]]){
    const cols=Math.min(n,Math.floor((W-gap)/(w+gap))),rows=Math.ceil(n/cols);
    if(!cols||rows*(h+gap)+gap>H)continue;
    sheet.width=W;sheet.height=H;const g=sheet.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    const ox=(W-cols*w-(cols-1)*gap)/2,oy=(H-rows*h-(rows-1)*gap)/2;
    for(let i=0;i<n;i++){const x=Math.round(ox+(i%cols)*(w+gap)),y=Math.round(oy+Math.floor(i/cols)*(h+gap));
      g.drawImage(c,x,y);g.strokeStyle='#999';g.strokeRect(x-.5,y-.5,w+1,h+1)}
    return;
  }
  sheet.hidden=true;$('dl').disabled=true;say('Ce nombre de photos ne tient pas sur 10 × 15 cm pour ce format.');
}
const save=()=>{past.push({...s});future=[]};
const change=o=>{save();Object.assign(s,o);draw()};
const turn=d=>change({r:((s.r+d+540)%360)-180});
$('open').onclick=camera;$('close').onclick=stop;
$('flip').onclick=()=>{facing=facing==='user'?'environment':'user';camera()};
$('shot').onclick=()=>{if(!video.videoWidth)return;const t=document.createElement('canvas');t.width=video.videoWidth;t.height=video.videoHeight;
  t.getContext('2d').drawImage(video,0,0);load(t.toDataURL('image/jpeg',.95));stop()};
$('file').onchange=$('snap').onchange=e=>{const f=e.target.files[0];if(f)load(URL.createObjectURL(f));e.target.value=''};
for(const id of ['z','r']){$(id).onpointerdown=$(id).onkeydown=save;$(id).oninput=e=>{s[id]=+e.target.value;draw()}}
$('left').onclick=()=>turn(-90);$('right').onclick=()=>turn(90);
$('reset').onclick=()=>change(start());
$('undo').onclick=()=>{if(past.length){future.push({...s});s=past.pop();draw()}};
$('redo').onclick=()=>{if(future.length){past.push({...s});s=future.pop();draw()}};
$('n').onchange=draw;
function resize(w,h){const k=w/c.width;s.x*=k;s.y*=k;$('pw').value=w;$('ph').value=h;draw()}
$('fmt').onchange=()=>{if($('fmt').value!=='perso')resize(...$('fmt').value.split('x').map(px))};
$('pw').onchange=$('ph').onchange=()=>{
  const ok=v=>Math.min(4000,Math.max(50,Math.round(+v)||50));
  $('fmt').value='perso';$('n').value='1';resize(ok($('pw').value),ok($('ph').value))};
let last;
c.onpointerdown=e=>{save();last=e;c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(!last)return;const k=c.width/c.clientWidth;s.x+=(e.clientX-last.clientX)*k;s.y+=(e.clientY-last.clientY)*k;last=e;draw()};
c.onpointerup=c.onpointercancel=()=>last=null;
const jpeg=(cv,q)=>new Promise(ok=>cv.toBlob(ok,'image/jpeg',q));
$('dl').onclick=async()=>{
  const out=+$('n').value===1?c:sheet, max=+$('ko').value*1000; // 1 Ko = 1000 octets (prudent)
  let q=.95, b=await jpeg(out,q);
  while(max>0&&b.size>max&&q>.15){q-=.05;b=await jpeg(out,q)}
  if(max>0&&b.size>max){say('Impossible d’atteindre ce poids : minimum obtenu '+Math.ceil(b.size/1000)+' Ko. Augmentez la limite ou réduisez les pixels.');return}
  const d=new Uint8Array(await b.arrayBuffer());
  if(d[3]===0xE0){d[13]=1;d[14]=d[16]=1;d[15]=d[17]=44} // JFIF : 300 DPI
  if(window.pay)return pay(new Blob([d],{type:'image/jpeg'}));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([d],{type:'image/jpeg'}));a.download='id-photo-lefranc.jpg';a.click();
  say('Fichier : '+Math.ceil(d.length/1000)+' Ko, '+out.width+' × '+out.height+' pixels.');
};

// Détourage dans le navigateur (MODNet, Apache-2.0). Seule la transparence change : les couleurs du sujet restent celles d'origine.
async function loadEngine(){
  const t=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5');
  const model=await t.AutoModel.from_pretrained('Xenova/modnet',{dtype:'fp32'});
  const processor=await t.AutoProcessor.from_pretrained('Xenova/modnet');
  return {t,model,processor};
}
async function cutout(){
  const source=img,k=Math.min(1,2000/Math.max(source.width,source.height));
  const cv=document.createElement('canvas');cv.width=Math.round(source.width*k);cv.height=Math.round(source.height*k);
  const g=cv.getContext('2d');g.drawImage(source,0,0,cv.width,cv.height);
  engine??=loadEngine().catch(e=>{engine=null;throw e});
  const {t,model,processor}=await engine;
  const {pixel_values}=await processor(t.RawImage.fromCanvas(cv));
  const {output}=await model({input:pixel_values});
  const mask=await t.RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(cv.width,cv.height);
  const d=g.getImageData(0,0,cv.width,cv.height);
  for(let i=0;i<mask.data.length;i++)d.data[i*4+3]=mask.data[i];
  g.putImageData(d,0,0);
  if(source===img)cut=cv;
}
async function background(){
  $('colBox').hidden=$('bg').value!=='perso';
  if(!$('bg').value||cut){draw();return}
  $('bg').disabled=$('dl').disabled=true;say('Détourage en cours. La première fois, le modèle IA se télécharge.');
  try{await cutout();draw();say('Vérifiez les cheveux, les oreilles et les épaules avant de télécharger.')}
  catch(e){console.error(e);$('bg').value='';draw();say('Le fond n’a pas pu être traité. Détail : '+(e?.message||e))}
  $('bg').disabled=$('doc').value==='us';$('dl').disabled=false;
}
$('bg').onchange=background;$('col').oninput=draw;
const rules={
  '':{text:'Vérifiez les règles exactes auprès de l’administration concernée.'},
  fr:{fmt:'35x45',ok:['','#d9d9d9','#cfe4f7'],text:'Fond uni clair (gris ou bleu clair), blanc interdit. Tête de 32 à 36 mm. Certaines démarches peuvent exiger un photographe ou une cabine agréés.'},
  us:{fmt:'51x51',ok:[''],text:'Retouche et changement de fond par IA refusés. Photographiez-vous devant un vrai mur blanc. Tête de 25 à 35 mm.'}
};
$('doc').onchange=()=>{
  const r=rules[$('doc').value];$('rule').textContent=r.text;
  for(const o of $('bg').options)o.disabled=!!r.ok&&!r.ok.includes(o.value);
  if(r.ok&&!r.ok.includes($('bg').value))$('bg').value='';
  $('bg').disabled=$('doc').value==='us';$('colBox').hidden=$('bg').value!=='perso';
  if(r.fmt){$('fmt').value=r.fmt;resize(...r.fmt.split('x').map(px))}else draw();
};
$('rule').textContent=rules[''].text;

// Navigation en 3 pages : 1 accueil, 2 cadrage, 3 fond et téléchargement
function go(n){
  stop();say('');
  $('s1').hidden=n!==1;$('ed').hidden=n===1;$('s2').hidden=n!==2;$('s3').hidden=n!==3;
  if(n>1)$('slot'+n).append($('frame'));
  scrollTo(0,0);
}
$('home').onclick=()=>go(1);$('next').onclick=()=>go(3);$('back').onclick=$('resume').onclick=()=>go(2);
$('tips').onclick=()=>$('dlg').showModal();
// Lumière : corrige seulement les tons, sans changer les formes. Désactivée pour les États-Unis (retouche refusée).
function light(g,w,h){
  const off=$('doc').value==='us';for(const e of document.querySelectorAll('.lum'))e.disabled=off;
  const b=+$('lb').value,c2=1+$('lc').value/100,t=$('lt').value/2;
  if(off||(!b&&c2===1&&!t))return;
  const im=g.getImageData(0,0,w,h),p=im.data;
  for(let i=0;i<p.length;i+=4)for(let k=0;k<3;k++)p[i+k]=(p[i+k]-128)*c2+128+b+(k===0?t:k===2?-t:0);
  g.putImageData(im,0,0);
}
for(const e of document.querySelectorAll('.lum'))e.oninput=draw;
$('lreset').onclick=()=>{for(const e of document.querySelectorAll('.lum'))e.value=0;draw()};
