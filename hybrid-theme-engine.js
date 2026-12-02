/* Icon Studio hybrid theme engine
   Adds full-spectrum palette controls and wallpaper colour extraction.
   Browser prototype only: does not modify Android system UI or other apps. */
(()=>{
  const page=document.getElementById("themes");
  if(!page || document.getElementById("hybridPaletteTools")) return;
  const panel=page.querySelector(".panel");
  const anchor=panel && panel.querySelector(".theme-color-grid");
  if(!panel || !anchor) return;

  const tools=document.createElement("section");
  tools.id="hybridPaletteTools";
  tools.className="hybrid-palette-tools";
  tools.innerHTML=`
    <div class="hybrid-divider"></div>
    <div class="hybrid-heading">
      <span class="hybrid-kicker">FULL SPECTRUM</span>
      <h3>Make it any colour</h3>
      <p>Choose a colour family, enter a HEX code, or build a palette from your wallpaper.</p>
    </div>
    <div class="hybrid-spectrum" aria-label="Colour families">
      <button type="button" data-colour="#e85d75" aria-label="Red and pink"></button>
      <button type="button" data-colour="#f08a42" aria-label="Orange"></button>
      <button type="button" data-colour="#e3bd48" aria-label="Yellow"></button>
      <button type="button" data-colour="#79a96b" aria-label="Green"></button>
      <button type="button" data-colour="#45a9a0" aria-label="Teal"></button>
      <button type="button" data-colour="#568bd4" aria-label="Blue"></button>
      <button type="button" data-colour="#8874c9" aria-label="Violet"></button>
      <button type="button" data-colour="#b77ac4" aria-label="Purple"></button>
      <button type="button" data-colour="#9b7158" aria-label="Brown"></button>
      <button type="button" data-colour="#34343a" aria-label="Charcoal"></button>
      <button type="button" data-colour="#f5f2ed" aria-label="Ivory"></button>
      <button type="button" data-colour="#ffffff" aria-label="White"></button>
    </div>
    <label class="hybrid-hex-label" for="hybridHex">Custom HEX colour</label>
    <div class="hybrid-hex-row">
      <input id="hybridHex" type="text" value="#B58C7E" maxlength="7" spellcheck="false" aria-label="Custom HEX colour">
      <button id="hybridApplyHex" type="button">Apply colour</button>
    </div>
    <div class="hybrid-wallpaper-palette">
      <div><strong>Wallpaper-to-palette</strong><p>Extract a coordinated set of colours from your saved wallpaper.</p></div>
      <button id="hybridExtract" type="button">Extract colours</button>
    </div>
    <div id="hybridExtracted" class="hybrid-extracted" aria-live="polite">Your extracted colours will appear here.</div>
    <p id="hybridPaletteStatus" class="hybrid-status" role="status">Any colour can be used. Your original app designs remain unchanged.</p>
  `;
  anchor.insertAdjacentElement("afterend",tools);

  const status=tools.querySelector("#hybridPaletteStatus");
  const inputs={
    accent:document.getElementById("themeAccent"),
    bg:document.getElementById("themeBg"),
    panel:document.getElementById("themePanel"),
    ink:document.getElementById("themeInk"),
    soft:document.getElementById("themeSoft"),
    notification:document.getElementById("themeNotification")
  };
  const valid=h=>/^#[0-9a-f]{6}$/i.test(h);
  const rgb=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});
  const hex=o=>"#"+[o.r,o.g,o.b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
  const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex({r:x.r+(y.r-x.r)*t,g:x.g+(y.g-x.g)*t,b:x.b+(y.b-x.b)*t})};
  function applyAccent(colour){
    if(!valid(colour)){status.textContent="Enter a valid HEX colour, such as #7A4B68.";return}
    const soft=mix(colour,"#ffffff",.82);
    const bg=mix(colour,"#ffffff",.94);
    const panel=mix(colour,"#ffffff",.975);
    const ink=mix(colour,"#17151a",.72);
    inputs.accent.value=colour;
    inputs.notification.value=colour;
    inputs.soft.value=soft;
    inputs.bg.value=bg;
    inputs.panel.value=panel;
    inputs.ink.value=ink;
    ["themeAccent","themeNotification","themeSoft","themeBg","themePanel","themeInk"].forEach(id=>{
      document.getElementById(id).dispatchEvent(new Event("input",{bubbles:true}));
    });
    tools.querySelector("#hybridHex").value=colour.toUpperCase();
    status.textContent="Colour applied to the studio palette. Save your theme to keep it.";
  }
  tools.querySelectorAll("[data-colour]").forEach(button=>{
    button.style.background=button.dataset.colour;
    button.addEventListener("click",()=>applyAccent(button.dataset.colour));
  });
  tools.querySelector("#hybridApplyHex").addEventListener("click",()=>applyAccent(tools.querySelector("#hybridHex").value.trim()));
  tools.querySelector("#hybridHex").addEventListener("keydown",e=>{if(e.key==="Enter")applyAccent(e.currentTarget.value.trim())});

  function extractPalette(dataUrl){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>{
        const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
        const scale=Math.min(1,120/Math.max(image.width,image.height));
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,bins=new Map();
        for(let i=0;i<pixels.length;i+=16){
          if(pixels[i+3]<180)continue;
          const r=Math.round(pixels[i]/32)*32,g=Math.round(pixels[i+1]/32)*32,b=Math.round(pixels[i+2]/32)*32;
          const key=[Math.min(255,r),Math.min(255,g),Math.min(255,b)].join(",");
          bins.set(key,(bins.get(key)||0)+1);
        }
        const colours=[...bins.entries()].sort((a,b)=>b[1]-a[1]).map(([key])=>{const [r,g,b]=key.split(",").map(Number);return hex({r,g,b})});
        const chosen=[];
        for(const colour of colours){if(chosen.every(c=>{const a=rgb(c),b=rgb(colour);return Math.hypot(a.r-b.r,a.g-b.g,a.b-b.b)>48})){chosen.push(colour);if(chosen.length===5)break}}
        resolve(chosen);
      };
      image.onerror=reject;image.src=dataUrl;
    });
  }
  tools.querySelector("#hybridExtract").addEventListener("click",async()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("iconStudioWallpaper")||"null");
      if(!saved || !saved.photo){status.textContent="Import and save a wallpaper photo first, then extract its colours.";return}
      status.textContent="Finding colours in your wallpaper…";
      const colours=await extractPalette(saved.photo);
      const host=tools.querySelector("#hybridExtracted");
      host.replaceChildren();
      colours.forEach(colour=>{
        const button=document.createElement("button");button.type="button";button.className="hybrid-colour-chip";button.style.background=colour;button.title=colour;button.setAttribute("aria-label","Apply "+colour);
        const label=document.createElement("span");label.textContent=colour.toUpperCase();button.append(label);button.addEventListener("click",()=>applyAccent(colour));host.append(button);
      });
      status.textContent="Palette extracted. Tap any colour to coordinate your studio, then save your theme.";
    }catch(_){status.textContent="Could not read the saved wallpaper. Please import it again and retry."}
  });
})();
