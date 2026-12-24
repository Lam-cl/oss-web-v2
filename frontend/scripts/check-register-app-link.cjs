const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(file,resolve=()=>{throw new Error('unexpected import');}){const out=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,mod={exports:{}};new Function('require','module','exports',out)(resolve,mod,mod.exports);return mod.exports;}
const link=load('src/lib/appRegisterLink.ts');
// What the button must open. Android: the app itself, else Google Play, which carries the same link past the install. iPhone: the app's own address, which has no website behind it.
const PLAY='https://play.google.com/store/apps/details?id=com.mywow2.app',STORE='https://apps.apple.com/my/app/tone-wow/id6751451439';
const inApp=(query)=>'v3.tonewow.com/dl?link='+encodeURIComponent('myapp://v3/register'+query);
const iphone=(query)=>'myapp://v3/register'+query;
const url=(query)=>'intent://'+inApp(query)+'#Intent;scheme=https;package=com.mywow2.app;S.browser_fallback_url='+encodeURIComponent(PLAY+'&url='+encodeURIComponent('https://'+inApp(query)))+';end';
const UA={android:'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36',ios:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',other:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'};
const token=(payload)=>['e30',Buffer.from(JSON.stringify(payload)).toString('base64url'),'c2ln'].join('.');
const SERIAL='89600000000000000001';

assert.deepEqual(link.parsePromoterId(' twp-22 '),{prefix:'TWP',code:'22'});
for(const typed of ['TWE-1000001','TWE-1000001.','TWE-1000001,','TWE-1000001)'])assert.deepEqual(link.parsePromoterId(typed),{prefix:'TWE',code:'1000001'},typed);
for(const bad of ['','TWE-','TWE-12a','1000001','TWE-1&x=2','XYZ-1',null,undefined])assert.equal(link.parsePromoterId(bad),null,String(bad));
assert.equal(link.appRegisterUrl({prefix:'TWP',code:'22'},'android'),url('?twp=22'));
assert.equal(link.appRegisterUrl(null,'android'),url(''));
assert.equal(link.appRegisterUrl({prefix:'TWP',code:'22'},'ios'),iphone('?twp=22'));
assert.equal(link.appRegisterUrl(null,'ios'),iphone(''));
assert.equal(link.appRegisterUrl({prefix:'TWP',code:'22'},'other'),undefined,'a computer has no app');
for(const [device,agent] of Object.entries(UA))assert.equal(link.deviceFromUserAgent(agent),device);
for(const none of ['',null,undefined,'WhatsApp/2.23.20.0'])assert.equal(link.deviceFromUserAgent(none),'other');
// An iPad and a phone in "desktop site" mode call themselves a computer: found out in the browser.
const {detectDeviceType,whenAppStaysShut}=load('src/app/register/appLauncher.ts',(name)=>{assert.equal(name,'@/lib/appRegisterLink');return link;});
for(const [device,userAgent,platform,maxTouchPoints] of [['ios',UA.ios,'iPhone',5],['android',UA.android,'Linux armv81',5],['ios',UA.other,'MacIntel',5],['other',UA.other,'MacIntel',0],['android','Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0.0.0 Safari/537.36','Linux armv81',5],['other','Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0.0.0','Linux x86_64',0],['other','Mozilla/5.0 (Windows NT 10.0; Win64; x64)','Win32',10]]){
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent,platform,maxTouchPoints}});assert.equal(detectDeviceType(),device,platform+' '+maxTouchPoints);
}
// After a tap on an iPhone, as seen in Safari 26: a question or an error takes the focus; the app takes the page to the background.
for(const [name,steps,expected] of [
  ['nothing happens (a browser inside another app)',['time'],1],
  ['no app: the error stays, then OK',['blur','time','time','focus','time'],1],
  ['the app opens',['blur','focus','hidden','time'],0],
  ['the app opens after a long look at the question',['blur','time','focus','hidden','time'],0],
  ['the question is cancelled',['blur','focus','time'],1],
  ['back from the app',['blur','focus','hidden','blur','focus','time'],0],
  ['told once',['time','blur','focus','time'],1],
]){
  let run=null,focused=true,told=0;const page=new EventTarget();
  globalThis.window=Object.assign(new EventTarget(),{setTimeout:(call,ms)=>{assert.ok(ms>=1000&&ms<=2500,'a moment');run=call;return 7;},clearTimeout:()=>{run=null;}});
  globalThis.document=Object.assign(page,{hasFocus:()=>focused});
  whenAppStaysShut(()=>{told++;});
  for(const step of steps){
    if(step==='time'){const call=run;run=null;call?.();}
    else if(step==='hidden')page.dispatchEvent(new Event('visibilitychange'));
    else{focused=step==='focus';globalThis.window.dispatchEvent(new Event(step));}
  }
  assert.equal(told,expected,name);delete globalThis.window;delete globalThis.document;
}
assert.deepEqual(link.readRegistrationText('tonewow_register_token:'+token({twe:'1000001',serial:SERIAL})),{promoter:{prefix:'TWE',code:'1000001'},serial:SERIAL});
assert.deepEqual(link.readRegistrationText('tonewow_register:serial='+SERIAL+'&twp=22'),{promoter:{prefix:'TWP',code:'22'},serial:SERIAL});
assert.equal(link.readRegistrationText('tonewow_register:serial=8960-0000%200000%200000%200001').serial,SERIAL);
for(const bad of ['','x','tonewow_register_token:a.b.c','tonewow_register_token:'+token({twe:'1 OR 1'}),'tonewow_register_token:'+token(null),null])assert.deepEqual(link.readRegistrationText(bad),{promoter:null,serial:''},String(bad));

