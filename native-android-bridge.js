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
    const packageField = document.createElement("select");
    packageField.className = "select";
    packageField.setAttribute("aria-label","Choose an installed Android app");
    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "Choose an installed app";
    packageField.append(firstOption);
    try {
      const installed = JSON.parse(native.getLaunchableApps() || "[]");
      installed.sort((a,b) => a.label.localeCompare(b.label));
      installed.forEach(app => {
        const option = document.createElement("option");
        option.value = app.packageName;
        option.textContent = app.label;
        option.dataset.label = app.label;
        packageField.append(option);
      });
    } catch (_) {}
    const personalApp = document.getElementById("personalIconApp");
    const syncAppChoice = () => {
      const wanted = personalApp?.value?.toLowerCase();
      const match = Array.from(packageField.options).find(o => o.dataset.label?.toLowerCase() === wanted);
      if (match) packageField.value = match.value;
    };
    personalApp?.addEventListener("change", syncAppChoice);
    syncAppChoice();
    const packageLabel = document.createElement("label");
    packageLabel.className = "field-label";
    packageLabel.textContent = "Choose the app this shortcut should open";
    const shortcutButton = document.createElement("button");
    shortcutButton.className = "secondary";
    shortcutButton.type = "button";
    shortcutButton.textContent = "Create themed home-screen shortcut";
    const shortcutStatus = document.createElement("p");
    shortcutStatus.className = "hint";
    shortcutStatus.setAttribute("role","status");
    shortcutButton.addEventListener("click", () => {
      if (!native.isFeatureEnabled("icons")) { shortcutStatus.textContent="Turn on Master Control and App Icons first."; return; }
      const image = document.getElementById("advancedCanvas");
      let data = window.IconStudioSelectedIcon || "";
      try { if (!data) data = image && image.toDataURL("image/png"); } catch (_) {}
      if (!data || data === "data:,") { shortcutStatus.textContent="Choose an icon image first."; return; }
      if (!packageField.value) { shortcutStatus.textContent="Choose the installed app you want this icon to open."; return; }
      shortcutStatus.textContent=native.createThemedShortcut(
        document.getElementById("iconName")?.value || "Custom app",
        packageField.value, data
      );
    });
    iconPanel.append(packageLabel, packageField, shortcutButton, shortcutStatus);
  }
})();