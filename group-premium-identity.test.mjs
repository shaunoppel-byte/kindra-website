import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedMemberPresentation} from './group-premium-identity.mjs';
const now=1000,base={verified:true,active:true,kind:'paid',validUntilMs:2000};
test('verified paid, trial and complimentary states remain distinct',()=>{
 assert.deepEqual(verifiedMemberPresentation(base,now),{tier:'PLUS MEMBER',detail:'Active membership'});
 assert.deepEqual(verifiedMemberPresentation({...base,kind:'trial'},now),{tier:'PLUS TRIAL',detail:'Trial active'});
 assert.deepEqual(verifiedMemberPresentation({...base,kind:'complimentary'},now),{tier:'PLUS MEMBER',detail:'Complimentary membership'});
});
test('unverified, expired, unknown, free or sandbox status never shows a badge',()=>{
 for(const data of [null,{}, {...base,verified:false},{...base,verified:'true'},{...base,active:false},{...base,kind:'sandbox'},{...base,kind:'free'},{...base,kind:'toString'},{...base,validUntilMs:now},{...base,validUntilMs:'2000'},{...base,validUntilMs:Infinity}])assert.equal(verifiedMemberPresentation(data,now),null);
});
