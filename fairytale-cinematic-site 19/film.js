(() => {
  const DURATION = 39.732188;
  const HEART_INTRO_SECONDS = 3.5;
  const cues = [
    { at: 0.000, scene: 'scenes/tanvir-solo.html', lyric: 'Years ago, when I was younger,' },
    { at: 4.860, scene: 'scenes/her-solo.html', lyric: 'I kinda liked a girl I knew.' },
    { at: 10.220, scene: 'scenes/couple-selfie.html', lyric: 'She was mine, and we were sweethearts.' },
    { at: 15.190, scene: 'scenes/holding-hands.html', lyric: 'That was then, but then it’s true.' },
    { at: 19.990, scene: 'scenes/embrace.html', lyric: 'I’m in love with a fairy tale, even though it hurts.' },
    { at: 29.650, scene: 'scenes/birthday.html', lyric: '’Cause I don’t care if I lose my mind.' },
    { at: 34.270, scene: 'scenes/night-selfie.html', lyric: 'I’ve already called.' },
    { at: 37.000, scene: 'scenes/scenic-viewpoint.html', lyric: 'Fi duniya wal aakhirah' }
  ];
  const $ = id => document.getElementById(id);
  const opening=$('opening'), startBtn=$('start'), loginForm=$('loginForm');
  const usernameInput=$('username'), passwordInput=$('password'), loginError=$('loginError');
  const stage=$('stage'), music=$('music'), heart=$('heartScene');
  const frames=[$('sceneFrame'),$('sceneFrameB')].filter(Boolean);
  const landingArt=$('landingArt'), lyricOverlay=$('lyricOverlay'), lyricLine=$('lyricLine'), endCard=$('endCard');
  let started=false, ended=false, lastScene='heart', lastLyric=null, activeFrame=null, raf=0, introTimer=0, songStartTimer=0;
  const sceneDocuments=new Map();
  let sceneWarmup=null, firstSceneReady=false;

  function cueAt(t){let found=cues[0];for(const cue of cues){if(t>=cue.at)found=cue;else break;}return found;}
  function frameFor(file){return frames.find(f=>f.dataset.file===file&&f.dataset.ready==='true');}
  function spareFrame(){return frames.find(f=>f!==activeFrame);}
  function updateLyrics(text){
    if(text===lastLyric)return;
    lastLyric=text;lyricOverlay.classList.toggle('show',Boolean(text));
    lyricLine.classList.remove('enter');
    if(text){lyricLine.textContent=text;}
  }
  function loadScene(file,frame){
    if(!file||file==='heart'||!frame)return;
    if(frame.dataset.file===file&&(frame.dataset.ready==='true'||frame.dataset.ready==='loading'))return;
    frame.dataset.file=file;frame.dataset.ready='loading';
    frame.onload=()=>{
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        frame.dataset.ready='true';
        if(file===cues[0].scene){firstSceneReady=true;if(!started&&sceneWarmup&&startBtn.dataset.warmed==='true')startBtn.disabled=false;}
        if(started&&!ended&&cueAt(music.currentTime).scene===file&&file!==lastScene)activateScene(file);
      }));
    };
    frame.onerror=()=>{frame.dataset.ready='error';console.error('Scene failed to load:',file,frame.src);};
    const cached=sceneDocuments.get(file);
    frame.src=cached||new URL('./'+file,document.baseURI).href;
  }
  function warmNext(file){
    // Find the next distinct scene from the active audio cue. Keep one iframe
    // rendering ahead so the scene is ready before its lyric timestamp.
    let cueIndex=0;
    const t=Number.isFinite(music.currentTime)?music.currentTime:0;
    for(let i=0;i<cues.length;i++){
      if(t>=cues[i].at)cueIndex=i;
      else break;
    }
    let next=null;
    for(let i=cueIndex+1;i<cues.length;i++){
      if(cues[i].scene!==file){next=cues[i].scene;break;}
    }
    if(!next||next==='heart'||frameFor(next)||frames.some(f=>f.dataset.file===next&&f.dataset.ready==='loading'))return;
    const target=spareFrame();
    if(target)loadScene(next,target);
  }
  function warmUpcoming(t){
    // Also check on every audio-clock tick. This is a safety net if an iframe
    // load event or a previous transition was delayed: the next scene is
    // requested at least 2.5 seconds before its cue whenever possible.
    const upcoming=cues.find(c=>c.at>t&&c.at-t<=2.5&&c.scene!==lastScene);
    if(!upcoming||frameFor(upcoming.scene)||frames.some(f=>f.dataset.file===upcoming.scene&&f.dataset.ready==='loading'))return;
    const target=spareFrame();
    if(target)loadScene(upcoming.scene,target);
  }
  function activateScene(file){
    if(file==='heart'){
      lastScene='heart';frames.forEach(f=>f.classList.remove('visible','leaving'));
      activeFrame=null;heart.classList.add('show');return true;
    }
    const next=frameFor(file);if(!next)return false;
    heart.classList.remove('show');
    const previous=activeFrame;
    next.classList.remove('leaving');next.classList.add('visible');
    if(previous&&previous!==next){
      previous.classList.remove('visible');previous.classList.add('leaving');
      window.setTimeout(()=>previous.classList.remove('leaving'),650);
    }
    activeFrame=next;lastScene=file;warmNext(file);return true;
  }
  function tick(){
    if(!started||ended)return;
    const t=music.currentTime,cue=cueAt(t);
    warmUpcoming(t);
    if(cue.scene!==lastScene&&frameFor(cue.scene))activateScene(cue.scene);
    updateLyrics(cue.lyric);
    const outro=t>=DURATION-1.35;
    frames.forEach(f=>f.classList.toggle('outro',outro&&f===activeFrame));
    lyricOverlay.classList.toggle('outro',outro);
    raf=requestAnimationFrame(tick);
  }
  function beginSong(){
    if(!started||ended)return;
    // The heartbeat is finished before the soundtrack is even allowed to run.
    // Keep the heart fade separate from the song clock; no story scene or lyric
    // is activated until the audio element actually starts playing at 0:00.
    heart.classList.add('resting');
    heart.classList.remove('show');
    songStartTimer=window.setTimeout(async()=>{
      if(!started||ended)return;
      try{
        music.pause();
        music.currentTime=0;
        music.playbackRate=1;
        music.muted=false;
        await music.play();
        if(!started||ended){music.pause();return;}
        // Start the visual timeline only after play() has successfully begun.
        lastScene='heart';
        raf=requestAnimationFrame(tick);
      }catch(err){
        console.error('Soundtrack could not start after the heartbeat:',err);
        started=false;
        music.pause();music.currentTime=0;music.muted=true;
        opening.classList.remove('dismiss');
        stage.classList.remove('playing');stage.setAttribute('aria-hidden','true');
        heart.classList.remove('show','resting');
        startBtn.disabled=false;
        loginError.textContent='Please tap Unlock again to allow the soundtrack to start.';
      }
    },380);
  }

  startBtn.disabled=true;
  music.muted=true;music.preload='auto';music.playbackRate=1;music.defaultPlaybackRate=1;
  // Download every self-contained scene before Unlock. Each document is then
  // served to its iframe from a Blob URL, avoiding network/parse delays at cue time.
  const sceneFiles=[...new Set(cues.map(c=>c.scene).filter(f=>f!=='heart'))];
  sceneWarmup=Promise.all(sceneFiles.map(async file=>{
    const response=await fetch(new URL('./'+file,document.baseURI),{cache:'force-cache'});
    if(!response.ok)throw new Error('Could not preload '+file);
    const html=await response.text();
    const blob=new Blob([html],{type:'text/html'});
    sceneDocuments.set(file,URL.createObjectURL(blob));
  })).then(()=>{
    startBtn.dataset.warmed='true';
    if(firstSceneReady&&!started)startBtn.disabled=false;
  }).catch(err=>{
    console.error('Scene preload failed; falling back to normal scene loading.',err);
    startBtn.dataset.warmed='true';
    if(firstSceneReady&&!started)startBtn.disabled=false;
  });
  loadScene(cues[0].scene,frames[0]);
  landingArt.src=new URL('./scenes/scenic-viewpoint.html',document.baseURI).href;

  loginForm.addEventListener('submit',async event=>{
    event.preventDefault();if(started)return;
    if(usernameInput.value!=='Hlw!'||passwordInput.value!=='15/11/2025'){
      loginError.textContent='Those details don’t open this story. Please try again.';
      passwordInput.value='';passwordInput.focus();return;
    }
    if(startBtn.disabled){loginError.textContent='Preparing the scenes for a perfectly timed story—please wait a moment.';return;}
    loginError.textContent='';started=true;ended=false;startBtn.disabled=true;
    opening.classList.add('dismiss');stage.classList.add('playing');stage.setAttribute('aria-hidden','false');
    landingArt.classList.add('depart');activateScene('heart');
    try{
      // Prime Safari's media permission during the Unlock gesture, but pause
      // immediately at 0:00. The soundtrack must not advance during the heart.
      music.pause();music.currentTime=0;music.muted=true;
      await music.play();
      music.pause();music.currentTime=0;music.muted=true;
      introTimer=window.setTimeout(beginSong,HEART_INTRO_SECONDS*1000);
    }catch(err){
      started=false;music.pause();music.currentTime=0;music.muted=true;
      opening.classList.remove('dismiss');stage.classList.remove('playing');stage.setAttribute('aria-hidden','true');
      startBtn.disabled=false;loginError.textContent='Please tap Unlock again to allow audio playback.';
      console.error('Audio permission could not be prepared:',err);
    }
  });

  const rewatch=$('rewatch');
  if(rewatch)rewatch.addEventListener('click',()=>{
    clearTimeout(introTimer);clearTimeout(songStartTimer);cancelAnimationFrame(raf);
    music.pause();music.currentTime=0;music.muted=true;
    started=false;ended=false;lastScene='heart';lastLyric=null;activeFrame=null;
    updateLyrics('');endCard.classList.remove('show');
    frames.forEach(f=>f.classList.remove('visible','leaving','outro'));
    heart.classList.remove('show','resting');stage.classList.remove('playing');stage.setAttribute('aria-hidden','true');
    landingArt.classList.remove('depart');opening.classList.remove('dismiss');
    // Keep the preloaded scene documents for replay. If the first iframe was
    // discarded by the browser, reload it and only then re-enable Unlock.
    const firstFile=cues[0].scene;
    const readyFirst=frameFor(firstFile);
    if(readyFirst){
      startBtn.disabled=false;
    }else{
      startBtn.disabled=true;
      const target=frames[0];
      if(target){
        target.dataset.ready='';
        target.dataset.file='';
        loadScene(firstFile,target);
        const waitForFirst=()=>{
          if(frameFor(firstFile)){startBtn.disabled=false;return;}
          window.setTimeout(waitForFirst,80);
        };
        waitForFirst();
      }
    }
    loginForm.reset();loginError.textContent='';
  });
  music.addEventListener('ended',()=>{
    ended=true;cancelAnimationFrame(raf);updateLyrics('');lyricOverlay.classList.remove('show');
    endCard.classList.add('show');heart.classList.remove('show');
    frames.forEach(f=>f.classList.remove('visible','leaving'));
  });
})();
