/*! Firefly Live2D | edit src/loader.js and src/widget.css, then npm run build */
(()=>{var j={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};var Y=([o,c,f])=>{let m=document.createElementNS("http://www.w3.org/2000/svg",o);return Object.keys(c).forEach(h=>{m.setAttribute(h,String(c[h]))}),f?.length&&f.forEach(h=>{let k=Y(h);m.appendChild(k)}),m},G=(o,c={})=>{let m={...j,...c};return Y(["svg",m,o])};var I=[["path",{d:"M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"}],["path",{d:"M8 14v.5"}],["path",{d:"M16 14v.5"}],["path",{d:"M11.25 16.25h1.5L12 17l-.75-.75Z"}]];var W=[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}],["path",{d:"m2 2 20 20"}]];var V=[["path",{d:"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"}]];var z=[["circle",{cx:"6",cy:"15",r:"4"}],["circle",{cx:"18",cy:"15",r:"4"}],["path",{d:"M14 15a2 2 0 0 0-2-2 2 2 0 0 0-2 2"}],["path",{d:"M2.5 13 5 7c.7-1.3 1.4-2 3-2"}],["path",{d:"M21.5 13 19 7c-.7-1.3-1.5-2-3-2"}]];var v=[["circle",{cx:"8",cy:"18",r:"4"}],["path",{d:"M12 18V2l7 4"}]];var R=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}]];var X=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M8 14s1.5 2 4 2 4-2 4-2"}],["line",{x1:"9",x2:"9.01",y1:"9",y2:"9"}],["line",{x1:"15",x2:"15.01",y1:"9",y2:"9"}]];var T=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{d:"M20 2v4"}],["path",{d:"M22 4h-4"}],["circle",{cx:"4",cy:"20",r:"2"}]];var N=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}]];var ee=`:host {
  all: initial;
  position: fixed;
  z-index: 10;
  right: max(14px, env(safe-area-inset-right));
  bottom: max(8px, env(safe-area-inset-bottom));
  color: #effffb;
  font: 14px/1.5 'Microsoft YaHei', 'PingFang SC', sans-serif;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  --mint: #a5ffeb;
  --panel: #092436f5;
  --edge: 1px solid #adf5ee68;
}
:host(.left) { left: max(14px, env(safe-area-inset-left)); right: auto; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
section { display: flex; flex-direction: column; align-items: center; position: relative; pointer-events: none; }
:host(.ready) #stage, :host(.ready) #actions { pointer-events: auto; }
#stage {
  width: min(var(--ff-width), 70vw, 75dvh); aspect-ratio: 4/3; position: relative;
  touch-action: none; cursor: grab;
}
#stage:active { cursor: grabbing; }
iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; pointer-events: none; }
button {
  display: flex; justify-content: center; align-items: center; gap: 3px;
  background: none; color: inherit; border: 0; padding: 0; cursor: pointer;
  font: inherit; touch-action: manipulation; border-radius: 6px; transition: background .15s, color .15s;
}
button:focus-visible, #stage:focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; }
button:hover, button[aria-pressed=true] { background: #396765; color: var(--mint); }
svg { width: 20px; height: 20px; stroke-width: 1.8; }
#restore, #actions {
  background: var(--panel);
  border: var(--edge);
  box-shadow: 0 5px 22px #04111c44;
}
#restore { width: 44px; height: 44px; margin-bottom: 8px; border-radius: 50%; color: var(--mint); }
#restore:hover { background: #205361; color: white; }
#actions {
  width: min(288px, 92vw); display: grid; grid-template-columns: repeat(7, 1fr);
  padding: 4px; gap: 2px; border-radius: 8px;
}
#actions button { height: 36px; color: var(--mint); }
#actions button[aria-pressed=true] { color: white; box-shadow: inset 0 0 0 1px #a5ffeb85; }
#actions #ignite, #actions #song { color: #ffda9a; }
#actions #hide { color: #e3f2ff; }
#bubble {
  position: absolute; bottom: 96%; right: 8%; width: max-content; max-width: min(250px, 90vw);
  color: #123d47; background: #f0fffc; padding: 10px 15px;
  box-shadow: 0 4px 20px #051c3840; border-radius: 16px 16px 16px 3px;
  text-wrap: pretty; pointer-events: none;
}
#bubble.below { top: 100%; bottom: auto; }
:host(:not(.ready)) #actions { visibility: hidden; }
@media (hover: hover) and (pointer: fine) {
  section:not(:hover):not(:has(:focus-visible)) #actions { visibility: hidden; }
}
@media (pointer: coarse) {
  #actions { width: min(330px, 92vw); }
  #actions button { height: 44px; }
}
@media (max-width: 640px) {
  #stage { width: min(var(--ff-width), 210px, 68vw, 65dvh); }
}
`;var oe=document.currentScript,q=new URL(".",oe.src),ae=oe.dataset,re=[["archive_firefly_1","\u55E8\uFF0C\u53C8\u89C1\u9762\u5566\u2026\u6211\u7684\u610F\u601D\uFF0C\u5F88\u9AD8\u5174\u89C1\u5230\u4F60\u3002\u548C\u5F80\u5E38\u4E00\u6837\uFF0C\u53EB\u6211\u300C\u6D41\u8424\u300D\u5427\u3002"],["chapter3_2_firefly_135","\u6211\u6700\u559C\u6B22\u8FD9\u5BB6\u5E97\u7684\u6A61\u6728\u86CB\u7CD5\u5377\uFF0C\u6BCF\u5929\u90FD\u8981\u5403\u4E00\u4E2A\u3002"],["chapter3_17_firefly_103","\u8FD9\u53EF\u771F\u662F\u2026\u4EE4\u4EBA\u610F\u5916\u3002"],["chapter3_3_firefly_177","\u8FD9\u91CC\u662F\u6E38\u5BA2\u4E0D\u4F1A\u8E0F\u8DB3\u7684\u62D3\u8352\u5730\uFF0C\u6240\u4EE5\u4E0D\u50CF\u5E02\u4E2D\u5FC3\u90A3\u6837\u70ED\u95F9\u2026\u4F46\u6211\u5F88\u559C\u6B22\u8FD9\u79CD\u50FB\u9759\u7684\u6C14\u6C1B\u3002"],["chapter3_17_firefly_146","\u2026\u8C22\u8C22\u4F60\u3002"],["chapter3_20_firefly_106","\u5927\u5BB6\u597D\uFF0C\u6211\u662F\u6D41\u8424\uFF0C\u55EF\u2026\u4E5F\u662F\u4E00\u4E2A\u559C\u6B22\u5230\u5904\u5192\u9669\u7684\u666E\u901A\u5973\u5B69\u3002"]];function te(){if(window.FireflyLive2D)return;let o=document.createElement("div");o.id="firefly-live2d";let c=o.attachShadow({mode:"open"}),f=e=>c.querySelector(e);c.innerHTML=`<style>${ee}</style>
    <button id="restore" hidden></button>
    <section aria-label="\u6D41\u8424\u770B\u677F\u5A18" hidden>
      <div id="stage" tabindex="0" role="button" aria-label="\u548C\u6D41\u8424\u8BF4\u8BDD"></div>
      <div id="bubble" role="status" hidden></div>
      <div id="actions" role="group" aria-label="\u4E0E\u6D41\u8424\u4E92\u52A8"></div>
    </section>`;let m=new AbortController,h=(e,a,r)=>e.addEventListener(a,r,{signal:m.signal}),k=new Audio,P=f("section"),x=f("#stage"),p=f("#bubble"),fe=f("#actions"),K=`firefly-widget:${q.pathname}:`;function Z(e){try{return localStorage.getItem(K+e)}catch{return null}}function U(e,a){try{localStorage.setItem(K+e,a)}catch{}}let b=Z("muted")==="true",l,u,M,d,H,i=0,C=0,_=0,g=!1,S=!1,w=null;try{let e=JSON.parse(Z("position"));Number.isFinite(e?.x)&&Number.isFinite(e?.y)&&(w=e)}catch{}let le=matchMedia("(max-width: 640px)"),se=Math.max(160,Math.min(Number(ae.width)||288,640));o.style.setProperty("--ff-width",`${se}px`),ae.side==="left"&&o.classList.add("left"),document.body.append(o);function y(e,a,r,t){e.replaceChildren(G(a)),e.title=r,e.setAttribute("aria-label",r),e.onclick=t}function J(){if(p.hidden)return;let e=P.getBoundingClientRect();p.classList.toggle("below",e.top<p.offsetHeight+8&&innerHeight-e.bottom>=p.offsetHeight),p.style.translate="";let a=p.getBoundingClientRect(),r=Math.max(8-a.left,Math.min(0,document.documentElement.clientWidth-a.right-8));p.style.translate=`${r}px ${Math.max(0,8-a.top)}px`}function B(e,a){if(P.hidden)return;let r=P.getBoundingClientRect(),t=Math.max(0,document.documentElement.clientWidth-r.width),s=Math.max(0,innerHeight-r.height),L=xe=>Math.max(0,Math.min(1,xe));e!==void 0&&(w={x:L(e/(t||1)),y:L(a/(s||1))}),o.style.inset=w?`${L(w.y)*s}px auto auto ${L(w.x)*t}px`:"",J()}function F(e,a=4200){clearTimeout(H),p.textContent=e,p.hidden=!e,J(),a&&(H=setTimeout(()=>{p.hidden=!0},a))}function D(){f("#ears").setAttribute("aria-pressed",g),f("#glasses").setAttribute("aria-pressed",S),y(f("#song"),i===1?N:v,i===1?"\u505C\u6B62":"\u5531\u6B4C",()=>n("song"))}function ue(e){b=!!e,k.muted=b,u?.mute(b),U("muted",b),D()}function Q(){k.pause(),i&&(i=0,u?.motion(0))}function n(e){if(!u)return!1;let a=i;switch(Q(),F(""),e){case"talk":{let[r,t]=re[_++%re.length];F(t,Math.max(3500,t.length*230)),b||(k.src=new URL(`voices/${r}.flac`,q),k.play().catch(s=>{s.name!=="AbortError"&&console.warn(s)}));break}case"face":C=C<4?10:C-1;break;case"ears":g=!g;break;case"glasses":S=!S;break;case"reset":C=_=0,g=S=!1,w=null,U("position","null"),B();break;case"song":case"ignite":{if(e==="song"&&a===1)break;C=0;let r=i=e==="song"?1:2;F(r===1?"\u266B \u4F7F\u4E00\u9897\u5FC3\u514D\u4E8E\u54C0\u4F24":"\u6211\u5C06\uFF0C\u70B9\u71C3\u661F\u6D77\uFF01",2600),u.motion(r,()=>{i===r&&(i=0,D())}),u.mute(b);break}default:return!1}return u.express(C,g,S),D(),!0}function O(e,a){return new Promise((r,t)=>{let s=e.createElement("script");s.src=new URL(a,q),s.onload=r,s.onerror=()=>t(new Error(`Failed to load ${s.src}`)),e.head.append(s)})}async function de(e){let a=e.contentDocument,r=a.createElement("base");r.href=q.href,a.head.append(r),a.body.style.cssText="margin:0;overflow:hidden;background:transparent";let t=a.createElement("canvas");t.style.cssText="display:block;width:100vw;height:100vh",a.body.append(t);try{if(await Promise.all([O(a,"vendor/live2dcubismcore.min.js"),O(a,"model.js")]),e!==l||(await O(a,"vendor/viewer.js"),e!==l))return!1;let s=await e.contentWindow.startViewer(t);return e!==l?!1:(u=s,u.express(C,g,S),t.addEventListener("webglcontextlost",()=>{e===l&&$()}),o.classList.add("ready"),le.matches||F("\u55E8\uFF0C\u53C8\u89C1\u9762\u5566\uFF01",3500),!0)}catch(s){return e===l&&(console.error("[Firefly]",s),$()),!1}}function E(){return l||!o.isConnected||(f("#restore").hidden=!0,P.hidden=!1,B(),l=document.createElement("iframe"),l.title="\u6D41\u8424 Live2D",l.tabIndex=-1,l.setAttribute("aria-hidden","true"),x.append(l),M=de(l)),M}function A(){l&&U("position",JSON.stringify(w)),l=null,M=null,d=null,Q(),u?.dispose(),u=null,x.replaceChildren(),o.classList.remove("ready"),o.style.inset="",P.hidden=!0,f("#restore").hidden=!1,clearTimeout(H),p.hidden=!0,D(),y(f("#restore"),T,"\u5524\u56DE\u6D41\u8424",()=>E())}function $(){A(),y(f("#restore"),R,"\u6D41\u8424\u52A0\u8F7D\u5931\u8D25\uFF0C\u70B9\u51FB\u91CD\u8BD5",()=>E())}function pe(){A(),m.abort(),o.remove(),window.FireflyLive2D===me&&delete window.FireflyLive2D}for(let[e,a,r]of[["face",X,"\u6362\u8868\u60C5"],["glasses",z,"\u58A8\u955C"],["ears",I,"\u732B\u8033"],["ignite",V,"\u70B9\u71C3\u5FC3\u6D77"],["song",v,"\u5531\u6B4C"],["reset",R,"\u590D\u539F"],["hide",W,"\u9690\u85CF"]]){let t=document.createElement("button");t.id=e,fe.append(t),y(t,a,r,()=>e==="hide"?A():n(e))}h(window,"resize",()=>B()),h(document,"pointermove",e=>{if(!u||!e.isPrimary)return;let a=x.getBoundingClientRect();if(u.look(e.clientX-a.left,e.clientY-a.top),!d)return;let r=e.clientX-d.x,t=e.clientY-d.y;!d.moved&&Math.hypot(r,t)<6||(d.moved=!0,B(d.left+r,d.top+t))}),x.onpointerdown=e=>{if(!u||!e.isPrimary||e.button!==0)return;x.setPointerCapture(e.pointerId);let{left:a,top:r}=P.getBoundingClientRect();d={x:e.clientX,y:e.clientY,left:a,top:r}},x.onlostpointercapture=()=>{d=null},x.onpointerup=e=>{!d||d.moved||!e.isPrimary||n("talk")},x.onkeydown=e=>{(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),n("talk"))};let me=window.FireflyLive2D={show:E,hide:A,destroy:pe,play:n,setMuted:ue,get ready(){return M||Promise.resolve(!1)},get visible(){return!!l},toggleCatEars:()=>n("ears"),toggleSunglasses:()=>n("glasses"),getAccessories:()=>({catEars:g,sunglasses:S}),randomAction:()=>n(["talk","face","ears","glasses","ignite"][Math.floor(Math.random()*5)])};A()}document.body?te():document.addEventListener("DOMContentLoaded",te,{once:!0});})();
/*! Bundled license information:

lucide/dist/esm/defaultAttributes.js:
lucide/dist/esm/createElement.js:
lucide/dist/esm/icons/cat.js:
lucide/dist/esm/icons/eye-off.js:
lucide/dist/esm/icons/flame.js:
lucide/dist/esm/icons/glasses.js:
lucide/dist/esm/icons/music-2.js:
lucide/dist/esm/icons/rotate-ccw.js:
lucide/dist/esm/icons/smile.js:
lucide/dist/esm/icons/sparkles.js:
lucide/dist/esm/icons/square.js:
lucide/dist/esm/lucide.js:
  (**
   * @license lucide v0.577.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
