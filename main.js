const STORAGE_KEY='memehub-demo-state-v1';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]));

const defaults={
  session:false,
  theme:'dark',
  prelaunch:false,
  user:{name:'Dickens Mwakijolo',username:'Dickens',email:'dickens@example.com',password:'01234',gender:'Man',age:24,bio:'Meme maker. Better being single.',photo:'assets/prof.png',badges:['Official','Early Access'],followers:128,following:86,joined:15},
  users:[
    {name:'John Mwajuma',username:'johnm',photo:'assets/prof.png',following:false,badges:['Early Access']},
    {name:'Asha Kim',username:'ashak',photo:'assets/icon.png',following:false,badges:['Official']},
    {name:'Musa N.',username:'musamemes',photo:'assets/icon.png',following:true,badges:[]},
    {name:'Sarah Lee',username:'sarahl',photo:'assets/prof.png',following:false,badges:['Early Access']}
  ],
  posts:[
    {id:'p1',author:'Dickens Mwakijolo',username:'Dickens',photo:'assets/prof.png',group:'',caption:'This is exactly what Monday morning looks like...',media:'assets/icon.png',time:'12 min',likes:24,comments:[{name:'Asha',text:'Relatable!'},{name:'John',text:'I felt this.'}],liked:false,reported:false},
    {id:'p2',author:'Asha Kim',username:'ashak',photo:'assets/icon.png',group:'Meme Makers',caption:'The group roast is officially in session 😂',media:'assets/prof.png',time:'38 min',likes:41,comments:[{name:'Dickens',text:'Top tier'}],liked:false,reported:false},
    {id:'p3',author:'John Mwajuma',username:'johnm',photo:'assets/prof.png',group:'',caption:'Caption this...',media:'assets/icon.png',time:'1 hr',likes:18,comments:[],liked:false,reported:false}
  ],
  notifications:[
    {id:'n1',name:'Asha Kim',text:'liked your meme',time:'3 min',unread:true},
    {id:'n2',name:'John Mwajuma',text:'started following you',time:'18 min',unread:true},
    {id:'n3',name:'Meme Makers',text:'posted a new meme',time:'1 hr',unread:false}
  ],
  groups:[
    {id:'g1',name:'Meme Makers',icon:'😂',members:1248,joined:true,private:false},
    {id:'g2',name:'Africa Memes',icon:'🌍',members:863,joined:false,private:false},
    {id:'g3',name:'Late Night Laughs',icon:'🌙',members:392,joined:false,private:true}
  ],
  conversations:[
    {id:'c1',name:'Asha Kim',photo:'assets/icon.png',messages:[{mine:false,text:'Did you see the new meme group?'},{mine:true,text:'Yes! I joined already.'}]},
    {id:'c2',name:'John Mwajuma',photo:'assets/prof.png',messages:[{mine:false,text:'Send me a good meme.'}]}
  ],
  blocked:[],
  settings:{notifications:true,chatRequests:true,privateProfile:false,lightMode:false,reducedMotion:false}
};

let state=load();
let activeView='feed';
let chatId='c1';
let signupDraft=null;
let resetDraft=null;
let securityTarget=null;
let deferredInstall=null;
let updateAvailable=false;
let sheet=null;
let securityCode='';

function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
    const merged=deepMerge(structuredClone(defaults),saved);
    if(!merged.user||typeof merged.user!=='object')merged.user=structuredClone(defaults.user);
    if(!merged.settings||typeof merged.settings!=='object')merged.settings=structuredClone(defaults.settings);
    if(!Array.isArray(merged.posts))merged.posts=structuredClone(defaults.posts);
    if(!Array.isArray(merged.users))merged.users=structuredClone(defaults.users);
    if(!Array.isArray(merged.notifications))merged.notifications=structuredClone(defaults.notifications);
    if(!Array.isArray(merged.groups))merged.groups=structuredClone(defaults.groups);
    if(!Array.isArray(merged.conversations))merged.conversations=structuredClone(defaults.conversations);
    if(!Array.isArray(merged.blocked))merged.blocked=[];
    return merged;
  }
  catch{return structuredClone(defaults);}
}
function deepMerge(base,override){
  if(!override||typeof override!=='object'||Array.isArray(override))return base;
  const result={...base};
  for(const [key,value] of Object.entries(override)){
    if(value&&typeof value==='object'&&!Array.isArray(value)&&base[key]&&typeof base[key]==='object'){
      result[key]=deepMerge(base[key],value);
    }else result[key]=value;
  }
  return result;
}
function save(){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}
  catch(error){toast('Your browser could not save this change. Storage is unavailable or full.');return false;}
}
function toast(message,type=''){
  const el=document.createElement('div');el.className='toast '+type;el.textContent=message;
  $('#toast-region').append(el);setTimeout(()=>el.remove(),3200);
}
function brandDialog({title,message,icon='✓',confirm='OK',cancel=null,onConfirm,onCancel}={}){
  $('#dialog-icon').textContent=icon;$('#dialog-title').textContent=title;$('#dialog-message').textContent=message;
  $('#dialog-actions').innerHTML='';
  if(cancel){const b=document.createElement('button');b.className='secondary-btn';b.value='cancel';b.textContent=cancel;b.addEventListener('click',()=>onCancel&&onCancel());$('#dialog-actions').append(b);}
  const b=document.createElement('button');b.className='primary-btn';b.value='confirm';b.textContent=confirm;b.style.width='auto';b.addEventListener('click',()=>onConfirm&&onConfirm());$('#dialog-actions').append(b);
  $('#brand-dialog').showModal();
}
function closeDialog(){if($('#brand-dialog').open)$('#brand-dialog').close();}

