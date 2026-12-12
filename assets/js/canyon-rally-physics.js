/* Pure road-coordinate contact solver. Same dimensions drive rendered car placement. */
(function(root){'use strict';const HALF_WIDTH=1.22,HALF_LENGTH=2.32;
function overlap(a,b){return Math.abs(a.s-b.s)<HALF_LENGTH*2&&Math.abs(a.l-b.l)<HALF_WIDTH*2;}
function carContact(a,b){const dx=a.l-b.l,ds=a.s-b.s,ox=HALF_WIDTH*2-Math.abs(dx),oz=HALF_LENGTH*2-Math.abs(ds);if(ox<=0||oz<=0)return null;
 const side=ox<oz,approach=Math.abs((a.v||0)-(b.v||0)),sign=side?(dx>=0?1:-1):(ds>=0?1:-1),push=(side?ox:oz)+.025;
 if(side){a.l+=sign*push*.5;b.l-=sign*push*.5;a.lv=sign*Math.min(3,1+approach*.12);b.lv=-a.lv;a.v=Math.max(0,(a.v||0)*.72);b.v=Math.max(0,(b.v||0)*.88);}
 else{a.s+=sign*push*.5;b.s-=sign*push*.5;const ahead=sign>0?a:b,behind=sign>0?b:a;behind.v=Math.max(0,Math.min(behind.v,ahead.v)*.80);ahead.v=Math.max(0,ahead.v-approach*.06);}
 return {side,strength:Math.max(approach,4)};
}
function barrierContact(a,z){if(a.s+HALF_LENGTH<z.s||a.s-HALF_LENGTH>z.e)return false;const limit=z.l-HALF_WIDTH-.14;
 if(a.l*z.side<=limit)return false;
 a.l=z.side*limit;a.lv=-z.side*Math.min(3,Math.abs(a.lv)*.32+.65);a.v=Math.max(0,a.v*.74);return true;
}
function rockContact(a,r){const dx=a.l-r.l,ds=a.s-r.s,ox=HALF_WIDTH+r.hl-Math.abs(dx),oz=HALF_LENGTH+r.hs-Math.abs(ds);if(ox<=0||oz<=0)return false;
 if(ox<oz){const sign=dx>=0?1:-1;a.l=r.l+sign*(HALF_WIDTH+r.hl+.04);a.lv=sign*1.4;}else{a.s=r.s+(ds>=0?1:-1)*(HALF_LENGTH+r.hs+.04);a.v=Math.min(a.v,2);a.lv+=(a.l>=0?-1:1)*2;}
 return true;
}
const api={HALF_WIDTH,HALF_LENGTH,overlap,carContact,barrierContact,rockContact};root.RallyPhysics=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
