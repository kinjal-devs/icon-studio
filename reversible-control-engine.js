/* Single source of truth for Master Control in browser preview and Android. */
(()=>{
  const STORAGE="iconStudioControlState";
  const defaults={icons:true,widgets:true,notifications:true,wallpapers:true};
  const master=document.getElementById("master");
  const controls=document.getElementById("controls");
  const app=document.querySelector(".app");
  if(!master||!controls||!app)return;

  const native=window.IconStudioNative;
  const nativeReady=!!(native&&typeof native.isAvailable==="function"&&native.isAvailable());
  const base={bg:"#f5f0e9",panel:"#fffdf9",ink:"#4d443d",muted:"#92857a",line:"#e9dfd5",accent:"#b58c7e",soft:"#f1e4dc",sage:"#8da694"};
  let saved={...defaults,master:true};
  let busy=false;

  function readLocal(){
    try{
      const parsed=JSON.parse(localStorage.getItem(STORAGE)||"null");
      if(parsed&&typeof parsed==="object")saved={...saved,...parsed};
    }catch(_){}
  }
  function readNative(){
    if(!nativeReady||typeof native.getControlState!=="function")return false;
    try{
      const parsed=JSON.parse(native.getControlState()||"{}");
      if(parsed&&typeof parsed==="object"){
        saved={...saved,...parsed};
        return true;
      }
    }catch(_){}
    return false;
  }
  readLocal();
  if(nativeReady)readNative();

  function readTheme(){
    try{return JSON.parse(localStorage.getItem("iconStudioTheme")||"null")}catch(_){return null}
  }
  function setVars(theme){
    const values=theme&&["bg","panel","ink","accent","soft"].every(k=>typeof theme[k]==="string")?theme:base;
    Object.entries({...base,...values}).forEach(([key,value])=>document.documentElement.style.setProperty("--"+key,value));
    document.documentElement.style.setProperty("--muted",values.muted||base.muted);
    document.documentElement.style.setProperty("--line",values.line||base.line);
    document.documentElement.style.setProperty("--sage",values.accent||base.sage);
    document.querySelector(".topbar")?.style.setProperty("background",(values.bg||base.bg)+"ed");
  }
  function setFeatureAvailability(id,on){
    const page=document.getElementById(id);
    if(!page)return;
    page.classList.toggle("feature-disabled",!on);
    page.setAttribute("aria-disabled",String(!on));
    let notice=page.querySelector(":scope > .feature-off-notice");
    if(!on&&!notice){
      notice=document.createElement("div");
      notice.className="feature-off-notice";
      notice.setAttribute("role","status");
      notice.textContent="This feature is switched off in Master Control. Turn it back on to use it.";
      page.prepend(notice);
    }else if(on&&notice)notice.remove();
    page.querySelectorAll("input,select,textarea,button").forEach(control=>{
      if(!on){
        if(!control.disabled)control.dataset.masterDisabled="true";
        control.disabled=true;
      }else if(control.dataset.masterDisabled==="true"){
        control.disabled=false;
        delete control.dataset.masterDisabled;
      }
    });
  }
  function persist(){
    try{localStorage.setItem(STORAGE,JSON.stringify(saved))}
    catch(_){setStatus("Could not save controls. Browser storage may be full.")}
  }
  function setStatus(message){
    const note=document.querySelector(".home-master small");
    if(note)note.textContent=message;
  }
  function syncNative(){
    if(!nativeReady)return;
    try{
      native.setMasterEnabled(!!saved.master);
      Object.keys(defaults).forEach(id=>native.setFeatureEnabled(id,!!saved[id]));
    }catch(_){setStatus("Settings saved in Icon Studio, but Android could not sync them.")}
  }
  function apply(){
    const enabled=saved.master===true;
    busy=true;
    master.checked=enabled;
    document.querySelectorAll(".feature-switch").forEach(el=>{
      el.checked=!!saved[el.dataset.id];
    });
    busy=false;

    const count=enabled?Object.keys(defaults).filter(k=>saved[k]).length:0;
    const countNode=document.getElementById("activeCount");
    if(countNode)countNode.textContent=count;

    Object.keys(defaults).forEach(id=>setFeatureAvailability(id,enabled&&!!saved[id]));
    if(enabled){
      setVars(readTheme());
      setStatus("Master Control is ON · your selected settings are active.");
    }else{
      setVars(base);
      setStatus("Master Control is OFF · Icon Studio's original appearance is restored.");
      app.style.backgroundImage="";
      app.style.backgroundColor="";
      app.style.backgroundSize="";
      app.style.backgroundPosition="";
    }
    document.body.classList.toggle("icon-studio-master-off",!enabled);
    persist();
    syncNative();
  }

  master.addEventListener("change",()=>{
    saved.master=master.checked;
    apply();
  });
  controls.addEventListener("change",event=>{
    const control=event.target.closest(".feature-switch");
    if(!control||busy)return;
    saved[control.dataset.id]=control.checked;
    apply();
  });
  window.addEventListener("storage",event=>{
    if(event.key===STORAGE||event.key==="iconStudioTheme"){
      if(event.key===STORAGE){
        try{saved={...saved,...JSON.parse(event.newValue||"{}")}}catch(_){}
      }
      apply();
    }
  });
  document.getElementById("saveTheme")?.addEventListener("click",()=>{
    if(saved.master){setVars(readTheme());setStatus("Theme saved and active in Icon Studio.")}
  });
  document.getElementById("resetTheme")?.addEventListener("click",()=>{
    if(saved.master)setVars(null);
  });
  apply();
})();