// API hooks: replace these functions with Firebase/Cloudinary calls later.
window.MemeHubAPI={
  auth:{register:async data=>({ok:true,data}),login:async data=>({ok:true,data}),resetPassword:async data=>({ok:true,data}),sendCode:async email=>({ok:true,email})},
  posts:{create:async post=>post,list:async()=>state.posts,like:async id=>id,comment:async(c)=>c,report:async id=>id},
  users:{update:async user=>user,follow:async username=>username,search:async q=>q},
  groups:{create:async group=>group,join:async id=>id},
  chat:{send:async message=>message,call:async(type,peer)=>({type,peer})},
  media:{upload:async(file)=>new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve({url:reader.result,name:file.name});
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  })}
};

function applyTheme(){
  document.body.classList.toggle('light',state.settings.lightMode||false);
  document.body.classList.toggle('reduce-motion',state.settings.reducedMotion||false);
}

function logo(extra=''){
  return `<div class="logo"><span class="logo-word">meme</span><span class="logo-badge">HUB</span>${extra}</div>`;
}
function field(name,label,type='text',value='',extra=''){
  return `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
}

function render(){
  applyTheme();
  $('#app').innerHTML=`<main class="app-shell">${state.session?appTemplate():authTemplate()}</main>`;
  bindGlobal();
  if(state.session){showView(activeView,false);}
}

function authTemplate(){
  return preregTemplate();
}
function authLanding(){
  return `${logo()}
    <div id="auth-card" class="auth-card"><h1>Welcome back</h1>
      ${field('login-identity','Email or username','text','','placeholder="Enter email or username" autocomplete="username"')}
      ${field('login-password','Password','password','','placeholder="Enter password" autocomplete="current-password"')}
      <p id="login-message" class="auth-message"></p>
      <button class="primary-btn" id="login-submit">LOGIN</button>
      <div class="auth-links"><button class="text-btn" data-auth="reset">forgot password</button><button class="text-btn" data-auth="signup">create account</button><button class="text-btn" data-auth="prereg">preview preregister page</button></div>
    </div>`;
}

function signupTemplate(){
  return `${logo()}<div class="auth-card">
    <h1>Create account</h1>
    ${field('signup-email','Email','email','','placeholder="you@example.com" autocomplete="email"')}
    ${field('signup-password','Password','password','','placeholder="At least 8 characters" autocomplete="new-password"')}
    ${field('signup-confirm','Confirm password','password','','placeholder="Confirm password" autocomplete="new-password"')}
    <div class="form-row">
      ${field('signup-age','Age','number','','min="18" max="120" placeholder="18"')}
      <div class="field"><label for="signup-gender">Gender</label><select id="signup-gender"><option value="">Select</option><option>Woman</option><option>Man</option><option>Non-binary</option><option>Prefer not to say</option></select></div>
    </div>
    <label class="check-row"><input id="signup-terms" type="checkbox"> I am 18 or older and agree to the Terms of Service, Community Rules and Privacy Notice. I understand harmful or sexual content may be reported and accounts may be removed.</label>
    <p id="signup-message" class="auth-message"></p><button class="primary-btn" id="signup-submit">CONTINUE</button>
    <div class="auth-links"><button class="text-btn" data-auth="login">back to login</button></div>
  </div>`;
}
function codeTemplate(title='Approval code',message='Enter the 6-digit code.',target='signup'){
  return `${logo()}<div class="auth-card"><h1>${title}</h1><p class="demo-code" id="demo-code">Demo code: ${makeCode()}</p><p class="landing-copy">${message}</p>
    ${field('code-input','6-digit code','text','','inputmode="numeric" maxlength="6" placeholder="000000"')}
    <p id="code-message" class="auth-message"></p><button class="primary-btn" id="code-submit" data-target="${target}">VERIFY CODE</button>
    <div class="auth-links"><button class="text-btn" id="code-resend">send a new code</button><button class="text-btn" data-auth="${target==='reset'?'login':'signup'}">go back</button></div>
  </div>`;
}
function usernameTemplate(){
  return `${logo()}<div class="auth-card"><h1>Choose username</h1><p class="landing-copy">This is how other MemeHub users will find you.</p>
    ${field('new-username','Username','text','','placeholder="Choose a unique username"')}
    <p id="username-message" class="auth-message"></p><button class="primary-btn" id="username-submit">CREATE ACCOUNT</button>
  </div>`;
}
function resetTemplate(){
  return `${logo()}<div class="auth-card"><h1>Reset password</h1>
    ${field('reset-identity','Email or username','text','','placeholder="Enter your account email or username"')}
    <p id="reset-message" class="auth-message"></p><button class="primary-btn" id="reset-send">SEND RESET CODE</button>
    <div class="auth-links"><button class="text-btn" data-auth="login">back to login</button></div>
  </div>`;
}
function newPasswordTemplate(){
  return `${logo()}<div class="auth-card"><h1>Create new password</h1>
    ${field('reset-password','New password','password','','autocomplete="new-password"')}
    ${field('reset-confirm-input','Confirm password','password','','autocomplete="new-password"')}
    <p id="reset-message" class="auth-message"></p><button class="primary-btn" id="reset-confirm">SAVE NEW PASSWORD</button>
  </div>`;
}

function preregTemplate(){
  const joined=state.user.joined||15;
  return `<section class="screen landing active"><div class="landing-inner">
    ${logo()}<div class="landing-hero"><h1>Create, <span>Laugh</span> and Connect</h1>
    <p class="landing-copy">MemeHub is the community for original memes, inside jokes and worldwide connections.</p>
    <div class="join-count"><span class="count-dot"></span><strong id="joined-count">${joined}</strong> users joined</div></div>
    <div class="landing-actions"><button class="primary-btn" data-auth="signup">Get early access</button><button class="secondary-btn" data-auth="login">Login</button></div>
    <div class="landing-grid">
      ${featureCard('∞','Unlimited memes','Create and explore original memes.')}${featureCard('●','Vote and comment','React, reply and start conversations.')}${featureCard('＋','Follow creators','Build your own meme community.')}${featureCard('◎','Meme groups','Create groups or join communities through follow/join.')}
    </div><p class="landing-copy" style="text-align:center">Early members are tracked after launch. The first 50 qualifying accounts receive an Early Access badge.</p>
  </div></section>`;
}

function featureCard(icon,title,text){return `<article class="feature-card"><div class="feature-icon">${icon}</div><h3>${title}</h3><p>${text}</p></article>`;}

function appTemplate(){
  return `<section class="screen app-main active">
    <header class="topbar">${logo()}<div class="topbar-actions"><button class="icon-btn" id="dm-open" aria-label="Messages">◫</button><img class="avatar" src="${esc(state.user.photo)}" alt="${esc(state.user.name)}"></div></header>
    ${feedTemplate()}
    ${searchTemplate()}
    ${createTemplate()}
    ${notificationsTemplate()}
    ${messagesTemplate()}
    ${groupsTemplate()}
    ${profileTemplate()}
    ${settingsTemplate()}
    ${chatTemplate()}
    ${callTemplate()}
    ${navTemplate()}
  </section>`;
}

function navTemplate(){
  return `<nav class="bottom-nav" aria-label="Primary navigation">
    <button class="nav-btn active" data-view="feed"><span>⌂</span>Feed</button>
    <button class="nav-btn" data-view="search"><span>⌕</span>People</button>
    <button class="nav-btn" data-view="create"><span>＋</span>Create</button>
    <button class="nav-btn" data-view="notifications"><span>♢</span>Alerts</button>
    <button class="nav-btn" data-view="profile"><span>◎</span>Profile</button>
  </nav>`;
}

function feedTemplate(){
  return `<section class="main-view active" data-view="feed"><div class="composer-card"><img class="avatar" src="${esc(state.user.photo)}" alt=""><button class="composer-input" data-open-composer>Share a meme...</button></div><div id="post-feed">${state.posts.map(postTemplate).join('')}</div></section>`;
}

function postTemplate(p){
  const comments=p.comments||[];
  return `<article class="post-card" data-post="${esc(p.id)}">
    <div class="post-head"><img class="avatar" src="${esc(p.photo)}" alt=""><div class="post-meta"><div class="post-author">${esc(p.author)}${p.username==='Dickens'||p.username==='ashak'?'<span class="official" title="Official">✓</span>':''}${p.username==='Dickens'?'<span class="early-badge">★ Early Access</span>':''}</div><div class="post-sub">${p.group?esc(p.group)+' · ':''}${esc(p.time)} · @${esc(p.username)}</div></div><button class="text-btn post-more" data-post="${esc(p.id)}">•••</button></div>
    ${p.caption?`<p class="post-caption">${esc(p.caption)}</p>`:''}
    ${p.media?`<img class="post-media" src="${esc(p.media)}" alt="Meme posted by ${esc(p.author)}">`:''}
    <div class="post-actions">
      <button class="post-action like-post ${p.liked?'active':''}" data-post="${esc(p.id)}">▲ <span>${p.likes}</span></button>
      <button class="post-action comment-post" data-post="${esc(p.id)}">◯ <span>${comments.length}</span></button>
      <button class="post-action share-post" data-post="${esc(p.id)}">↗ Share</button>
      <button class="post-action report-post" data-post="${esc(p.id)}">⚑ Report</button>
    </div>
    <div class="comment-box" id="comments-${esc(p.id)}"><div class="comment-list">${comments.map(c=>`<div class="comment-item"><strong>${esc(c.name)}</strong> ${esc(c.text)}</div>`).join('')}</div><form class="comment-form" data-post="${esc(p.id)}"><input name="comment" placeholder="Write a comment..." required><button aria-label="Send comment">➤</button></form></div>
  </article>`;
}

function searchTemplate(){
  return `<section class="main-view wide-view" data-view="search"><div class="page-title"><h1>People & groups</h1></div><div class="search-box"><span>⌕</span><input id="global-search" placeholder="Search people or groups"></div>
    <div class="people-list" id="people-list">${state.users.filter(u=>!state.blocked.includes(u.username)).map(personTemplate).join('')}</div>
    <div class="page-title" style="margin-top:18px"><h2>Groups</h2><button class="primary-btn" id="create-group" style="width:auto">＋ Create group</button></div><div class="group-list" id="group-list">${state.groups.map(groupTemplate).join('')}</div>
  </section>`;
}
function personTemplate(u){
  return `<article class="person-card"><img class="avatar" src="${esc(u.photo)}" alt=""><div class="person-main"><strong>${esc(u.name)} ${u.badges.includes('Official')?'✓':''}</strong><small>@${esc(u.username)}${u.badges.includes('Early Access')?' · ★ Early Access':''}</small></div><button class="secondary-btn follow-user" data-user="${esc(u.username)}">${u.following?'Following':'Follow'}</button></article>`;
}
function groupTemplate(g){
  return `<article class="group-card"><div class="avatar">${esc(g.icon)}</div><div class="group-main"><strong>${esc(g.name)} ${g.private?'🔒':''}</strong><small>${g.members.toLocaleString()} members</small></div><button class="secondary-btn join-group" data-group="${esc(g.id)}">${g.joined?'Joined':'Join'}</button></article>`;
}

function createTemplate(){
  return `<section class="main-view wide-view" data-view="create"><div class="page-title"><h1>Create meme</h1></div><div class="composer-card" style="align-items:flex-start;flex-direction:column">
    <div class="field" style="width:100%"><label for="post-caption">Caption</label><textarea id="post-caption" placeholder="Write a caption..."></textarea></div>
    <div class="field" style="width:100%"><label for="post-group">Post to</label><select id="post-group"><option value="">My profile</option>${state.groups.filter(g=>g.joined).map(g=>`<option value="${esc(g.name)}">${esc(g.name)}</option>`).join('')}</select></div>
    <div class="field" style="width:100%"><label for="post-image">Photo</label><input id="post-image" type="file" accept="image/*"></div>
    <img id="post-preview" class="post-media hidden" alt="Post preview"><button class="primary-btn" id="publish-post">PUBLISH MEME</button>
  </div></section>`;
}

function notificationsTemplate(){
  return `<section class="main-view wide-view" data-view="notifications"><div class="page-title"><h1>Notifications</h1><button class="text-btn" id="clear-notifications">Mark all read</button></div><div class="notification-list">${state.notifications.map(n=>`<article class="notification-card ${n.unread?'unread':''}"><div><strong>${esc(n.name)}</strong> ${esc(n.text)}<small class="post-sub"><br>${esc(n.time)} ago</small></div></article>`).join('')}</div></section>`;
}

function messagesTemplate(){
  return `<section class="main-view wide-view" data-view="messages"><div class="page-title"><h1>Messages</h1><button class="icon-btn" id="new-message" aria-label="New message">＋</button></div><div class="message-list">${state.conversations.map(c=>`<article class="conversation-card" data-chat="${esc(c.id)}"><img class="avatar" src="${esc(c.photo)}" alt=""><div class="conversation-main"><strong>${esc(c.name)}</strong><small>${esc(c.messages.at(-1)?.text||'No messages')}</small></div><button class="secondary-btn open-chat" data-chat="${esc(c.id)}">Open</button></article>`).join('')}</div></section>`;
}
function chatTemplate(){
  const c=state.conversations.find(x=>x.id===chatId)||state.conversations[0];
  return `<section class="main-view wide-view" data-view="chat"><div class="chat-layout"><header class="chat-header"><button class="text-btn" id="chat-back">←</button><img class="avatar" src="${esc(c.photo)}" alt=""><div class="chat-name"><strong>${esc(c.name)}</strong></div><button class="icon-btn" id="audio-call" aria-label="Audio call">☎</button><button class="icon-btn" id="video-call" aria-label="Video call">◉</button></header><div class="chat-messages">${c.messages.map(m=>`<div class="bubble ${m.mine?'mine':''}">${esc(m.text)}</div>`).join('')}</div><form class="chat-input" id="chat-form"><button type="button" id="voice-note" aria-label="Record voice note">●</button><input name="message" placeholder="Message..." autocomplete="off"><button aria-label="Send">➤</button></form></div></section>`;
}

function groupsTemplate(){
  return `<section class="main-view wide-view hidden" data-view="groups"><div class="page-title"><h1>Groups</h1></div><div id="group-list-main" class="group-list">${state.groups.map(groupTemplate).join('')}</div></section>`;
}

function profileTemplate(){
  const u=state.user;
  return `<section class="main-view wide-view" data-view="profile"><article class="profile-header"><div class="profile-cover"></div><div class="profile-info"><img class="avatar" src="${esc(u.photo)}" alt=""><div class="profile-actions"><button class="secondary-btn" id="edit-profile">Edit profile</button><button class="icon-btn" id="open-settings" aria-label="Settings">⚙</button></div><div class="profile-name">${esc(u.name)}${u.badges.includes('Official')?' <span class="official">✓</span>':''}</div><div class="profile-meta">@${esc(u.username)} · ${esc(u.gender)} · ${esc(u.bio)}</div><div class="badge-row" style="margin-top:8px">${u.badges.map(b=>`<span class="mini-badge">★ ${esc(b)}</span>`).join('')}</div><div class="profile-stats"><div><strong>${u.followers}</strong><span>Followers</span></div><div><strong>${u.following}</strong><span>Following</span></div><div><strong>${state.posts.filter(p=>p.username===u.username).length}</strong><span>Memes</span></div></div></div></article><div class="grid-posts">${state.posts.filter(p=>p.username===u.username||p.author===u.name).map(p=>`<button class="grid-post" data-grid-post="${esc(p.id)}" aria-label="Open meme"><img src="${esc(p.media)}" alt=""></button>`).join('')}</div></section>`;
}

function settingsTemplate(){
  const s=state.settings;
  return `<section class="main-view wide-view" data-view="settings"><div class="page-title"><h1>Settings</h1><button class="icon-btn" id="settings-back" aria-label="Back">←</button></div><div class="settings-list">
    ${settingsGroup('Account',[
      ['change-username','Username','@'+state.user.username],
      ['change-email','Email',state.user.email],
      ['change-password','Password','••••••••'],
      ['change-profile','Profile photo & details',state.user.gender+' · '+state.user.age],
      ['logout','Log out','Return to MemeHub landing']
    ])}
    ${settingsGroup('Privacy & safety',[
      ['blocked-users','Blocked accounts',String(state.blocked.length)+' blocked'],
      ['community-rules','Community rules','18+ and no illegal or explicit harmful content'],
      ['report-center','Report or support','Send a report or request review']
    ])}
    ${settingsGroup('Preferences',[
      ['theme-setting','Appearance',s.lightMode?'Light':'Dark'],
      ['notification-setting','Notifications',s.notifications?'On':'Off'],
      ['chat-setting','Chat requests',s.chatRequests?'Everyone':'Followers'],
      ['motion-setting','Reduced motion',s.reducedMotion?'On':'Off']
    ])}
    ${settingsGroup('App & update',[
      ['install-app','Install MemeHub',installLabel()],
      ['check-update','Check for updates',updateAvailable?'Update ready':'Check now'],
      ['clear-local','Clear local demo data','Remove posts, chats and preferences']
    ])}
    ${settingsGroup('About',[
      ['about-memehub','About MemeHub','Version 1.0 · Demo frontend'],
      ['terms','Terms of Service','Community and account rules'],
      ['privacy','Privacy Notice','How demo data is stored']
    ])}
  </div></section>`;
}
function settingsGroup(title,items){
  return `<div class="settings-group"><div style="padding:10px 14px;color:var(--muted);font-size12px;font-weight800">${title}</div>${items.map(([id,label,detail])=>`<button class="settings-item" data-setting="${id}"><span>${label}<small>${esc(detail)}</small></span><span class="settings-chevron">›</span></button>`).join('')}</div>`;
}
function installLabel(){return deferredInstall?'Install':'No install prompt available';}

function callTemplate(){
  return `<div class="call-overlay" id="call-overlay"><div class="call-card"><h2 id="call-title">Calling...</h2><video id="call-video" autoplay playsinline muted></video><div class="call-controls"><button class="secondary-btn" id="mute-call">Mic</button><button class="secondary-btn" id="camera-call">Cam</button><button class="call-end" id="end-call">End</button></div></div></div>`;
}

function makeCode(){const code=String(Math.floor(100000+Math.random()*900000));securityCode=code;signupDraft&&(signupDraft.code=code);resetDraft&&(resetDraft.code=code);return code;}
function bindAuth(){
  $$('[data-auth]').forEach(b=>b.addEventListener('click',()=>{
    const action=b.dataset.auth;
    if(action==='login'){$('#app').innerHTML=`<section id="auth-screen" class="screen auth-screen active">${authLanding()}</section>`;bindAuth();}
    if(action==='signup'){$('#app').innerHTML=`<section id="auth-screen" class="screen auth-screen active">${signupTemplate()}</section>`;bindAuth();}
    if(action==='reset'){$('#app').innerHTML=`<section id="auth-screen" class="screen auth-screen active">${resetTemplate()}</section>`;bindAuth();}
    if(action==='prereg'){$('#app').innerHTML=preregTemplate();bindAuth();bindPrereg();}
  }));
  const login=$('#login-submit');if(login)login.addEventListener('click',()=>{
    const id=$('#login-identity').value.trim().toLowerCase(),pass=$('#login-password').value;
    if((id!==state.user.username.toLowerCase()&&id!==state.user.email.toLowerCase())||pass!==state.user.password){$('#login-message').textContent='Email/username or password is incorrect.';return;}
    state.session=true;save();render();
  });
  const signup=$('#signup-submit');if(signup)signup.addEventListener('click',()=>{
    const email=$('#signup-email').value.trim(),pass=$('#signup-password').value,confirm=$('#signup-confirm').value,age=Number($('#signup-age').value),gender=$('#signup-gender').value,terms=$('#signup-terms').checked;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('#signup-message').textContent='Enter a valid email address.';return;}
    if(pass.length<8||pass!==confirm){$('#signup-message').textContent='Use at least 8 characters and matching passwords.';return;}
    if(age<18||age>120){$('#signup-message').textContent='You must be 18 or older to join MemeHub.';return;}
    if(!gender){$('#signup-message').textContent='Choose a gender option.';return;}
    if(!terms){$('#signup-message').textContent='Accept the terms and community rules.';return;}
    signupDraft={email,password:pass,age,gender,code:''};const code=makeCode();
    $('#auth-screen').innerHTML=codeTemplate('Verify your email','For this demo, use the code shown below. API email delivery will replace this screen.','signup');
    bindAuth();bindCode();
  });
  const reset=$('#reset-send');if(reset)reset.addEventListener('click',()=>{
    const id=$('#reset-identity').value.trim().toLowerCase();if(id!==state.user.username.toLowerCase()&&id!==state.user.email.toLowerCase()){$('#reset-message').textContent='No local account found for that email or username.';return;}
    resetDraft={code:''};makeCode();$('#auth-screen').innerHTML=codeTemplate('Reset code','Enter the code sent to your account email.','reset');bindAuth();bindCode();
  });
  bindCode();
}
function bindCode(){
  const resend=$('#code-resend');if(resend)resend.addEventListener('click',()=>{const code=makeCode();const demo=$('#demo-code');if(demo)demo.textContent='Demo code: '+code;toast('A new code was generated. The previous code is no longer valid.')});
  const submit=$('#code-submit');if(submit)submit.addEventListener('click',()=>{
    const target=submit.dataset.target,draft=target==='reset'?resetDraft:signupDraft;
    const input=$('#code-input');
    if(!draft||!input||input.value!==draft.code){const msg=$('#code-message');if(msg)msg.textContent='That code is invalid or expired.';return;}
    if(target==='reset'){$('#auth-screen').innerHTML=newPasswordTemplate();bindAuth();bindResetConfirm();}
    else{$('#auth-screen').innerHTML=usernameTemplate();bindAuth();bindUsername();}
  });
}
function bindResetConfirm(){
  const submit=$('#reset-confirm');if(submit)submit.addEventListener('click',()=>{
    const pass=$('#reset-password').value,confirm=$('#reset-confirm-input').value;
    if(pass.length<8||pass!==confirm){const msg=$('#reset-message');if(msg)msg.textContent='Use at least 8 matching characters.';return;}
    state.user.password=pass;save();$('#app').innerHTML=`<section id="auth-screen" class="screen auth-screen active">${authLanding()}</section>`;bindAuth();toast('Password updated locally.');
  });
}

function bindUsername(){
  const submit=$('#username-submit');if(submit)submit.addEventListener('click',()=>{
    const u=$('#new-username').value.trim().replace(/^@/,'');
    if(u.length<3){$('#username-message').textContent='Use at least 3 characters.';return;}
    if(u.toLowerCase()===state.user.username.toLowerCase()||state.users.some(x=>x.username.toLowerCase()===u.toLowerCase())){$('#username-message').textContent='That username is unavailable.';return;}
    const d=signupDraft;state.user={...state.user,name:u,username:u,email:d.email,password:d.password,age:d.age,gender:d.gender,badges:['Early Access'],joined:state.user.joined+1};state.session=true;signupDraft=null;save();render();toast('Account created locally.');
  });
}

function bindPrereg(){
  $$('[data-auth]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.auth==='login'||b.dataset.auth==='signup'){$('#app').innerHTML=authTemplate();bindAuth();if(b.dataset.auth==='signup'){$('#auth-screen').innerHTML=signupTemplate();bindAuth();}}}));
}

function bindGlobal(){
  bindAuth();
  if(!state.session)return;
  if(state.settings.lightMode)document.body.classList.add('light');
  $$('.nav-btn').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
  $$('.topbar-actions .avatar').forEach(b=>{});
  $('#dm-open')?.addEventListener('click',()=>showView('messages'));
  $('#open-settings')?.addEventListener('click',()=>showView('settings'));
  $('#settings-back')?.addEventListener('click',()=>showView('profile'));
  bindFeed();
  bindSearch();
  bindCreate();
  bindNotifications();
  bindMessages();
  bindProfile();
  bindSettings();
  bindChat();
  bindGroups();
  bindPWA();
  $$('.composer-input,[data-open-composer]').forEach(b=>b.addEventListener('click',()=>showView('create')));
  $$('.grid-post').forEach(b=>b.addEventListener('click',()=>showView('feed')));
}

function showView(view,scroll=true){
  if(!state.session)return;
  activeView=view;
  $$('.main-view').forEach(v=>v.classList.toggle('active',v.dataset.view===view));
  $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  if(view==='chat')activeView='chat';
  if(scroll)window.scrollTo({top:0,behavior:'smooth'});
}

function bindFeed(){
  $$('.like-post').forEach(b=>b.addEventListener('click',()=>{
    const p=state.posts.find(x=>x.id===b.dataset.post);p.liked=!p.liked;p.likes+=p.liked?1:-1;save();render();showView('feed');
  }));
  $$('.comment-post').forEach(b=>b.addEventListener('click',()=>$('#comments-'+b.dataset.post)?.classList.toggle('open')));
  $$('.comment-form').forEach(f=>f.addEventListener('submit',e=>{
    e.preventDefault();const p=state.posts.find(x=>x.id===f.dataset.post),input=$('input',f);if(!p||!input.value.trim())return;p.comments.push({name:state.user.username,text:input.value.trim()});save();render();showView('feed');
  }));
  $$('.share-post').forEach(b=>b.addEventListener('click',()=>{
    const p=state.posts.find(x=>x.id===b.dataset.post);if(navigator.share)navigator.share({title:'MemeHub meme',text:p.caption,url:location.href}).catch(()=>{});else toast('Share link is ready for an API-powered backend.');
  }));
  $$('.report-post').forEach(b=>b.addEventListener('click',()=>brandDialog({title:'Report meme',message:'Choose whether this post contains harmful, illegal or explicit content. This is a local demo report.',icon:'⚑',confirm:'SUBMIT REPORT',cancel:'Cancel',onConfirm:()=>{closeDialog();toast('Report submitted locally.');}})));
  $$('.post-more').forEach(b=>b.addEventListener('click',()=>brandDialog({title:'Post options',message:'Save, hide or block this user.',icon:'•••',confirm:'SAVE POST',cancel:'Cancel',onConfirm:()=>{closeDialog();toast('Post saved locally.');}})));
}

function bindSearch(){
  $('#global-search')?.addEventListener('input',e=>{
    const q=e.target.value.trim().toLowerCase();
    $$('.person-card').forEach(c=>c.classList.toggle('hidden',!c.textContent.toLowerCase().includes(q)));
    $$('.group-card').forEach(c=>c.classList.toggle('hidden',!c.textContent.toLowerCase().includes(q)));
  });
  $$('.follow-user').forEach(b=>b.addEventListener('click',()=>{
    const u=state.users.find(x=>x.username===b.dataset.user);u.following=!u.following;b.textContent=u.following?'Following':'Follow';save();
  }));
  $$('.join-group').forEach(b=>b.addEventListener('click',()=>{
    const g=state.groups.find(x=>x.id===b.dataset.group);g.joined=!g.joined;g.members+=g.joined?1:-1;b.textContent=g.joined?'Joined':'Join';save();
  }));
  $('#create-group')?.addEventListener('click',openCreateGroup);
}
function openCreateGroup(){
  openSheet('Create a group',`<div class="field"><label for="group-name">Group name</label><input id="group-name" placeholder="Meme group name"></div><div class="field"><label for="group-about">About</label><textarea id="group-about" placeholder="Describe the group"></textarea></div><label class="check-row"><input id="group-private" type="checkbox"> Private group</label><button class="primary-btn" id="save-group">CREATE GROUP</button>`);
  $('#save-group').addEventListener('click',()=>{
    const name=$('#group-name').value.trim();if(!name)return toast('Enter a group name.');
    state.groups.unshift({id:'g'+Date.now(),name,icon:'◎',members:1,joined:true,private:$('#group-private').checked});save();closeSheet();render();showView('search');toast('Group created locally.');
  });
}

function bindCreate(){
  $('#post-image')?.addEventListener('change',e=>{
    const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{$('#post-preview').src=reader.result;$('#post-preview').classList.remove('hidden');};reader.readAsDataURL(file);
  });
  $('#publish-post')?.addEventListener('click',()=>{
    const caption=$('#post-caption').value.trim(),file=$('#post-image').files[0];if(!caption&&!file)return toast('Add a caption or photo.');
    const finish=media=>{
      state.posts.unshift({id:'p'+Date.now(),author:state.user.name,username:state.user.username,photo:state.user.photo,group:$('#post-group').value,caption,media:media||'',time:'now',likes:0,comments:[],liked:false,reported:false});save();render();showView('feed');toast('Meme published locally.');
    };
    if(file){window.MemeHubAPI.media.upload(file).then(r=>finish(r.url)).catch(()=>finish(URL.createObjectURL(file)));}else finish('');
  });
}

function bindNotifications(){
  $('#clear-notifications')?.addEventListener('click',()=>{state.notifications.forEach(n=>n.unread=false);save();render();showView('notifications');toast('Notifications marked read.')});
}

function bindMessages(){
  $$('.open-chat').forEach(b=>b.addEventListener('click',()=>{chatId=b.dataset.chat;renderChat();showView('chat')}));
  $('#new-message')?.addEventListener('click',()=>{
    openSheet('New message',`<div class="people-list">${state.users.map(u=>`<button class="person-card" data-start-chat="${esc(u.username)}"><img class="avatar" src="${esc(u.photo)}" alt=""><span class="person-main"><strong>${esc(u.name)}</strong><small>@${esc(u.username)}</small></span></button>`).join('')}</div>`);
    $$('[data-start-chat]').forEach(b=>b.addEventListener('click',()=>{
      const u=state.users.find(x=>x.username===b.dataset.startChat);
      if(!u)return;
      let conversation=state.conversations.find(c=>c.name===u.name);
      if(!conversation){conversation={id:'c'+Date.now(),name:u.name,photo:u.photo,messages:[]};state.conversations.unshift(conversation);save();}
      chatId=conversation.id;closeSheet();render();showView('chat');
    }));
  });
}
function renderChat(){
  const c=state.conversations.find(x=>x.id===chatId)||state.conversations[0];
  const section=$('[data-view="chat"]');if(section)section.outerHTML=chatTemplate();
  bindChat();
}
function bindChat(){
  $('#chat-back')?.addEventListener('click',()=>showView('messages'));
  $('#chat-form')?.addEventListener('submit',async e=>{
    e.preventDefault();const input=$('input',e.currentTarget),text=input.value.trim();if(!text)return;
    const c=state.conversations.find(x=>x.id===chatId)||state.conversations[0];c.messages.push({mine:true,text});
    await window.MemeHubAPI.chat.send({chatId,text});save();renderChat();$('input',c.messages&&$('#chat-form'))?.focus();
  });
  $('#audio-call')?.addEventListener('click',()=>startCall('Audio'));
  $('#video-call')?.addEventListener('click',()=>startCall('Video'));
  $('#end-call')?.addEventListener('click',endCall);
  $('#mute-call')?.addEventListener('click',()=>toast('Microphone toggle is ready for WebRTC.'));
  $('#camera-call')?.addEventListener('click',()=>toast('Camera toggle is ready for WebRTC.'));
  $('#voice-note')?.addEventListener('click',recordVoiceNote);
}
async function recordVoiceNote(){
  if(!navigator.mediaDevices?.getUserMedia)return toast('Voice recording is not supported here.');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});const recorder=new MediaRecorder(stream);const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:'audio/webm'});const c=state.conversations.find(x=>x.id===chatId);c.messages.push({mine:true,text:'🎙 Voice note ('+Math.round(blob.size/1024)+' KB)'});save();renderChat();};recorder.start();toast('Recording started. Tap Send to stop.');
    $('#chat-form')?.addEventListener('submit',()=>recorder.state==='recording'&&recorder.stop(),{once:true});
  }catch{toast('Microphone permission was not granted.')}
}
async function startCall(type){
  $('#call-overlay').classList.add('open');$('#call-title').textContent=type+' call';
  await window.MemeHubAPI.chat.call(type,chatId);
  if(type==='Video'&&navigator.mediaDevices?.getUserMedia){try{const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:true});$('#call-video').srcObject=stream;}catch{toast('Camera permission was not granted.')}}
}
function endCall(){
  $('#call-overlay').classList.remove('open');const video=$('#call-video');if(video.srcObject)video.srcObject.getTracks().forEach(t=>t.stop());video.srcObject=null;
}

function bindProfile(){
  $('#edit-profile')?.addEventListener('click',openProfileEditor);
  $$('.grid-post').forEach(b=>b.addEventListener('click',()=>showView('feed')));
}
function openProfileEditor(){
  openSheet('Edit profile',`${field('edit-name','Display name','text',state.user.name)}${field('edit-bio','Bio','text',state.user.bio)}<div class="field"><label for="edit-photo">Profile photo</label><input id="edit-photo" type="file" accept="image/*"></div><div class="form-row">${field('edit-age','Age','number',state.user.age,'min="18" max="120"')}<div class="field"><label for="edit-gender">Gender</label><select id="edit-gender">${['Woman','Man','Non-binary','Prefer not to say'].map(g=>`<option ${g===state.user.gender?'selected':''}>${g}</option>`).join('')}</select></div></div><button class="primary-btn" id="save-profile">SAVE PROFILE</button>`);
  $('#save-profile').addEventListener('click',()=>{
    const age=Number($('#edit-age').value);if(age<18)return toast('MemeHub is for users 18 and older.');
    state.user.name=$('#edit-name').value.trim()||state.user.name;state.user.bio=$('#edit-bio').value.trim();state.user.age=age;state.user.gender=$('#edit-gender').value;
    const file=$('#edit-photo').files[0];if(file){const r=new FileReader();r.onload=()=>{state.user.photo=r.result;save();closeSheet();render();showView('profile')};r.readAsDataURL(file);}else{save();closeSheet();render();showView('profile')}
  });
}

function bindSettings(){
  $$('[data-setting]').forEach(b=>b.addEventListener('click',()=>handleSetting(b.dataset.setting)));
}
function handleSetting(id){
  if(id==='logout'){state.session=false;save();render();return;}
  if(id==='change-username'||id==='change-email'||id==='change-password'||id==='change-profile'){
    securityTarget=id;openSheet('Security verification',`<p class="landing-copy">Enter a code sent to ${esc(state.user.email)}. For this demo, use the code shown below.</p><div class="demo-code" id="security-code">Demo code: ${makeCode()}</div>${field('security-code-input','Approval code','text','','inputmode="numeric" maxlength="6"')}<button class="primary-btn" id="security-submit">VERIFY</button>`);
    $('#security-submit').addEventListener('click',()=>{if($('#security-code-input').value!==securityCode){closeSheet();brandDialog({title:'Code expired',message:'Generate a fresh code and try again.',icon:'!'});return;}securityVerified(id)});
  }
  if(id==='theme-setting')toggleSetting('lightMode','Appearance changed.');
  if(id==='notification-setting')toggleSetting('notifications','Notification preference changed.');
  if(id==='chat-setting')toggleSetting('chatRequests','Chat request preference changed.');
  if(id==='motion-setting')toggleSetting('reducedMotion','Motion preference changed.');
  if(id==='blocked-users')openBlocked();
  if(id==='community-rules')openSheet('Community rules','<p>No pornographic, illegal, hateful or exploitative content. Users must be 18+. Harmful posts can be reported and accounts can be blocked or removed.</p>');
  if(id==='report-center')openSheet('Support & reports','<div class="field"><label for="support-message">Message</label><textarea id="support-message" placeholder="Describe the issue"></textarea></div><button class="primary-btn" id="support-submit">SEND REPORT</button>');
  if(id==='install-app')installApp();
  if(id==='check-update')checkUpdate();
  if(id==='clear-local')brandDialog({title:'Clear local demo data?',message:'This removes local posts, preferences and accounts from this browser.',icon:'!',confirm:'CLEAR DATA',cancel:'Cancel',onConfirm:()=>{localStorage.removeItem(STORAGE_KEY);location.reload()}});
  if(id==='about-memehub')openSheet('About MemeHub','<p>MemeHub is a photo-first social community inspired by simplified social networking flows.</p>');
  if(id==='terms')openSheet('Terms of Service','<p>MemeHub is intended for adults 18+. Users are responsible for lawful content and must respect others. Harmful content may be reported and removed. API-backed enforcement will use backend moderation and account controls.</p>');
  if(id==='privacy')openSheet('Privacy Notice','<p>In this demo, data stays in your browser using localStorage. Future Firebase integration will require an updated privacy notice and secure account rules.</p>');
}
function securityVerified(id){
  closeSheet();
  if(id==='change-username')openSheet('Change username',`${field('account-username','New username','text',state.user.username)}<button class="primary-btn" id="save-username">SAVE USERNAME</button>`);
  if(id==='change-email')openSheet('Change email',`${field('account-email','New email','email',state.user.email)}<button class="primary-btn" id="save-email">SAVE EMAIL</button>`);
  if(id==='change-password')openSheet('Change password',`${field('account-password','New password','password')}<button class="primary-btn" id="save-password">SAVE PASSWORD</button>`);
  if(id==='change-profile')openProfileEditor();
  $('#save-username')?.addEventListener('click',()=>{const u=$('#account-username').value.trim().replace(/^@/,'');if(u.length<3||state.users.some(x=>x.username.toLowerCase()===u.toLowerCase()))return toast('Username is unavailable.');state.user.username=u;save();closeSheet();render();showView('settings')});
  $('#save-email')?.addEventListener('click',()=>{const e=$('#account-email').value.trim();if(!e.includes('@'))return toast('Enter a valid email.');state.user.email=e;save();closeSheet();render();showView('settings')});
  $('#save-password')?.addEventListener('click',()=>{const p=$('#account-password').value;if(p.length<8)return toast('Use at least 8 characters.');state.user.password=p;save();closeSheet();toast('Password updated locally.')});
  $('#support-submit')?.addEventListener('click',()=>{closeSheet();toast('Report or support request queued for API.')});
}
function toggleSetting(key,message){
  state.settings[key]=!state.settings[key];save();applyTheme();render();showView('settings');toast(message);
}
function openBlocked(){
  openSheet('Blocked accounts',`<p class="landing-copy">${state.blocked.length?'Blocked: '+state.blocked.join(', '):'No accounts blocked.'}</p><div class="people-list">${state.users.map(u=>`<div class="person-card"><span class="person-main"><strong>${esc(u.name)}</strong><small>@${esc(u.username)}</small></span><button class="secondary-btn block-user" data-user="${esc(u.username)}">${state.blocked.includes(u.username)?'Unblock':'Block'}</button></div>`).join('')}</div>`);
  $$('.block-user').forEach(b=>b.addEventListener('click',()=>{const u=b.dataset.user,i=state.blocked.indexOf(u);i>=0?state.blocked.splice(i,1):state.blocked.push(u);save();closeSheet();toast(i>=0?'Account unblocked.':'Account blocked.')}));
}

function openSheet(title,html){
  sheet=$('#sheet');if(!sheet){sheet=document.createElement('div');sheet.id='sheet';sheet.className='modal-sheet';sheet.innerHTML=`<div class="sheet-card"><div class="sheet-head"><h2 id="sheet-title"></h2><button id="sheet-close" aria-label="Close">&times;</button></div><div id="sheet-body"></div></div>`;document.body.append(sheet);sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});}
  $('#sheet-title').textContent=title;$('#sheet-body').innerHTML=html;sheet.classList.add('open');$('#sheet-close')?.addEventListener('click',closeSheet);
}
function closeSheet(){if(sheet)sheet.classList.remove('open')}

function bindGroups(){
  $$('.join-group').forEach(b=>b.addEventListener('click',()=>{const g=state.groups.find(x=>x.id===b.dataset.group);g.joined=!g.joined;g.members+=g.joined?1:-1;save();render();showView('search')}));
}

function bindPWA(){
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
    reg.addEventListener('updatefound',()=>{
      const worker=reg.installing;
      worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)updateAvailable=true;});
    });
  }).catch(()=>{});
}
async function installApp(){
  if(deferredInstall){deferredInstall.prompt();const r=await deferredInstall.userChoice;if(r.outcome==='accepted')toast('MemeHub installation started.');deferredInstall=null;render();showView('settings');}
  else if(window.matchMedia('(display-mode: standalone)').matches)brandDialog({title:'App installed',message:'MemeHub is already running as an installed app.',icon:'✓'});
  else brandDialog({title:'Install unavailable',message:'Use your browser menu and choose Add to Home screen. On Chrome Android, Install app may appear in the menu.',icon:'↓'});
}
async function checkUpdate(){
  if('serviceWorker'in navigator){
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg){toast('No update is available.');return;}
    await reg.update();
    if(reg.waiting||updateAvailable)brandDialog({title:'Update ready',message:'A new MemeHub version is ready. Reload now to finish updating.',icon:'↻',confirm:'UPDATE NOW',onConfirm:()=>location.reload()});else toast('No update is available.');
  }else toast('No update is available.');
}

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;updateSettingsInstallLabel();});
window.addEventListener('appinstalled',()=>{deferredInstall=null;toast('MemeHub installed successfully.')});
function updateSettingsInstallLabel(){const b=$('[data-setting="install-app"]');if(b)b.innerHTML=`<span>Install MemeHub<small>Install</small></span><span class="settings-chevron">›</span>`;}

if('serviceWorker'in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='UPDATE_READY')updateAvailable=true});
}

render();
