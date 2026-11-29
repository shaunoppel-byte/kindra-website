// Group PayFast native handover derived from verified KINDELORA PRs #1018/#1019.
// No network calls, order creation or signing. Caller must use authenticated,
// server-generated, persisted and validated checkout response; never user data.
// Native POST must be initiated by the customer. Production checkout remains gated.
const usedAnchors=new WeakSet();
export function mountPayFastHandoff({checkoutResponse,anchor,message,buttonClass='primary'}={}){
 if(!anchor||typeof anchor.after!=='function'||typeof message!=='function'||usedAnchors.has(anchor))throw Error('Invalid or repeated payment handoff');
   const result=checkoutResponse;
   const redirect=result?.redirect;
   if(result?.ok!==true||result.checkoutReady!==true||redirect?.action!=='https://www.payfast.co.za/eng/process'||redirect?.method!=='POST'||!redirect.fields||typeof redirect.fields!=='object'||Array.isArray(redirect.fields))throw Error('Invalid payment handoff');
   const allowed=new Set(['merchant_id','merchant_key','return_url','cancel_url','notify_url','m_payment_id','amount','item_name','subscription_type','frequency','cycles','recurring_amount','signature']);
   if(Object.keys(redirect.fields).some(k=>!allowed.has(k))||!['merchant_id','merchant_key','m_payment_id','amount','signature'].every(k=>typeof redirect.fields[k]==='string'&&redirect.fields[k].length>0))throw Error('Invalid payment fields');
   const form=document.createElement('form');form.method='POST';form.action=redirect.action;form.setAttribute('aria-label','Secure PayFast handover');
   for(const [key,value] of Object.entries(redirect.fields)){if(typeof value!=='string')throw Error('Invalid payment field');const input=document.createElement('input');input.type='hidden';input.name=key;input.value=value;form.appendChild(input);}
   anchor.after(form);usedAnchors.add(anchor);anchor.disabled=true;message('Your checkout is prepared. Select Continue to PayFast below to review your payment.');
   const proceed=document.createElement('button');proceed.type='submit';proceed.className=buttonClass;proceed.textContent='Continue to PayFast';form.appendChild(proceed);
   let handoffTimer,blocked=false,submitted=false;
   const onViolation=event=>{
    if(event.disposition==='report')return;
    if(event.effectiveDirective==='form-action'||event.violatedDirective==='form-action'){
     blocked=true;clearTimeout(handoffTimer);
     let host='unavailable';try{const url=new URL(event.blockedURI);if(url.protocol==='https:'&&/^[a-z0-9.-]{1,253}$/.test(url.hostname))host=url.hostname;}catch{}
     message('Browser security policy blocked the payment handover (destination host: '+host+'). Please check your account before attempting another checkout.');
    }
   };
   document.addEventListener('securitypolicyviolation',onViolation);
   form.addEventListener('submit',event=>{if(submitted){event.preventDefault();return;}submitted=true;proceed.disabled=true;message('Opening PayFast for final payment review…');handoffTimer=setTimeout(()=>{if(!blocked)message('PayFast has not opened yet. Check your account before starting another checkout.');},12000);});

 return form;
}
