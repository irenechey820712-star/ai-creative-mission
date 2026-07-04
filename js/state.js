/* ============================================================
   AI CREATIVE MISSION — v3 shared state layer
   localStorage-backed. Same-origin pages (e.g. GitHub Pages)
   share this data; opening a file directly via file:// may not
   share storage across pages in every browser.
   ============================================================ */
const ACM = (function(){
  const K_AGENT = 'acm_agent';
  const K_PROGRESS = 'acm_progress';
  const K_MISSION = 'acm_mission';
  const K_GALLERY = 'acm_gallery';
  const K_VOTES = 'acm_votes';
  const VOTE_CATEGORIES = ['character','poster','storyboard','video'];
  const LEVELS = ['VISITOR','AGENT','CREATOR','DIRECTOR','AI MASTER'];
  const AVATAR_ICONS = {Teacher:'👩‍🏫',Student:'🧑‍🎓','Tour Guide':'🧭',Scientist:'🧑‍🔬','Story Hero':'🦸','Friendly Robot':'🤖'};

  function readJSON(key, fallback){
    try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch(e){ return fallback; }
  }
  function writeJSON(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){} }

  function getAgent(){
    return readJSON(K_AGENT, {id:null,name:'',country:'Bangladesh',team:'',avatarType:'Teacher',charName:''});
  }
  function setAgent(patch){
    const cur = getAgent();
    const next = Object.assign({}, cur, patch);
    if(!next.id) next.id = genAgentId();
    writeJSON(K_AGENT, next);
    return next;
  }
  function genAgentId(){
    return 'AG-' + String(Math.floor(Math.random()*900)+100);
  }
  function getProgress(){
    return readJSON(K_PROGRESS, {1:false,2:false,3:false,4:false});
  }
  function setMissionDone(n, done){
    const p = getProgress();
    p[n] = (done===undefined) ? true : done;
    writeJSON(K_PROGRESS, p);
    return p;
  }
  function completedCount(){
    const p = getProgress();
    return Object.values(p).filter(Boolean).length;
  }
  function levelName(count){
    return LEVELS[Math.max(0,Math.min(LEVELS.length-1,count))];
  }
  function getMission(){
    return readJSON(K_MISSION, {charType:'Teacher',charName:'',posterTheme:'Tourism',scenes:['','','','',''],videoType:'Travel Video',metaClips:['','','','','','']});
  }
  function setMission(patch){
    const cur = getMission();
    const next = Object.assign({}, cur, patch);
    writeJSON(K_MISSION, next);
    return next;
  }
  function avatarIcon(type){ return AVATAR_ICONS[type] || '🙂'; }
  function resetAll(){
    localStorage.removeItem(K_AGENT);
    localStorage.removeItem(K_PROGRESS);
    localStorage.removeItem(K_MISSION);
  }

  // ---- Gallery + Voting ----
  // Always readable/writable instantly via localStorage (acts as a local
  // cache and as the complete storage layer when Firebase isn't configured).
  // When js/firebase-config.js has FIREBASE_ENABLED=true with real keys,
  // writes also sync to Firebase Realtime Database, and onGalleryChange /
  // onVotesChange attach live listeners so every device sees updates
  // instantly. Until then everything below quietly stays local-only —
  // see js/firebase-config.js for setup steps.
  let fbApp, fbDb, fbStorage;
  const firebaseReady = (function(){
    try{
      if(typeof FIREBASE_ENABLED === 'undefined' || !FIREBASE_ENABLED) return false;
      if(typeof firebase === 'undefined') return false;
      if(!FIREBASE_CONFIG.databaseURL){
        console.info('[ACM] Firebase Realtime Database URL not set yet — staying in local-only mode. See js/firebase-config.js.');
        return false;
      }
      fbApp = firebase.initializeApp(FIREBASE_CONFIG);
      fbDb = firebase.database();
      fbStorage = firebase.storage ? firebase.storage() : null;
      return true;
    }catch(e){
      console.warn('[ACM] Firebase init failed, staying in local-only mode.', e);
      return false;
    }
  })();

  function getGallery(){ return readJSON(K_GALLERY, []); }
  function addToGallery(entry){
    const list = getGallery();
    const item = Object.assign({
      id: 'sub_' + Date.now() + '_' + Math.floor(Math.random()*1000),
      createdAt: Date.now()
    }, entry);
    list.push(item);
    writeJSON(K_GALLERY, list);
    if(firebaseReady){
      fbDb.ref('gallery/'+item.id).set(item).catch(e=>console.warn('[ACM] gallery sync failed', e));
    }
    return item;
  }
  function findGalleryEntryByAgent(agentId){
    return getGallery().find(e => e.agentId === agentId);
  }
  function onGalleryChange(cb){
    if(firebaseReady){
      fbDb.ref('gallery').on('value', snap => {
        const list = Object.values(snap.val() || {});
        writeJSON(K_GALLERY, list);
        cb(list);
      });
    } else {
      cb(getGallery());
    }
  }
  function getVotes(){
    return readJSON(K_VOTES, {character:{}, poster:{}, storyboard:{}, video:{}});
  }
  function castVote(category, submissionId){
    const votes = getVotes();
    if(!votes[category]) votes[category] = {};
    votes[category][submissionId] = (votes[category][submissionId] || 0) + 1;
    writeJSON(K_VOTES, votes);
    if(firebaseReady){
      // a transaction (not a plain set) so concurrent votes from many
      // devices increment correctly instead of clobbering each other
      fbDb.ref('votes/'+category+'/'+submissionId).transaction(cur => (cur||0)+1)
        .catch(e=>console.warn('[ACM] vote sync failed', e));
    }
    return votes;
  }
  function onVotesChange(cb){
    if(firebaseReady){
      fbDb.ref('votes').on('value', snap => {
        const votes = snap.val() || {character:{}, poster:{}, storyboard:{}, video:{}};
        writeJSON(K_VOTES, votes);
        cb(votes);
      });
    } else {
      cb(getVotes());
    }
  }
  function hasVoted(category){
    try{ return localStorage.getItem('acm_voted_'+category) === '1'; }catch(e){ return false; }
  }
  function markVoted(category){
    try{ localStorage.setItem('acm_voted_'+category, '1'); }catch(e){}
  }
  // Uploads a data-URL image to Firebase Storage when configured and
  // returns its public URL; otherwise resolves to the original data URL
  // unchanged so the gallery still works with local-only storage.
  async function uploadImageIfPossible(dataUrl, path){
    if(!firebaseReady || !fbStorage || !dataUrl) return dataUrl;
    const timeout = new Promise((_, reject) => setTimeout(()=>reject(new Error('storage upload timed out')), 7000));
    try{
      const ref = fbStorage.ref().child(path);
      const upload = ref.putString(dataUrl, 'data_url').then(()=> ref.getDownloadURL());
      return await Promise.race([upload, timeout]);
    }catch(e){
      console.warn('[ACM] Firebase Storage upload failed or unavailable, keeping local image', e);
      return dataUrl;
    }
  }

  return { getAgent, setAgent, genAgentId, getProgress, setMissionDone, completedCount,
           levelName, getMission, setMission, avatarIcon, resetAll, LEVELS, AVATAR_ICONS,
           getGallery, addToGallery, findGalleryEntryByAgent, onGalleryChange,
           getVotes, castVote, onVotesChange, hasVoted, markVoted, VOTE_CATEGORIES,
           uploadImageIfPossible, firebaseReady };
})();