(async()=>{
  // The two pages, with the token store and HQ's name lookup replaced. A page never forwards by itself: importing next/navigation fails here.
  const store={'register:abcdefghijk':{clipboardText:'tonewow_register_token:'+token({twe:'1000001',serial:SERIAL}),referralId:'TWE-1000001'},
    'register:hqhqhqhqhqh':{clipboardText:'tonewow_register_token:'+token({twe:'8937777'}),referralId:''},
    'esim-success:esimesimesi':{registration:{clipboardText:'tonewow_register:twp=22&serial='+SERIAL,referralId:'TWP-22',referralName:'Fixture Name'}}};
  const page=globalThis.document=new EventTarget();require('node:events').setMaxListeners(0,page);
  const read=[],asked=[],copied=[],links=[],waits=[],jsx=(type,props)=>({type,props});
  let agent=UA.android,browser='other',state=null,effects=[],stayedShut=false;
  const css={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};
  const modules={react:{Suspense:'suspense',useState:(value)=>value===false?[stayedShut,(next)=>{stayedShut=next;}]:[state??value,(next)=>{state=next;}],useEffect:(run)=>{effects.push(run);}},'next/headers':{headers:()=>({get:(name)=>name==='user-agent'?agent:null})},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'f'},'./register.module.css':css,'../register.module.css':css,'./appLauncher':{copyText:async(text)=>{copied.push(text);},detectDeviceType:()=>browser,whenAppStaysShut:(tell)=>{waits.push(tell);}},'@/lib/appRegisterLink':link,
    '@/lib/tokenStore':{readTokenRecord:async(type,id)=>{read.push(type+':'+id);return store[type+':'+id]||null;}},
    '@/lib/referralProfile':{getReferralProfile:async(prefix,code)=>{asked.push(prefix+'-'+code);return code==='404'?null:{fullName:'Looked Up',memberID:prefix+'-'+code};}}};
  const need=(name)=>{if(!(name in modules))throw new Error('unexpected import '+name);return modules[name];};
  modules['./RegisterActions']=load('src/app/register/RegisterActions.tsx',need);
  modules['./PromoterStep']=modules['../PromoterStep']=load('src/app/register/PromoterStep.tsx',need);
  const tokenPage=load('src/app/register/[token]/page.tsx',need).default,plainPage=load('src/app/register/page.tsx',need).default;
  // The words and links of a page: what it shows at once, and what it shows when HQ has answered.
  const render=async(node,first,swapped=false)=>{
    if(node==null||typeof node==='boolean')return '';
    if(Array.isArray(node))return (await Promise.all(node.map((child)=>render(child,first,swapped)))).join('');
    if(typeof node!=='object')return String(node);
    if(typeof node.type==='function'){
      state=null;effects=[];let shown=node.type(node.props);
      if(!first&&effects.length){effects.forEach((run)=>run());shown=node.type(node.props);}
      return render(await shown,first,swapped);
    }
    if(node.type==='suspense')return render(first?node.props.fallback:node.props.children,first,true);
    if(node.props.href){assert.equal(node.type,'a','the button is a real link');assert.ok(!swapped,'the button stays in place while the name arrives');if(node.props.onClick)links.push(node.props);}
    return (node.props.href?'['+node.props.href+'] ':'')+await render(node.props.children,first,swapped)+' ';
  };
  const once=async(node,first)=>{const before=asked.length,text=await render(node,first);assert.ok(asked.length-before<=1,'one lookup for a page');return text;};
  const open=async(page,props)=>{const node=await page(props);return {first:await once(node,true),final:await once(node,false)};};
  const byToken=(value)=>open(tokenPage,{params:{token:value}}),byQuery=(searchParams)=>open(plainPage,{searchParams});
  const tap=()=>{copied.length=0;links.at(-1).onClick();return copied;};
  const has=(text,parts,label)=>{for(const part of parts)assert.ok(text.includes(part),label+' should show '+part+', got: '+text);};

  for(const [ask,id,query] of [[()=>byToken('TWE-1000001'),'TWE-1000001','?twe=1000001'],[()=>byToken('TWE-1000001.'),'TWE-1000001','?twe=1000001'],[()=>byToken('twp-22'),'TWP-22','?twp=22'],[()=>byToken('abcdefghijk'),'TWE-1000001','?twe=1000001'],
    [()=>byToken(token({twe:'1000001',serial:SERIAL})),'TWE-1000001','?twe=1000001'],[()=>byToken(token({twe:'1000001'})+').'),'TWE-1000001','?twe=1000001'],[()=>byQuery({twe:'1000001'}),'TWE-1000001','?twe=1000001'],[()=>byQuery({twp:'22'}),'TWP-22','?twp=22'],[()=>byQuery({twe:'TWE-1000001'}),'TWE-1000001','?twe=1000001'],[()=>byQuery({twe:'twp-22'}),'TWP-22','?twp=22'],[()=>byQuery({twe:'TWE1000001'}),'TWE-1000001','?twe=1000001']]){
    asked.length=0;const {first,final}=await ask();assert.deepEqual([...new Set(asked)],[id],'only this promoter is looked up');
    has(first,['Checking promoter…',id,'['+url(query)+']','Open tone wow app','check the ID is '+id],'at once');
    has(final,['Confirm promoter?','Looked Up',id,'['+url(query)+']','Confirm and open app'],'with the name');
  }
  read.length=0;await byToken('TWE-1000001');assert.deepEqual(read,[],'a promoter link needs no store');

  const unknown=(await byToken('TWE-404')).final;has(unknown,['Check your promoter ID','TWE-404','['+url('?twe=404')+']','Open tone wow app'],'without a name');assert.ok(!unknown.includes('Confirm'),'nothing is confirmed without a name');

  // An ID the app would misread (its field keeps only the digits) is shown and never sent; HQ is not named.
  Object.assign(store,{'register:oddoddoddod':{clipboardText:'tonewow_register:serial='+SERIAL,referralId:'TWE-123-1',referralName:'Fixture Name'},'register:nameonlyxxx':{clipboardText:'tonewow_register:serial='+SERIAL,referralName:'Fixture Name'}});
  for(const [result,parts] of [[byQuery({twe:'123-1'}),['TWE-123-1']],[byToken('TWE-123-1'),['TWE-123-1']],[byToken('oddoddoddod'),['TWE-123-1','Fixture Name']],[byToken('nameonlyxxx'),['Fixture Name']]]){
    const {final}=await result;has(final,['Check your promoter ID','cannot take a promoter ID from this link',...parts,'['+url('')+']','Open tone wow app'],'an ID the app cannot take');assert.ok(!/HQ|Confirm/.test(final),final);
  }

  asked.length=0;
  has((await byToken('hqhqhqhqhqh')).final,['Register tone wow','tone wow HQ','['+url('?twe=8937777')+']'],'HQ');
  for(const params of [{},{twe:'x'},undefined])has((await byQuery(params)).final,['Register tone wow','['+url('')+']','Have a promoter ID?'],'without a readable ID');
  const esim=await byToken('esimesimesi');assert.equal(esim.first,esim.final);has(esim.final,['Confirm promoter?','Fixture Name','TWP-22',SERIAL,'['+url('?twp=22')+']','copied when you tap'],'eSIM');assert.deepEqual(tap(),[SERIAL],'the tap copies the serial');
  assert.deepEqual(asked,[],'HQ, no ID and a name in the record need no lookup');
  await byQuery({twe:'1000001'});assert.deepEqual(tap(),[],'no serial, nothing copied');
  has((await byQuery({twe:'1000001',serial:SERIAL})).final,['Confirm promoter?',SERIAL,'copied when you tap'],'a serial in the link');
  for(const serial of ['Call 0123 now',['a','b'],'1'.repeat(23)])assert.ok(!/SIM serial/.test((await byQuery({twe:'1000001',serial})).final),'only a real serial is shown');
  for(const missing of ['zzzzzzzzzzz','TWE-abc','a.b.c'])assert.match((await byToken(missing)).final,/token is missing/,missing);

  // No way to the website: on Android every link is the app (else Google Play), on an iPhone the app or the App Store, a computer gets no app link at all.
  for(const ask of [()=>byToken('TWE-1000001'),()=>byToken('TWE-404'),()=>byToken('hqhqhqhqhqh'),()=>byQuery({}),()=>byQuery({twe:'123-1'}),()=>byToken('esimesimesi')]){
    agent=UA.android;const android=(await ask()).final;assert.ok(!/\[https:/.test(android),android);has(android,['[intent://v3.tonewow.com/dl?','No app yet? Google Play opens.'],'Android');
    agent=UA.ios;const ios=(await ask()).final;assert.match(ios,/\[https:\/\/apps\.apple\.com\/my\/app\/tone-wow\/id6751451439\] 1\. Get the app +\[myapp:\/\/v3\/register(\?tw[ep]=\d+)?\] 2\. /,ios);assert.ok(!/v3\.tonewow|intent:/.test(ios),ios);has(ios,['Have the app already? Tap 2.'],'an iPhone');
    for(const computer of [UA.other,null]){agent=computer;const {first,final}=await ask();for(const text of [first,final]){assert.ok(!/v3\.tonewow|intent:|Confirm|Open tone wow app|next page/.test(text),text);has(text,['Open this link on your phone','['+PLAY+'] Google Play','['+STORE+'] App Store'],'a computer');}}
    // An iPad and a phone in "desktop site" mode get their button as soon as the browser says what it is.
    browser='ios';has((await ask()).final,['1. Get the app','[myapp://v3/register'],'an iPad');browser='android';has((await ask()).final,['[intent://v3.tonewow.com/dl?'],'desktop site');browser='other';
  }
  agent=UA.ios;await byToken('esimesimesi');waits.length=0;assert.deepEqual(tap(),[SERIAL],'the tap copies the serial on an iPhone too');
  // The iPhone stayed on the page: it says what to do, and the App Store becomes the main button.
  const buttons=async()=>{links.length=0;const classes=[];const walk=async(node)=>{if(!node||typeof node!=='object')return;if(Array.isArray(node)){for(const child of node)await walk(child);return;}if(typeof node.type==='function'){state=null;await walk(await node.type(node.props));return;}if(node.type==='a')classes.push(node.props.className.trim());await walk(node.props.children);};await walk(await tokenPage({params:{token:'esimesimesi'}}));return classes;};
  assert.equal(waits.length,1);assert.deepEqual(await buttons(),['button quiet','button']);waits[0]();
  assert.deepEqual(await buttons(),['button','button quiet']);has((await byToken('esimesimesi')).final,['App did not open? Tap 1 to get it, then come back and tap 2.'],'an iPhone without the app');
  // Back from the App Store or the app: button 2 leads again.
  page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));page.hidden=false;assert.deepEqual(await buttons(),['button quiet','button']);has((await byToken('esimesimesi')).final,['Have the app already? Tap 2.'],'back on the page');
  stayedShut=false;agent=UA.android;await byToken('esimesimesi');waits.length=0;tap();assert.equal(waits.length,0,'Android needs no waiting: Google Play opens');

  // The eSIM page: a real link too, never opened by script.
  const success=fs.readFileSync('src/app/sim/esim-success/EsimSuccessContent.tsx','utf8');
  assert.match(success,/\{appUrl \? <a href=\{appUrl\}[^\n]*className="esim-register-cta">/);assert.match(success,/deviceType === 'ios' && <a href=\{APP_STORE_URL\}/);assert.match(success,/HQ_CODE \}, deviceType\)/);
  assert.match(success,/setDeviceType\(detectDeviceType\(\)\)/);assert.match(success,/<a href=\{appUrl\} onClick=\{\(\) => \{ if \(serialDigits\) void copyText\(serialDigits\); \}\}/);assert.ok(!/v3\.tonewow|myapp:/.test(success));assert.ok(!/location\.(assign|href)[^\n]*(appUrl|appRegisterUrl)/.test(success));
  console.log('PASS register links confirm the promoter and open the app or its store');
})().catch((error)=>{console.error(error);process.exitCode=1;});
