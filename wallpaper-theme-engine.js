/* Wallpaper-led theme engine: extracts colours and generates matching app icons. */
(()=> {
  "use strict";
  const $=id=>document.getElementById(id);
  const wallpaperPicker=$("wallpaperPicker");
  const wallpaperPreview=$("wallpaperPreview");
  const status=$("wallpaperStatus");
  const iconPage=$("icons");
  if(!wallpaperPicker||!iconPage)return;
  const wallpaperUploadButton=$("wallpaperUploadButton");
  if(wallpaperUploadButton){wallpaperUploadButton.addEventListener("click",()=>{wallpaperPicker.value="";wallpaperPicker.click();});}

  const appNames=[
    ["Camera","camera"],["Gallery","gallery"],["Phone","phone"],["Messages","messages"],
    ["Settings","settings"],["Calendar","calendar"],["Music","music"],["Maps","maps"]
  ];
  const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||fallback}catch(_){return fallback}};
  const safeWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}};
  let currentPhoto="",currentName="",currentPalette=[];

  const section=document.createElement("div");
  section.className="panel auto-icon-panel";
  section.id="wallpaperGeneratedIcons";
  section.innerHTML='<div class="auto-icon-heading"><div><h2>Icons made for your wallpaper</h2><p>Matching colours, familiar app symbols.</p></div><span aria-hidden="true">✿</span></div><div id="autoIconGrid" class="auto-icon-grid"><div class="auto-icon-empty">Upload a wallpaper first. Your matching icons will appear here automatically.</div></div><p class="hint" id="autoIconStatus" role="status">Your wallpaper creates the palette for this set.</p>';
  iconPage.insertBefore(section,$("advancedEditor"));

  const wallpaperCard=wallpaperPicker.closest(".panel");
  if(wallpaperCard){
    const palettePanel=document.createElement("div");
    palettePanel.className="wallpaper-palette-card";
    palettePanel.id="wallpaperPaletteCard";
    palettePanel.innerHTML='<div class="palette-title">Your wallpaper palette</div><p class="palette-description">Icon Studio finds the main colours in your picture and uses them for your icons and widgets.</p><div class="wallpaper-palette-swatches" id="wallpaperPaletteSwatches"><span class="palette-empty">Your colours will appear here.</span></div>';
    const preview=wallpaperCard.querySelector("#wallpaperPreview");
    preview?.insertAdjacentElement("afterend",palettePanel);
  }

  function compress(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onerror=reject;
      reader.onload=()=>{
        const img=new Image();
        img.onerror=reject;
        img.onload=()=>{
          const scale=Math.min(1,1000/Math.max(img.width,img.height));
          const canvas=document.createElement("canvas");
          canvas.width=Math.max(1,Math.round(img.width*scale));
          canvas.height=Math.max(1,Math.round(img.height*scale));
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL("image/jpeg",.76));
        };
        img.src=reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function rgbToHex(r,g,b){return "#"+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");}
  function hexToRgb(hex){return{r:parseInt(hex.slice(1,3),16),g:parseInt(hex.slice(3,5),16),b:parseInt(hex.slice(5,7),16)};}
  function extractPalette(dataUrl){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onerror=reject;
      img.onload=()=>{
        const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
        const scale=Math.min(1,120/Math.max(img.width,img.height));
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const data=ctx.getImageData(0,0,canvas.width,canvas.height).data,bins=new Map();
        for(let i=0;i<data.length;i+=16){
          if(data[i+3]<180)continue;
          const r=Math.round(data[i]/24)*24,g=Math.round(data[i+1]/24)*24,b=Math.round(data[i+2]/24)*24;
          const key=rgbToHex(r,g,b);bins.set(key,(bins.get(key)||0)+1);
        }
        const ranked=[...bins.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
        const chosen=[];
        for(const colour of ranked){
          const c=hexToRgb(colour);
          if(chosen.every(other=>{const o=hexToRgb(other);return Math.hypot(c.r-o.r,c.g-o.g,c.b-o.b)>42})){
            chosen.push(colour);if(chosen.length===5)break;
          }
        }
        resolve(chosen.length?chosen:["#a87991","#d6b4c5","#ead9df","#b5c5b6","#f2e8df"]);
      };
      img.src=dataUrl;
    });
  }
  function luminance(hex){const c=hexToRgb(hex);return(.2126*c.r+.7152*c.g+.0722*c.b)/255;}
  function mix(a,b,t){const x=hexToRgb(a),y=hexToRgb(b);return rgbToHex(x.r+(y.r-x.r)*t,x.g+(y.g-x.g)*t,x.b+(y.b-x.b)*t);}
  function drawIcon(kind,palette){
    const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
    const c=canvas.getContext("2d"),a=palette[0],b=palette[1]||mix(a,"#ffffff",.35);
    const gradient=c.createLinearGradient(0,0,256,256);gradient.addColorStop(0,a);gradient.addColorStop(1,b);
    c.fillStyle=gradient;c.beginPath();c.roundRect(0,0,256,256,58);c.fill();
    c.save();c.translate(128,128);c.strokeStyle=luminance(a)<.42?"#fffafc":"#fff";c.fillStyle=c.strokeStyle;c.lineWidth=13;c.lineCap="round";c.lineJoin="round";
    if(kind==="camera"){
      c.beginPath();c.roundRect(-76,-51,152,111,24);c.stroke();c.beginPath();c.arc(0,4,34,0,Math.PI*2);c.stroke();c.beginPath();c.arc(51,-30,7,0,Math.PI*2);c.fill();
    }else if(kind==="gallery"){
      c.beginPath();c.roundRect(-78,-67,156,134,20);c.stroke();c.beginPath();c.arc(39,-30,11,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(-58,43);c.lineTo(-12,-7);c.lineTo(15,19);c.lineTo(38,-3);c.lineTo(61,43);c.stroke();
    }else if(kind==="phone"){
      c.beginPath();c.roundRect(-49,-83,98,166,23);c.stroke();c.beginPath();c.moveTo(-17,-59);c.lineTo(17,-59);c.moveTo(-9,61);c.lineTo(9,61);c.stroke();
    }else if(kind==="messages"){
      c.beginPath();c.roundRect(-78,-59,156,112,25);c.stroke();c.beginPath();c.moveTo(-38,53);c.lineTo(-58,78);c.lineTo(-4,53);c.stroke();[-32,0,32].forEach(x=>{c.beginPath();c.arc(x,-3,6,0,Math.PI*2);c.fill()});
    }else if(kind==="settings"){
      c.font="126px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("⚙",0,5);
    }else if(kind==="calendar"){
      c.beginPath();c.roundRect(-70,-65,140,130,19);c.stroke();c.beginPath();c.moveTo(-70,-24);c.lineTo(70,-24);c.moveTo(-35,-82);c.lineTo(-35,-49);c.moveTo(35,-82);c.lineTo(35,-49);c.stroke();[-30,0,30].forEach(x=>[-2,30].forEach(y=>{c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()}));
    }else if(kind==="music"){
      c.lineWidth=16;c.beginPath();c.moveTo(26,-64);c.lineTo(26,36);c.lineTo(-43,49);c.stroke();c.beginPath();c.ellipse(-54,52,20,13,-.25,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(15,38,20,13,-.25,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(26,-64);c.lineTo(65,-53);c.stroke();
    }else if(kind==="maps"){
      c.beginPath();c.moveTo(0,75);c.bezierCurveTo(-12,45,-65,-4,-65,-35);c.arc(0,-35,65,Math.PI,0,true);c.bezierCurveTo(65,-4,12,45,0,75);c.stroke();c.beginPath();c.arc(0,-35,19,0,Math.PI*2);c.stroke();
    }
    c.restore();
    return canvas.toDataURL("image/png");
  }
  function showPalette(palette){
    ["wallpaperPaletteSwatches","themeWallpaperSwatches"].forEach(id=>{const host=$(id);if(!host)return;host.replaceChildren();palette.forEach(colour=>{const chip=document.createElement("span");chip.className="wallpaper-palette-chip";chip.style.background=colour;chip.title=colour.toUpperCase();chip.setAttribute("aria-label",colour);host.append(chip)});});
  }
  function showIcons(palette){
    const host=$("autoIconGrid");if(!host)return;
    const items=appNames.map(([name,kind])=>({name,kind,image:drawIcon(kind,palette)}));
    safeWrite("iconStudioAutoIcons",items);
    host.replaceChildren();
    items.forEach(item=>{
      const card=document.createElement("div");card.className="auto-icon-item";
      const art=document.createElement("div");art.className="auto-icon-art";
      const img=document.createElement("img");img.src=item.image;img.alt=item.name+" icon";art.append(img);
      const label=document.createElement("strong");label.textContent=item.name;
      card.addEventListener("click",()=>{window.IconStudioSelectedIcon=item.image;host.querySelectorAll(".auto-icon-item").forEach(node=>node.classList.toggle("selected",node===card));const msg=$("autoIconStatus");if(msg)msg.textContent=item.name+" icon selected. You can save it or create a launcher shortcut in the installed Android app."});
      const exportButton=document.createElement("button");exportButton.type="button";exportButton.textContent="Save PNG";
      exportButton.addEventListener("click",()=>{const a=document.createElement("a");a.href=item.image;a.download="icon-studio-"+item.name.toLowerCase()+".png";a.click()});
      card.append(art,label,exportButton);host.append(card);
    });
    const msg=$("autoIconStatus");if(msg)msg.textContent="8 matching icons generated from your wallpaper. Save any icon as a PNG.";
  }
  function applyPalette(palette){
    currentPalette=palette;safeWrite("iconStudioWallpaperPalette",palette);
    showPalette(palette);showIcons(palette);
    const primary=palette[0],secondary=palette[1]||mix(primary,"#ffffff",.3);
    const widgetColour=$("widgetCustomColour"),widget=$("widgetPreview");
    if(widgetColour){widgetColour.value=primary;widgetColour.dataset.active="yes";widgetColour.dispatchEvent(new Event("input",{bubbles:true}));}
    if(widget){widget.style.background="linear-gradient(135deg,"+primary+","+secondary+")";widget.style.color=luminance(primary)<.48?"#fff":"#514650";}
    const note=$("widgetStatus");if(note)note.textContent="Widget colours now match your wallpaper.";
    const notificationColour=$("notificationColour");if(notificationColour){notificationColour.value=primary;notificationColour.dispatchEvent(new Event("input",{bubbles:true}));}
    const themeStatus=$("themeStatus");if(themeStatus)themeStatus.textContent="Your wallpaper palette is ready and applied to matching icons and widgets.";
  }
  async function processPhoto(file){
    if(!file||!file.type.startsWith("image/"))return;
    if(file.size>18*1024*1024){if(status)status.textContent="Choose an image under 18 MB.";return;}
    try{
      if(status)status.textContent="Reading your wallpaper and finding its colours…";
      currentPhoto=await compress(file);currentName=file.name||"My wallpaper";
      const palette=await extractPalette(currentPhoto);
      safeWrite("iconStudioWallpaper",{selected:"custom",photo:currentPhoto,filename:currentName});
      if(wallpaperPreview){wallpaperPreview.style.backgroundImage='url("'+currentPhoto+'")';}
      applyPalette(palette);
      if(status)status.textContent="Wallpaper ready. Your matching icons and widget colours have been created.";
    }catch(_){if(status)status.textContent="Couldn't analyse this picture. Please choose another image.";}
  }
  wallpaperPicker.addEventListener("change",()=>{const file=wallpaperPicker.files&&wallpaperPicker.files[0];if(file)processPhoto(file)});
  function restoreSaved(){
    const saved=safeRead("iconStudioWallpaper",null),palette=safeRead("iconStudioWallpaperPalette",null);
    if(saved&&saved.photo){currentPhoto=saved.photo;currentName=saved.filename||"Saved wallpaper";if(wallpaperPreview)wallpaperPreview.style.backgroundImage='url("'+currentPhoto+'")';}
    if(Array.isArray(palette)&&palette.length){applyPalette(palette);if(status)status.textContent="Your saved wallpaper palette is ready.";}else if(saved&&saved.photo){extractPalette(saved.photo).then(applyPalette).then(()=>{if(status)status.textContent="Your saved wallpaper palette is ready."}).catch(()=>{});}
  }
  restoreSaved();

  // Keep the widget creator intentionally small: photo, note and clock only.
  const widgetType=$("widgetType");
  if(widgetType){
    const allowed=new Set(["photo","note","clock"]);
    Array.from(widgetType.options).forEach(option=>{if(!allowed.has(option.value))option.remove()});
    if(!allowed.has(widgetType.value))widgetType.value="note";
    widgetType.dispatchEvent(new Event("change",{bubbles:true}));
  }
  const themePanel=document.querySelector("#themes .panel");
  if(themePanel&&!$("themeWallpaperPalette")){const themePalette=document.createElement("div");themePalette.id="themeWallpaperPalette";themePalette.className="theme-wallpaper-palette";themePalette.innerHTML='<strong>Palette from your wallpaper</strong><div id="themeWallpaperSwatches" class="wallpaper-palette-swatches"><span class="palette-empty">Upload a wallpaper to begin.</span></div>';themePanel.insertBefore(themePalette,themePanel.firstChild);}
  const wallpaperTitle=document.querySelector("#wallpapers .panel h2");
  if(wallpaperTitle)wallpaperTitle.textContent="Add your favourite wallpaper";
  const uploadLabel=document.querySelector('label[for="wallpaperPicker"]');
  if(uploadLabel)uploadLabel.textContent="＋ Upload wallpaper from your gallery";
  const saveWallpaper=$("saveWallpaper");if(saveWallpaper)saveWallpaper.textContent="Save wallpaper";
  const iconIntro=document.querySelector("#icons .page-sub");if(iconIntro)iconIntro.textContent="Your icons are created automatically from your wallpaper.";
  const widgetIntro=document.querySelector("#widgets .page-sub");if(widgetIntro)widgetIntro.textContent="A few useful widgets, styled to match your wallpaper.";
  const widgetTitle=document.querySelector("#widgetStudio h2");if(widgetTitle)widgetTitle.textContent="Make a matching widget";
  const notifIntro=document.querySelector("#notifications .page-sub");if(notifIntro)notifIntro.textContent="A simple notification look that follows your theme.";

  // Personal image add-ons: use any gallery image for an individual icon or widget.
  function imageTools(){
    const iconHost=document.createElement("div");
    iconHost.className="panel personal-image-panel";
    iconHost.id="personalIconImagePanel";
    iconHost.innerHTML='<h2>Use your own picture</h2><p class="sub">Choose any saved Pinterest or gallery image for an individual app icon.</p><label class="field-label" for="personalIconApp">App shortcut</label><select class="select" id="personalIconApp"><option>Camera</option><option>Gallery</option><option>Phone</option><option>Messages</option><option>Settings</option><option>Calendar</option><option>Music</option><option>Maps</option><option>Custom app</option></select><label class="upload-pill personal-image-upload" for="personalIconPicker">＋ Choose a picture</label><input class="hidden" type="file" id="personalIconPicker" accept="image/*"><div class="personal-image-preview"><img id="personalIconPreview" alt="Your custom icon preview" class="hidden"><span id="personalIconEmpty">Your picture will appear here</span></div><button class="primary" id="usePersonalIcon" type="button" disabled>Use as selected icon</button><button class="secondary" id="savePersonalIcon" type="button" disabled>Save icon design</button><p class="hint" id="personalIconStatus" role="status">Your original image is kept separate from the wallpaper theme.</p><div id="personalIconSaved" class="personal-saved-grid"></div>';
    const auto=$("wallpaperGeneratedIcons");
    if(auto)auto.after(iconHost);else iconPage.insertBefore(iconHost,$("advancedEditor"));
    const widgetHost=document.createElement("div");
    widgetHost.className="panel personal-image-panel";
    widgetHost.id="personalWidgetImagePanel";
    widgetHost.innerHTML='<h2>Use your own picture in a widget</h2><p class="sub">Give a photo widget its own Pinterest or gallery image.</p><label class="upload-pill personal-image-upload" for="personalWidgetPicker">＋ Choose widget picture</label><input class="hidden" type="file" id="personalWidgetPicker" accept="image/*"><div class="personal-widget-preview" id="personalWidgetPreview"><span>Your widget picture preview</span></div><button class="primary" id="savePersonalWidget" type="button" disabled>Save photo widget</button><button class="secondary" id="addPersonalWidget" type="button" disabled>Add photo widget to home screen</button><p class="hint" id="personalWidgetStatus" role="status">Choose a picture to preview it as a widget.</p><div id="personalWidgetSaved" class="personal-widget-saved"></div>';
    const widgetStudio=$("widgetStudio");
    if(widgetStudio)widgetStudio.after(widgetHost);
    let iconImage="",widgetImage="",iconFileName="My picture";
    const readImage=file=>new Promise((resolve,reject)=>{
      if(!file||!file.type.startsWith("image/")){reject(new Error("Choose an image file."));return;}
      if(file.size>18*1024*1024){reject(new Error("Choose an image under 18 MB."));return;}
      const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{
        const img=new Image();img.onerror=reject;img.onload=()=>{
          const scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
          canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL("image/jpeg",.84));
        };img.src=reader.result;
      };reader.readAsDataURL(file);
    });
    function iconPng(source){
      return new Promise((resolve,reject)=>{
        const img=new Image();img.onerror=reject;img.onload=()=>{
          const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
          x.fillStyle="#f4eaf0";x.fillRect(0,0,512,512);x.save();x.beginPath();x.roundRect(0,0,512,512,112);x.clip();
          const scale=Math.max(512/img.width,512/img.height),w=img.width*scale,h=img.height*scale;
          x.drawImage(img,(512-w)/2,(512-h)/2,w,h);x.restore();resolve(c.toDataURL("image/png"));
        };img.src=source;
      });
    }
    function readList(key){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch(_){return[]}}
    function renderSavedIcons(){
      const host=$("personalIconSaved");if(!host)return;host.replaceChildren();
      readList("iconStudioPersonalIcons").forEach(item=>{
        const card=document.createElement("div");card.className="personal-saved-item";
        const img=document.createElement("img");img.src=item.image;img.alt=item.app+" custom icon";
        const label=document.createElement("span");label.textContent=item.app;card.append(img,label);host.append(card);
      });
    }
    function renderSavedWidgets(){
      const host=$("personalWidgetSaved");if(!host)return;host.replaceChildren();
      readList("iconStudioPersonalWidgets").forEach(item=>{
        const card=document.createElement("div");card.className="personal-widget-saved-card";
        const img=document.createElement("img");img.src=item.image;img.alt="Saved photo widget";
        const label=document.createElement("span");label.textContent=item.name||"Photo widget";card.append(img,label);host.append(card);
      });
    }
    $("personalIconPicker").addEventListener("change",async e=>{
      const file=e.target.files&&e.target.files[0];if(!file)return;
      const msg=$("personalIconStatus");
      try{iconImage=await readImage(file);iconFileName=file.name||"My picture";const preview=$("personalIconPreview");preview.src=await iconPng(iconImage);preview.classList.remove("hidden");$("personalIconEmpty").classList.add("hidden");$("usePersonalIcon").disabled=false;$("savePersonalIcon").disabled=false;msg.textContent="Picture ready. Choose Use as selected icon or save this design."}
      catch(err){msg.textContent=err.message||"Couldn't open that picture. Try another."}
      e.target.value="";
    });
    $("usePersonalIcon").addEventListener("click",async()=>{
      if(!iconImage)return;
      try{const png=await iconPng(iconImage);window.IconStudioSelectedIcon=png;const app=$("personalIconApp").value;msgStatus("personalIconStatus",app+" picture is now selected for the Android shortcut flow.");}
      catch(_){msgStatus("personalIconStatus","Couldn't prepare this icon. Please choose another picture.");}
    });
    $("savePersonalIcon").addEventListener("click",async()=>{
      if(!iconImage)return;
      try{const png=await iconPng(iconImage),app=$("personalIconApp").value,items=readList("iconStudioPersonalIcons");items.unshift({app,image:png,filename:iconFileName,created:Date.now()});localStorage.setItem("iconStudioPersonalIcons",JSON.stringify(items.slice(0,30)));renderSavedIcons();msgStatus("personalIconStatus",app+" picture saved in your custom icon collection.");}
      catch(_){msgStatus("personalIconStatus","Could not save this icon. Try a smaller image.");}
    });
    $("personalWidgetPicker").addEventListener("change",async e=>{
      const file=e.target.files&&e.target.files[0];if(!file)return;
      try{widgetImage=await readImage(file);const preview=$("personalWidgetPreview");preview.style.backgroundImage='url("'+widgetImage+'")';preview.classList.add("has-image");preview.textContent="";$("savePersonalWidget").disabled=false;$("addPersonalWidget").disabled=false;msgStatus("personalWidgetStatus","Your picture is ready. Save it here or add it to your Android home screen.");}
      catch(err){msgStatus("personalWidgetStatus",err.message||"Couldn't open that picture. Try another.");}
      e.target.value="";
    });
    $("savePersonalWidget").addEventListener("click",()=>{
      if(!widgetImage)return;
      try{const items=readList("iconStudioPersonalWidgets");items.unshift({name:"Photo widget",image:widgetImage,created:Date.now()});localStorage.setItem("iconStudioPersonalWidgets",JSON.stringify(items.slice(0,20)));renderSavedWidgets();msgStatus("personalWidgetStatus","Photo widget saved in your personal widget collection.");}
      catch(_){msgStatus("personalWidgetStatus","Could not save this picture. Try a smaller image.");}
    });
    $("addPersonalWidget").addEventListener("click",()=>{
      if(!widgetImage)return;
      const native=window.IconStudioNative;
      if(!native||!native.isAvailable||!native.isAvailable()){
        msgStatus("personalWidgetStatus","Install the Android version to add this widget to your home screen. Browser preview can only save the design.");
        return;
      }
      if(!native.isFeatureEnabled("widgets")){
        msgStatus("personalWidgetStatus","Turn on Master Control and Widgets first.");
        return;
      }
      const colour=$("widgetCustomColour")?.value||"#fffdf9";
      const saved=native.setWidgetPhoto(widgetImage,"A little moment",colour);
      if(saved&&!saved.toLowerCase().includes("could not")&&!saved.toLowerCase().includes("switched off")){
        const result=native.requestStudioWidget();
        msgStatus("personalWidgetStatus",saved+" "+result);
      }else msgStatus("personalWidgetStatus",saved||"Could not prepare the widget.");
    });
    renderSavedIcons();renderSavedWidgets();
    function msgStatus(id,message){const node=$(id);if(node)node.textContent=message;}
  }
  imageTools();

})();