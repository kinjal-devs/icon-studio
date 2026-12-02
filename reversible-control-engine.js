/* Reversible master customization controller.
   Scope: this browser prototype only. Android launcher/system changes require native Android integration. */
(()=>{
  const STORAGE="iconStudioControlState";
  const defaults={icons:true,widgets:true,notifications:true,wallpapers:true};
  const ids={icons:"icons",widgets:"widgets",notifications:"notifications",wallpapers:"wallpapers"};
  const root=document.documentElement,app=document.querySelector(".app");
  const master=document.getElementById("master"),controls=document.getElementById("controls");
  if(!master||!controls||!app)return;

  const base={bg:"#f5f0e9",panel:"#fffdf9",ink:"#4d443d",muted:"#92857a",line:"#e9dfd5",accent:"#b58c7e",soft:"#f1e4dc",sage:"#8da694"};
  let saved={...defaults,master:true};
  try{const parsed=JSON.parse(localStorage.getItem(STORAGE)||"null");if(parsed)saved={...saved,...parsed}}catch(_){}
  let busy=false;

  function readTheme(){try{return JSON.parse(localStorage.getItem("iconStudioTheme")||"null")}catch(_){return null}}
  function setVars(theme){
    const values=theme&&["bg","panel","ink","accent","soft"].every(k=>typeof theme[k]==="string")?theme:base;
    Object.entries({...base,...values}).forEach(([key,value])=>root.style.setProperty("--"+key,value));
    root.style.setProperty("--muted",values.muted||base.muted);
    root.style.setProperty("--line",values.line||base.line);
    root.style.setProperty("--sage",values.accent||base.sage);
    document.querySelector(".topbar")?.style.setProperty("background",(values.bg||base.bg)+"ed");
  }
  function setFeatureAvailability(id,on){
    const page=document.getElementById(ids[id]);
    if(!page)return;
    page.classList.toggle("feature-disabled",!on);
    page.setAttribute("aria-disabled",String(!on));
    let notice=page.querySelector(":scope > .feature-off-notice");
    if(!on&&!notice){
      notice=document.createElement("div");notice.className="feature-off-notice";notice.setAttribute("role","status");
      notice.textContent="This feature is switched off in your Master Control. Turn it back on to use it.";
      page.prepend(notice);
    }else if(on&&notice)notice.remove();
    page.querySelectorAll("input,select,textarea,button").forEach(control=>{
      if(control.id==="master")return;
      if(!on){if(!control.disabled)control.dataset.masterDisabled="";control.disabled=true}
      else if(control.hasAttribute("data-master-disabled")){control.disabled=false;control.removeAttribute("data-master-disabled")}
    });
  }
  function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(saved))}catch(_){setStatus("Could not save controls. Browser storage may be full.")}}
  function setStatus(message){
    const note=document.querySelector("#home .master small");
    if(note)note.textContent=message;
  }
  function apply(){
    const enabled=saved.master===true;
    busy=true;
    master.checked=enabled;
    document.querySelectorAll(".feature-switch").forEach(el=>{el.checked=!!saved[el.dataset.id]});
    busy=false;
    document.getElementById("activeCount").textContent=enabled?Object.keys(defaults).filter(k=>saved[k]).length:0;
    Object.keys(defaults).forEach(id=>setFeatureAvailability(id,enabled&&!!saved[id]));
    if(enabled){
      setVars(readTheme());
      setStatus("Master control is ON · your selected studio theme is active.");
    }else{
      setVars(base);
      setStatus("Master control is OFF · Icon Studio's original appearance is restored.");
      app.style.backgroundImage="";
      app.style.backgroundColor="";
      app.style.backgroundSize="";
      app.style.backgroundPosition="";
    }
    document.body.classList.toggle("icon-studio-master-off",!enabled);
    persist();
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
    if(event.key===STORAGE||event.key==="iconStudioTheme") {
      try{if(event.key===STORAGE)saved={...saved,...JSON.parse(event.newValue||"{}")}}catch(_){}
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
