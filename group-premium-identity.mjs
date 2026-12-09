// Group premium membership presentation contract. NOT an entitlement gate.
// Mount only after wiring the brand's own authenticated server response.
const states=Object.freeze({
 paid:{tier:'PLUS MEMBER',detail:'Active membership'},
 trial:{tier:'PLUS TRIAL',detail:'Trial active'},
 complimentary:{tier:'PLUS MEMBER',detail:'Complimentary membership'}
});
export function verifiedMemberPresentation(result,now=Date.now()){
 if(!result||result.verified!==true||result.active!==true||!Object.hasOwn(states,result.kind)||!Number.isSafeInteger(now))return null;
 if(!Number.isSafeInteger(result.validUntilMs)||result.validUntilMs<=now)return null;
 return {...states[result.kind]};
}
export function attachPremiumIdentity({host,brand,accountHref,readVerifiedStatus,clock=Date.now}){
 if(!host||typeof brand!=='string'||!brand.trim()||typeof accountHref!=='string'||typeof readVerifiedStatus!=='function')throw TypeError('Invalid identity adapter');
 const doc=host.ownerDocument,win=doc.defaultView,url=new URL(accountHref,win.location.href);
 if(url.origin!==win.location.origin||url.username||url.password||!['https:','http:'].includes(url.protocol))throw TypeError('Account link must be same origin');
 const card=doc.createElement('a');card.className='oe-premium-identity';card.href=url.href;card.hidden=true;
 const crown=doc.createElement('span');crown.className='oe-premium-crown';crown.setAttribute('aria-hidden','true');crown.textContent='♛';
 const copy=doc.createElement('span');copy.className='oe-premium-copy';
 const name=doc.createElement('span');name.className='oe-premium-brand';name.textContent=brand;
 const tier=doc.createElement('strong');tier.className='oe-premium-tier';
 const state=doc.createElement('span');state.className='oe-premium-state';
 const arrow=doc.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='›';
 copy.append(name,tier,state);card.append(crown,copy,arrow);host.prepend(card);
 let generation=0,controller,timer,disposed=false;
 function clear(){generation++;controller?.abort();win.clearTimeout(timer);card.hidden=true;tier.textContent='';state.textContent='';}
 async function refresh(){
  clear();if(disposed||doc.hidden||win.navigator.onLine===false)return;
  const seq=generation;controller=new AbortController();const current=controller,signal=current.signal;
  const deadline=win.setTimeout(()=>current.abort(),8000);
  try{
   const data=await readVerifiedStatus({signal});
   if(disposed||seq!==generation||signal.aborted||doc.hidden||win.navigator.onLine===false)return;
   const now=clock(),view=verifiedMemberPresentation(data,now);
   if(!view)return;
   tier.textContent=view.tier;state.textContent=view.detail;card.hidden=false;
   timer=win.setTimeout(refresh,Math.min(60000,data.validUntilMs-now));
  }catch{if(seq===generation)clear();}
  finally{win.clearTimeout(deadline);}
 }
 const onVisibility=()=>doc.hidden?clear():refresh();
 win.addEventListener('offline',clear);win.addEventListener('online',refresh);
 win.addEventListener('pagehide',clear);win.addEventListener('pageshow',refresh);
 doc.addEventListener('visibilitychange',onVisibility);
 refresh();
 return {refresh,clear,dispose(){disposed=true;clear();card.remove();win.removeEventListener('offline',clear);win.removeEventListener('online',refresh);win.removeEventListener('pagehide',clear);win.removeEventListener('pageshow',refresh);doc.removeEventListener('visibilitychange',onVisibility);}};
}
