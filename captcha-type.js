// A one-colour CAPTCHA renderer. Each stamp has its own stable seed so
// the live clock can advance without moving the other characters.
const captchaType = (() => {
  "use strict";
  const presets = ["Clock", "Wave", "Tangle", "Jumble", "Slice", "Mesh", "Grain", "Echo", "Block"];
  const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter(undefined, {granularity:"grapheme"});
  const characters = text => segmenter ? Array.from(segmenter.segment(text), x => x.segment) : [...text];
  function dice(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const family = ' "Helvetica Neue", Arial, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const mono = ' "Courier New", "Apple SD Gothic Neo", "Malgun Gothic", monospace';
  const weights = ["700", "500", "italic bold", "900"];
  function stamp(text, kind, seed, sample, clock) {
    const rand = dice(seed);
    const chars = characters(text);
    const h = sample ? 112 : 340;
    const em = sample ? 58 : Math.min(151, 3380 / Math.max(1,chars.length));
    const ink = document.createElement("canvas");
    const pen = ink.getContext("2d", {willReadFrequently:true});
    const letters = chars.map(ch => {
      const weight = kind === "Clock" || kind === "Jumble" ? weights[Math.floor(rand()*4)] :
        kind === "Wave" ? "italic 900" : kind === "Echo" ? "800" : "900";
      const font = weight + " 100px" + (kind==="Block" || kind==="Slice" ? mono : family);
      pen.font=font;
      const m = pen.measureText(ch);
      const step = /\s/.test(ch) ? .57 : clock ? (/[-:]/.test(ch) ? .46 : 1)
        : Math.min(1.32, Math.max(.31,m.width/79) + (kind === "Jumble" ? .035 : .14));
      return {font,ch,m,advance:em*step};
    });
    const length = letters.reduce((sum,g)=>sum+g.advance,0);
    const w = sample ? 338 : Math.min(4096,Math.ceil(length+1.6*em));
    const scale = Math.min(1,(w-(sample ? 24 : 1.35*em))/Math.max(length,1));
    ink.width=w;
    ink.height=h;
    pen.fillStyle=pen.strokeStyle="#ff0000";
    pen.lineJoin="round";
    let x=(w-length*scale)/2;
    for (const {ch,m,font,advance} of letters) {
      const cx=x+advance*scale/2;
      x+=advance*scale;
      if (!ch.trim()) continue;
      const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent || 74;
      const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight || m.width || 54;
      const size=/[.,!:'";|_–—\-]/.test(ch) ? 76 : Math.max(47,height);
      const mix=kind==="Jumble", wave=kind==="Wave", block=kind==="Block";
      const rise=(rand()-.5)*em*(mix ? .54 : wave ? .08 : .19);
      const sy=(mix ? .72+rand()*.45 : .91+rand()*.12)*em/size;
      const sx=Math.min(sy,advance*(mix?1.12:.90)/width)*scale;
      const ox=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
      const oy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      pen.save();
      pen.font=font;
      pen.translate(cx,h/2+rise);
      pen.rotate((rand()-.5)*(mix ? 1.02 : block ? .12 : wave ? .17 : .46));
      pen.transform(sx,0,(rand()-.5)*(mix ? .64 : .32)*sy,sy,0,0);
      const outline=rand();
      if (kind==="Echo" || (kind==="Clock" && outline<.28) || (mix && outline<.42)) {
        pen.lineWidth=kind==="Echo" ? 3.5 : 4.5;
        pen.strokeText(ch,ox,oy);
        if (kind==="Echo") {
          pen.lineWidth=2;
          pen.strokeText(ch,ox-9,oy+6);
          pen.strokeText(ch,ox+9,oy-6);
        }
      } else {
        if (["Grain","Jumble","Slice","Block"].includes(kind)) {
          pen.lineWidth=3;
          pen.strokeText(ch,ox,oy);
        }
        pen.fillText(ch,ox,oy);
      }
      pen.restore();
    }

    // Interference is drawn into the same ink layer as the letters.
    pen.lineCap="round";
    const across=kind==="Tangle";
    const count=across ? 6 : Math.max(1,Math.round(chars.length*.47));
    for(let i=0;i<count;i++) {
      const span=across ? w-em*.66 : Math.min(w-em,em*(1.6+rand()*2.7));
      const left=across ? em*.33 : em*.5+rand()*(w-em-span);
      const y=h/2+em*(rand()-.5)*(across ? 1.02 : .65);
      pen.beginPath();
      pen.moveTo(left,y);
      if(across) {
        const phase=rand()*6.28, period=rand()*3+1.35;
        for(let j=0;j<=span;j+=2) {
          pen.lineTo(left+j,y+Math.sin(phase+j*period/em)*em*.29);
        }
      } else {
        pen.bezierCurveTo(left+span*.28,y+.57*em,left+span*.49,y-.53*em,left+span,y+em*(rand()-.5)*.3);
      }
      pen.lineWidth=em*(.016+rand()*.03);
      pen.stroke();
    }
    if (kind==="Mesh") {
      pen.lineWidth=em*.015;
      pen.beginPath();
      const pitch=em*.22;
      for(let i=em*.29;i<w-em*.26;i+=pitch) {
        pen.moveTo(i,h*.19); pen.lineTo(i,h*.81);
      }
      for(let j=h*.19;j<h*.82;j+=pitch){
        pen.moveTo(em*.29,j); pen.lineTo(w-em*.29,j);
      }
      pen.stroke();
    }
    for(let i=0;i<w*(kind==="Grain"?h/57:.29);i++){
      const side=Math.max(1,rand()*em*(kind==="Grain" ? .055 : .043));
      const x=em*.32+rand()*(w-em*.64), y=h*.17+rand()*h*.66;
      if(rand()>.44) pen.clearRect(x,y,side,side);
      else pen.fillRect(x,y,side*1.45,side);
    }

    const original=new Uint32Array(pen.getImageData(0,0,w,h).data.buffer);
    const dest=pen.createImageData(w,h);
    const out=new Uint32Array(dest.data.buffer);
    const phase=rand()*6.28, twist=rand()*6.28;
    const block=kind==="Block"?Math.max(3,Math.round(em/14)):1;
    const shifts = new Int16Array(w);
    for (let x=0;x<w;x++) {
      const z=Math.floor(x/block)*block/em;
      const a=kind==="Wave" ? .27 : kind==="Slice" ? .055 : .14;
      shifts[x]=Math.round(em*(a*Math.sin(z*2.27+phase)+.038*Math.sin(z*5.8+twist)));
    }
    let offset=0;
    for (let y=0,k=0;y<h;y++) {
      const z=Math.floor(y/block)*block/em;
      if (kind==="Slice" && y%Math.max(2,Math.round(em*.095))===0) offset=em*(rand()-.5)*.38;
      const a=kind==="Mesh" ? .175 : kind==="Wave" ? .18 : .095;
      const dx=Math.round(offset+em*(a*Math.sin(z*4.3+twist)+.026*Math.sin(z*10+phase)));
      for(let x=0;x<w;x++,k++){
        const u=Math.floor(x/block)*block+dx, v=Math.floor(y/block)*block+shifts[x];
        if(u>=0 && u<w && v>=0 && v<h) out[k]=original[v*w+u];
      }
    }
    pen.putImageData(dest,0,0);
    return ink;
  }

  function print(canvas,text,index,seed,{sample=false, clock=false, narrow=false}={}) {
    const chars=characters(text);
    let lines=[text];
    if(clock && narrow) lines=text.split(" ");
    else if(chars.length>26) {
      const mid=Math.ceil(chars.length/2);
      const space=chars.findIndex((ch,i)=>i>=mid-4 && i<=mid+4 && ch===" ");
      const at=space>0 ? space : mid;
      lines=[chars.slice(0,at).join(""),chars.slice(at).join("").trimStart()];
    }
    const stamps=lines.map((line,i)=>stamp(line,presets[index],seed+i*107,sample,clock));
    canvas.width=Math.max(...stamps.map(layer=>layer.width));
    canvas.height=stamps.length*stamps[0].height;
    const ctx=canvas.getContext("2d");
    stamps.forEach((layer,i)=>ctx.drawImage(layer,Math.floor((canvas.width-layer.width)/2),i*layer.height));
    canvas.setAttribute("aria-label",clock ? "Seoul time "+text : text);
  }
  return {presets,print};
})();
