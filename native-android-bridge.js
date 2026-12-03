/* Native Android bridge hooks. This file is harmless in the browser preview. */
(()=> {
  const native = window.IconStudioNative;
  if (!native || !native.isAvailable || !native.isAvailable()) return;

  const homePanel = document.querySelector("#home .home-status-card");
  if (homePanel) {
    const card = document.createElement("div");
    card.className = "panel";
    card.id = "nativeDevicePanel";
    card.innerHTML = '<h2>Make Icon Studio your Home screen</h2><p class="sub">Use the Icon Studio app drawer and themed icons as your phone launcher.</p><button class="secondary" id="nativeSetHome" type="button">Choose Icon Studio as Home app</button><p class="hint" id="nativeStatus" role="status">Android will ask you to confirm your preferred Home app.</p><button class="secondary" id="nativeAddWidget" type="button">Add Icon Studio widget</button>';
    homePanel.insertAdjacentElement("afterend", card);
    card.querySelector("#nativeSetHome").addEventListener("click", () => {
      const result = native.openHomeSettings();
      card.querySelector("#nativeStatus").textContent = result || "Choose Icon Studio as your Home app in Android settings.";
    });
    card.querySelector("#nativeAddWidget").addEventListener("click", () => {
      const result = native.requestStudioWidget();
      card.querySelector("#nativeStatus").textContent = result || "Android widget request sent.";
    });
  }

  const master = document.getElementById("master");
  master?.addEventListener("change", () => native.setMasterEnabled(master.checked));
  document.getElementById("controls")?.addEventListener("change", event => {
    const control = event.target.closest(".feature-switch");
    if (control) native.setFeatureEnabled(control.dataset.id, control.checked);
  });

  const wallpaperPanel = document.querySelector("#wallpapers .panel");
  if (wallpaperPanel) {
    const apply = document.createElement("button");
    apply.className = "primary";
    apply.type = "button";
    apply.id = "nativeApplyWallpaper";
    apply.textContent = "Apply wallpaper to phone";
    const restore = document.createElement("button");
    restore.className = "secondary";
    restore.type = "button";
    restore.textContent = "Restore previous phone wallpaper";
    const status = document.createElement("p");
    status.className = "hint";
    status.id = "nativeWallpaperStatus";
    status.setAttribute("role", "status");
    const anchor = document.getElementById("saveWallpaper");
    anchor?.insertAdjacentElement("afterend", apply);
    apply.insertAdjacentElement("afterend", restore);
    restore.insertAdjacentElement("afterend", status);

    function makeWallpaperData() {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem("iconStudioWallpaper") || "{}"); } catch (_) {}
      if (saved.photo && saved.photo.startsWith("data:image/")) return saved.photo;
      const palettes = {
        blush:["#e7c9bd","#f6e8dc","#c8b8a9"], sage:["#c8d8d0","#e8eee6","#a8b9ae"],
        lilac:["#d4d9e8","#f0eaf1","#b8bfd4"], vanilla:["#eadbb9","#f8efd9","#cbbd9e"],
        ocean:["#c7dce8","#e7f1f6","#92b7c8"], night:["#34334c","#5d5875","#25263a"]
      };
      const colors = palettes[saved.selected] || palettes.blush;
      const canvas = document.createElement("canvas"); canvas.width=1080; canvas.height=2280;
      const ctx=canvas.getContext("2d"), gradient=ctx.createLinearGradient(0,0,1080,2280);
      gradient.addColorStop(0,colors[0]); gradient.addColorStop(.5,colors[1]); gradient.addColorStop(1,colors[2]);
      ctx.fillStyle=gradient; ctx.fillRect(0,0,1080,2280);
      return canvas.toDataURL("image/jpeg",.9);
    }
    apply.addEventListener("click", () => {
      if (!native.isFeatureEnabled("wallpapers")) { status.textContent="Turn on Master Control and Wallpapers first."; return; }
      status.textContent=native.applyWallpaper(makeWallpaperData());
    });
    restore.addEventListener("click", () => { status.textContent=native.restoreWallpaper(); });
  }

  const notificationPanel = document.querySelector("#notifications .panel");
  if (notificationPanel) {
    const testButton = document.createElement("button");
    testButton.className = "secondary";
    testButton.type = "button";
    testButton.textContent = "Send Icon Studio test notification";
    const testStatus = document.createElement("p");
    testStatus.className = "hint";
    testStatus.setAttribute("role", "status");
    testButton.addEventListener("click", () => {
      if (!native.isFeatureEnabled("notifications")) {
        testStatus.textContent = "Turn on Master Control and Notifications first.";
        return;
      }
      native.showStudioNotification(
        document.getElementById("notificationTitle")?.value || "Icon Studio",
        document.getElementById("notificationBody")?.value || "Your theme is ready.",
        document.getElementById("notificationColour")?.value || "#b58c7e"
      );
      testStatus.textContent = "If Android asks for notification permission, allow it and tap again to send the test.";
    });
    notificationPanel.append(testButton, testStatus);
  }

  const iconPanel = document.querySelector("#icons .panel");
  if (iconPanel) {
    const editor = document.getElementById("advancedEditor");
    const appLibrary = document.createElement("section");
    appLibrary.className = "panel installed-app-library";
    appLibrary.innerHTML = '<h2>All apps on your phone</h2><p class="sub">Icon Studio reads your launchable apps from Android. Choose any app, customise its icon below, then save it to Icon Studio Home.</p><input class="field" id="installedAppSearch" placeholder="Search all installed apps…" aria-label="Search installed apps"><div class="installed-app-grid" id="installedAppGrid"><p class="hint">Loading apps…</p></div><p class="hint" id="installedAppCount" role="status"></p>';
    if (editor) iconPanel.insertBefore(appLibrary, editor);
    else iconPanel.prepend(appLibrary);

    const packageField = document.createElement("select");
    packageField.className = "select";
    packageField.id = "nativePackageSelect";
    packageField.setAttribute("aria-label","Selected installed app");
    packageField.innerHTML = '<option value="">Choose an installed app</option>';
    const search = appLibrary.querySelector("#installedAppSearch");
    const grid = appLibrary.querySelector("#installedAppGrid");
    const count = appLibrary.querySelector("#installedAppCount");
    let installed = [];
    try {
      installed = JSON.parse(native.getLaunchableApps() || "[]");
      installed.sort((a,b) => a.label.localeCompare(b.label));
    } catch (_) { installed = []; }

    installed.forEach(app => {
      const option = document.createElement("option");
      option.value = app.packageName;
      option.textContent = app.label;
      packageField.append(option);
    });

    const editorSelect = document.getElementById("appSelect");
    const editorName = document.getElementById("iconName");
    function chooseApp(app) {
      packageField.value = app.packageName;
      if (editorSelect) {
        let option = Array.from(editorSelect.options).find(o => o.value === app.label);
        if (!option) { option = new Option(app.label, app.label); editorSelect.add(option); }
        editorSelect.value = app.label;
      }
      if (editorName) editorName.value = app.label.slice(0,20);
      grid.querySelectorAll(".installed-app-card").forEach(card => card.classList.toggle("selected",card.dataset.package === app.packageName));
      if (editor) editor.scrollIntoView({behavior:"smooth",block:"start"});
    }
    function renderApps() {
      const term = (search.value || "").trim().toLowerCase();
      const filtered = installed.filter(app => app.label.toLowerCase().includes(term) || app.packageName.toLowerCase().includes(term));
      grid.replaceChildren();
      filtered.forEach(app => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "installed-app-card";
        card.dataset.package = app.packageName;
        const icon = document.createElement("span");
        icon.className = "installed-app-symbol";
        icon.textContent = (app.label || "?").trim().charAt(0).toUpperCase();
        const label = document.createElement("span");
        label.className = "installed-app-label";
        label.textContent = app.label;
        card.append(icon,label);
        card.addEventListener("click", () => chooseApp(app));
        grid.append(card);
      });
      count.textContent = installed.length ? filtered.length + " of " + installed.length + " apps shown" : "No launchable apps were returned. Check this feature in the installed Android app.";
      if (!installed.length) grid.innerHTML = '<p class="hint">Installed-app discovery is available in the Android APK, not the browser preview.</p>';
    }
    search.addEventListener("input",renderApps);
    renderApps();

    const selectedLabel = document.createElement("label");
    selectedLabel.className = "field-label";
    selectedLabel.textContent = "Selected app for this icon";
    selectedLabel.append(packageField);
    const saveLauncher = document.createElement("button");
    saveLauncher.className = "primary";
    saveLauncher.type = "button";
    saveLauncher.textContent = "Save icon to Icon Studio Home";
    const saveStatus = document.createElement("p");
    saveStatus.className = "hint";
    saveStatus.setAttribute("role","status");
    saveLauncher.addEventListener("click", () => {
      if (!native.isFeatureEnabled("icons")) { saveStatus.textContent="Turn on Master Control and App Icons first."; return; }
      const canvas = document.getElementById("advancedCanvas");
      let data = window.IconStudioSelectedIcon || "";
      try { if (!data && canvas) data = canvas.toDataURL("image/png"); } catch (_) {}
      if (!packageField.value) { saveStatus.textContent="Choose an app from All Apps first."; return; }
      if (!data || data === "data:,") { saveStatus.textContent="Choose an image and customise it in the editor first."; return; }
      saveStatus.textContent = native.saveLauncherIcon(packageField.value,data);
    });
    const shortcutButton = document.createElement("button");
    shortcutButton.className = "secondary";
    shortcutButton.type = "button";
    shortcutButton.textContent = "Also create a home-screen shortcut";
    const shortcutStatus = document.createElement("p");
    shortcutStatus.className = "hint";
    shortcutStatus.setAttribute("role","status");
    shortcutButton.addEventListener("click", () => {
      const canvas = document.getElementById("advancedCanvas");
      let data = "";
      try { if (canvas) data = canvas.toDataURL("image/png"); } catch (_) {}
      if (!packageField.value || !data || data === "data:,") { shortcutStatus.textContent="Choose an app and icon image first."; return; }
      shortcutStatus.textContent = native.createThemedShortcut(editorName?.value || "Custom app",packageField.value,data);
    });
    const generateButton = document.createElement("button");
    generateButton.className = "secondary";
    generateButton.type = "button";
    generateButton.textContent = "Create matching icon from my theme";
    const generateStatus = document.createElement("p");
    generateStatus.className = "hint";
    generateStatus.setAttribute("role","status");
    generateButton.addEventListener("click", () => {
      const app = installed.find(item => item.packageName === packageField.value);
      if (!app) { generateStatus.textContent = "Choose an installed app first."; return; }
      if (!native.isFeatureEnabled("icons")) { generateStatus.textContent = "Turn on Master Control and App Icons first."; return; }
      let theme = {};
      try { theme = JSON.parse(localStorage.getItem("iconStudioTheme") || "{}"); } catch (_) {}
      let palette = [];
      try { palette = JSON.parse(localStorage.getItem("iconStudioWallpaperPalette") || "[]"); } catch (_) {}
      const accent = (palette[0] || theme.accent || "#C49BD0").toString();
      const secondary = (palette[1] || theme.soft || "#302638").toString();
      const ink = (theme.ink || "#FFFFFF").toString();
      // Build app-specific vector artwork. These are original generic symbols,
      // not copied third-party logos; the palette comes from Theme Studio.
      const label = (app.label || "").toLowerCase();
      const pkg = (app.packageName || "").toLowerCase();
      const kind = [
        [/camera|photo.?camera/, /camera|camera2/],
        [/calendar|agenda/, /calendar/],
        [/message|chat|sms/, /messaging|messages|mms/],
        [/music|audio|spotify|player/, /music|audio|spotify/],
        [/map|navigation|gps/, /maps|navigation/],
        [/setting|control|preferences/, /settings/],
        [/gallery|photos|picture/, /gallery|photos/],
        [/phone|dialer|call/, /dialer|phone/],
        [/mail|gmail|email|outlook/, /mail|gmail|email/],
        [/clock|alarm|timer/, /clock|deskclock/],
        [/browser|chrome|firefox|internet/, /browser|chrome|firefox/],
        [/calculator|calc/, /calculator/],
        [/contact|people/, /contacts/],
        [/weather|forecast/, /weather/]
      ].find(([names, packages]) => names.test(label) || packages.test(pkg));
      const symbol = kind ? ["camera","calendar","chat","music","map","settings","gallery","phone","mail","clock","browser","calculator","contacts","weather"][[
        [/camera|photo.?camera/, /camera|camera2/],
        [/calendar|agenda/, /calendar/],
        [/message|chat|sms/, /messaging|messages|mms/],
        [/music|audio|spotify|player/, /music|audio|spotify/],
        [/map|navigation|gps/, /maps|navigation/],
        [/setting|control|preferences/, /settings/],
        [/gallery|photos|picture/, /gallery|photos/],
        [/phone|dialer|call/, /dialer|phone/],
        [/mail|gmail|email|outlook/, /mail|gmail|email/],
        [/clock|alarm|timer/, /clock|deskclock/],
        [/browser|chrome|firefox|internet/, /browser|chrome|firefox/],
        [/calculator|calc/, /calculator/],
        [/contact|people/, /contacts/],
        [/weather|forecast/, /weather/]
      ].findIndex(([names,packages])=>names.test(label)||packages.test(pkg))] : "spark";
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createLinearGradient(30,20,480,492);
      gradient.addColorStop(0,accent); gradient.addColorStop(1,secondary);
      ctx.fillStyle = gradient; ctx.beginPath(); ctx.roundRect(0,0,512,512,118); ctx.fill();
      // Soft decorative orbit and highlight give every icon a consistent family style.
      ctx.globalAlpha=.16; ctx.fillStyle=ink; ctx.beginPath(); ctx.arc(410,100,112,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=1; ctx.save(); ctx.translate(256,256);
      ctx.strokeStyle=ink; ctx.fillStyle=ink; ctx.lineWidth=27;
      ctx.lineCap="round"; ctx.lineJoin="round";
      const line=(points)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.stroke();};
      const circle=(x,y,r,fill=false)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);fill?ctx.fill():ctx.stroke();};
      const round=(x,y,w,h,r,fill=false)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);fill?ctx.fill():ctx.stroke();};
      switch(symbol){
        case "camera": round(-116,-78,232,156,38);circle(0,0,58);circle(0,0,23,true);round(48,-112,48,34,12,true);break;
        case "calendar": round(-112,-112,224,224,28);line([[-112,-40],[112,-40]]);line([[-58,-136],[-58,-78]]);line([[58,-136],[58,-78]]);for(let y=5;y<88;y+=58)for(let x=-58;x<90;x+=58)circle(x,y,9,true);break;
        case "chat": ctx.beginPath();ctx.roundRect(-126,-94,252,170,48);ctx.fill();ctx.beginPath();ctx.moveTo(-60,70);ctx.lineTo(-100,120);ctx.lineTo(-2,76);ctx.fill();ctx.fillStyle=accent;circle(-55,-10,12,true);circle(0,-10,12,true);circle(55,-10,12,true);break;
        case "music": ctx.beginPath();ctx.moveTo(22,-120);ctx.lineTo(22,54);ctx.quadraticCurveTo(-40,110,-82,65);ctx.quadraticCurveTo(-112,22,-55,0);ctx.quadraticCurveTo(-12,-15,22,8);ctx.lineTo(22,-120);ctx.lineTo(116,-96);ctx.lineTo(116,-48);ctx.lineTo(22,-72);ctx.fill();break;
        case "map": ctx.beginPath();ctx.moveTo(0,132);ctx.bezierCurveTo(-35,76,-112,-4,-112,-72);ctx.arc(0,-72,112,Math.PI,0,true);ctx.bezierCurveTo(112,-4,35,76,0,132);ctx.fill();ctx.fillStyle=accent;circle(0,-72,37,true);break;
        case "settings": for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);round(-24,-130,48,62,12,true);ctx.restore();}circle(0,0,91);circle(0,0,36);break;
        case "gallery": round(-126,-104,252,208,28);circle(65,-48,22,true);ctx.beginPath();ctx.moveTo(-102,72);ctx.lineTo(-28,-18);ctx.lineTo(20,34);ctx.lineTo(62,-8);ctx.lineTo(108,72);ctx.closePath();ctx.fill();break;
        case "phone": ctx.beginPath();ctx.roundRect(-78,-132,156,264,38);ctx.fill();ctx.fillStyle=accent;round(-54,-96,108,180,18,true);ctx.fillStyle=ink;circle(0,108,10,true);break;
        case "mail": round(-130,-92,260,184,30);line([[-116,-72],[0,22],[116,-72]]);break;
        case "clock": circle(0,0,122);line([[0,0],[0,-76]]);line([[0,0],[66,42]]);circle(0,0,10,true);break;
        case "browser": circle(0,0,122);line([[-116,0],[116,0]]);ctx.beginPath();ctx.ellipse(0,0,54,122,0,0,Math.PI*2);ctx.stroke();line([[-96,-64],[96,-64]]);line([[-96,64],[96,64]]);break;
        case "calculator": round(-104,-130,208,260,28);for(let y=-50;y<100;y+=66)for(let x=-48;x<80;x+=64)circle(x,y,13,true);round(26,58,58,48,12,true);break;
        case "contacts": circle(0,-54,48,true);ctx.beginPath();ctx.arc(0,76,108,Math.PI,0);ctx.fill();break;
        case "weather": circle(-35,-25,64);for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);line([[0,-128],[0,-105]]);ctx.restore();}ctx.beginPath();ctx.arc(38,70,60,Math.PI,Math.PI*2);ctx.arc(92,70,43,Math.PI,Math.PI*2);ctx.lineTo(92,114);ctx.lineTo(38,114);ctx.closePath();ctx.fill();break;
        default: circle(0,0,112);ctx.beginPath();ctx.moveTo(0,-68);ctx.lineTo(20,-20);ctx.lineTo(68,0);ctx.lineTo(20,20);ctx.lineTo(0,68);ctx.lineTo(-20,20);ctx.lineTo(-68,0);ctx.lineTo(-20,-20);ctx.closePath();ctx.fill();break;
      }
      ctx.restore();
      ctx.globalAlpha=.55;ctx.fillStyle=ink;circle(392,116,13,true);ctx.globalAlpha=1;
      const result = native.saveLauncherIcon(app.packageName,canvas.toDataURL("image/png"));
      generateStatus.textContent = result;
      if (result && result.startsWith("Icon saved")) saveStatus.textContent = result;
    });

    const actions = document.createElement("div");
    actions.className = "installed-app-actions";
    actions.append(selectedLabel,saveLauncher,saveStatus,shortcutButton,shortcutStatus,generateButton,generateStatus);
    if (editor) editor.append(actions);
    else iconPanel.append(actions);
  }

  // Persist the chosen palette for the native launcher, not just the WebView preview.
  document.getElementById("saveTheme")?.addEventListener("click", () => {
    try {
      const theme = JSON.parse(localStorage.getItem("iconStudioTheme") || "{}");
      const result = native.saveLauncherTheme(
        theme.accent || "#C49BD0", theme.bg || "#111016",
        theme.panel || "#1D1A25", theme.ink || "#F2EDF5",
        theme.soft || "#292431", theme.notification || theme.accent || "#C49BD0"
      );
      const status = document.getElementById("themeStatus");
      if (status) status.textContent = result;
    } catch (_) {
      const status = document.getElementById("themeStatus");
      if (status) status.textContent = "Could not send this palette to the Android launcher.";
    }
  });
  document.getElementById("resetTheme")?.addEventListener("click", () => {
    const result = native.saveLauncherTheme("#C49BD0","#111016","#1D1A25","#F2EDF5","#292431","#C49BD0");
    const status = document.getElementById("themeStatus");
    if (status) status.textContent = result;
  });

  // Save the latest Widget Studio design into the real Android AppWidget provider.
  document.getElementById("saveWidget")?.addEventListener("click", () => {
    try {
      const items = JSON.parse(localStorage.getItem("iconStudioWidgets") || "[]");
      const item = items[0];
      if (!item) return;
      const fields = item.fields || {};
      const title = fields.wTitle || item.name || "A little moment";
      const subtitle = fields.wCaption || fields.wBody || fields.wArtist || "Designed with Icon Studio";
      const background = item.colour || "#292431";
      const hex = background.replace("#","");
      const red = parseInt(hex.slice(0,2),16), green = parseInt(hex.slice(2,4),16), blue = parseInt(hex.slice(4,6),16);
      const textColour = (red*0.299+green*0.587+blue*0.114) > 150 ? "#292431" : "#F2EDF5";
      const photo = item.type === "photo" ? ((item.photos && item.photos[0]) || "") : (item.photo || "");
      const result = native.saveWidgetDesign(title,subtitle,background,textColour,photo);
      const status = document.getElementById("widgetStatus");
      if (status) status.textContent = result;
    } catch (_) {
      const status = document.getElementById("widgetStatus");
      if (status) status.textContent = "Could not connect this design to the Android widget.";
    }
  });
})();
