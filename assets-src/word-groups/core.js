// Word Groups core logic (original). BANKS injected by build_pages.py.
var WG_BANKS = %%BANKS%%;
var WG_LEVELS = 120;
function wgHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function wgRng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function wgShuffle(arr,rng){var a=arr.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
// difficulty: level 1-30 mostly tier1, 31-80 tier<=2, 81+ all tiers with tier3 presence
function wgPickGroups(lang,seed,level){
  var bank=WG_BANKS[lang]||WG_BANKS.en, rng=wgRng(seed);
  var maxTier = level<=30?1:(level<=80?2:3);
  var pool=bank.map(function(g,i){return i;}).filter(function(i){return bank[i].t<=maxTier;});
  for(var attempt=0;attempt<200;attempt++){
    var order=wgShuffle(pool,rng), picked=[], fams={}, words={};
    for(var k=0;k<order.length&&picked.length<4;k++){
      var g=bank[order[k]];
      if(fams[g.f])continue;
      var clash=g.w.some(function(w){return words[w.toLowerCase()];});
      if(clash)continue;
      picked.push(order[k]);fams[g.f]=1;
      g.w.forEach(function(w){words[w.toLowerCase()]=1;});
    }
    if(picked.length===4){
      if(level>80 && !picked.some(function(i){return bank[i].t===3;}))continue;
      return picked;
    }
  }
  return [0,2,6,8];
}
function wgLevel(lang,level){
  var seed=wgHash(lang+"-level-"+level);
  var gi=wgPickGroups(lang,seed,level), bank=WG_BANKS[lang]||WG_BANKS.en;
  var groups=gi.map(function(i){return bank[i];});
  var tiles=[];groups.forEach(function(g,gi2){g.w.forEach(function(w){tiles.push({w:w,g:gi2});});});
  tiles=wgShuffle(tiles,wgRng(seed^0x9e3779b9));
  return {groups:groups,tiles:tiles,seed:seed};
}
function wgDaily(lang,dateStr){
  var seed=wgHash(lang+"-daily-"+dateStr);
  var lvl=1+(seed%120);
  var gi=wgPickGroups(lang,seed,Math.max(31,lvl)), bank=WG_BANKS[lang]||WG_BANKS.en;
  var groups=gi.map(function(i){return bank[i];});
  var tiles=[];groups.forEach(function(g,gi2){g.w.forEach(function(w){tiles.push({w:w,g:gi2});});});
  tiles=wgShuffle(tiles,wgRng(seed^0x51ab));
  return {groups:groups,tiles:tiles,seed:seed};
}
function wgPractice(lang,seed){
  var gi=wgPickGroups(lang,seed,60), bank=WG_BANKS[lang]||WG_BANKS.en;
  var groups=gi.map(function(i){return bank[i];});
  var tiles=[];groups.forEach(function(g,gi2){g.w.forEach(function(w){tiles.push({w:w,g:gi2});});});
  return {groups:groups,tiles:wgShuffle(tiles,wgRng(seed^0x77)),seed:seed};
}
// judge a selection of 4 tile group ids: {win, oneAway, group}
function wgJudge(sel){
  if(sel.length!==4)return{win:false,oneAway:false};
  var counts={};sel.forEach(function(g){counts[g]=(counts[g]||0)+1;});
  var keys=Object.keys(counts);
  if(keys.length===1)return{win:true,oneAway:false,group:+keys[0]};
  var max=Math.max.apply(null,keys.map(function(k){return counts[k];}));
  return{win:false,oneAway:max===3};
}
function wgStars(mistakes){return mistakes===0?3:(mistakes<=2?2:1);}
if(typeof module!=="undefined"&&module.exports){module.exports={WG_BANKS:WG_BANKS,WG_LEVELS:WG_LEVELS,wgHash:wgHash,wgRng:wgRng,wgShuffle:wgShuffle,wgLevel:wgLevel,wgDaily:wgDaily,wgPractice:wgPractice,wgJudge:wgJudge,wgStars:wgStars};}
