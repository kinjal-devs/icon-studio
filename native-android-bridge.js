/* Native Android bridge hooks. This file is harmless in the browser preview. */
(()=> {
  const native = window.IconStudioNative;
  if (!native || !native.isAvailable || !native.isAvailable()) return;

  const homePanel = document.querySelector("#home .panel");
  if (homePanel) {
    const card = document.createElement("div");
    card.className = "panel";
    card.id = "nativeDevicePanel";
    card.innerHTML = '<h2>Phone integration</h2><p class="sub">Native Android actions are available in the installed app.</p><p class="hint" id="nativeStatus" role="status">Connected to Android.</p><button class="secondary" id="nativeAddWidget" type="button">Add Icon Studio widget</button>';
    homePanel.insertAdjacentElement("afterend", card);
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
    const actions = document.createElement("div");
    actions.className = "installed-app-actions";
    actions.append(selectedLabel,saveLauncher,saveStatus,shortcutButton,shortcutStatus);
    if (editor) editor.append(actions);
    else iconPanel.append(actions);
  }
})();