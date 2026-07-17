const { app, BrowserWindow, ipcMain, session } = require("electron")
const path = require("path")
const fs = require("fs")

const { applyWindowSecurity } = require("./security/windowControl")
const { applyKeyboardSecurity } = require("./security/keyboardControl")
const { applyNavigationSecurity } = require("./security/navigationControl")
const { applyOSProtection } = require("./security/osProtection")

const {
    loadServices,
    getAllowedDomains,
    extractDomain
} = require("./registry/registryLoader")

/* =========================================
   GLOBAL STATE
========================================= */

let mainWindow
let services = []
let allowedDomains = []
let focusViolations = 0

const lockFilePath = path.join(app.getPath("userData"), "lock.json")


/* =========================================
   LOCK SYSTEM
========================================= */

function saveLock(durationMs){
    const lockData = {
        lockedUntil: Date.now() + durationMs
    }
    fs.writeFileSync(lockFilePath, JSON.stringify(lockData))
}

function getLockStatus(){
    if(!fs.existsSync(lockFilePath)) return null

    try{
        const data = JSON.parse(fs.readFileSync(lockFilePath))
        if(Date.now() < data.lockedUntil){
            return data.lockedUntil
        }
    }catch{}

    return null
}


/* =========================================
   SESSION RESET
========================================= */

async function resetSession() {
    const ses = mainWindow.webContents.session
    await ses.clearCache()
    await ses.clearStorageData()
}


/* =========================================
   LOCK SCREEN
========================================= */

function createLockWindow(lockedUntil){

    const lockWin = new BrowserWindow({
        fullscreen: true,
        webPreferences: { contextIsolation: true }
    })

    lockWin.setMenuBarVisibility(false)

    lockWin.loadURL(`data:text/html,
    <body style="background:#0b0d12;color:white;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;font-family:sans-serif;">
    <div>
    <h1>🔒 Session Locked</h1>
    <p id="timer"></p>
    <script>
    const lockedUntil=${lockedUntil};
    function update(){
        const diff=lockedUntil-Date.now();
        if(diff<=0){ location.reload(); return;}
        const m=Math.floor(diff/60000);
        const s=Math.floor((diff%60000)/1000);
        document.getElementById("timer").innerText="Unlocks in "+m+"m "+s+"s";
    }
    setInterval(update,1000); update();
    </script>
    </div>
    </body>`)
}


/* =========================================
   SECURITY LAYERS (CORE)
========================================= */

function applyAdvancedSecurity(win){

    const ses = win.webContents.session

    /* -------- 1. NETWORK REQUEST CONTROL -------- */

ses.webRequest.onBeforeRequest((details, callback) => {

    try {

        const parsed = new URL(details.url)

        // ✅ Allow local app files (CRITICAL FIX)
        if (parsed.protocol === "file:") {
            return callback({ cancel: false })
        }

        // ✅ Allow devtools (safe internal)
        if (parsed.protocol === "devtools:") {
            return callback({ cancel: false })
        }

        // ✅ Allow data URLs (used by Electron sometimes)
        if (parsed.protocol === "data:") {
            return callback({ cancel: false })
        }

        // 🔒 Block everything not in allowlist
        if (!allowedDomains.includes(parsed.hostname)) {
            console.log("Blocked external request:", parsed.hostname)
            return callback({ cancel: true })
        }

    } catch (err) {
        console.log("URL parse error, allowing:", details.url)
        return callback({ cancel: false })
    }

    callback({ cancel: false })

})

    /* -------- 2. HEADER HARDENING -------- */

    ses.webRequest.onBeforeSendHeaders((details, callback) => {

        delete details.requestHeaders["Referer"]
        delete details.requestHeaders["Origin"]

        callback({ requestHeaders: details.requestHeaders })

    })

    /* -------- 3. RESPONSE HARDENING -------- */

    ses.webRequest.onHeadersReceived((details, callback) => {

        const headers = details.responseHeaders

        headers["X-Frame-Options"] = ["DENY"]
        headers["X-Content-Type-Options"] = ["nosniff"]

        callback({ responseHeaders: headers })

    })

}


/* =========================================
   CREATE WINDOW
========================================= */

function createWindow() {

    const lockedUntil = getLockStatus()

    if(lockedUntil){
        createLockWindow(lockedUntil)
        return
    }

    services = loadServices()
    allowedDomains = getAllowedDomains(services)

    mainWindow = new BrowserWindow({

        width: 1200,
        height: 800,

        webPreferences: {

            preload: path.join(__dirname, "preload.js"),

            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webviewTag: true,
            devTools: false,

            partition: "persist:main-session"

        }

    })

    mainWindow.webContents.session.clearCache()

    mainWindow.loadFile(
        path.join(__dirname, "..", "renderer", "index.html")
    )

    /* -------- BASE SECURITY -------- */

    applyWindowSecurity(mainWindow, app)
    applyKeyboardSecurity(mainWindow)
    applyNavigationSecurity(mainWindow, allowedDomains)
    applyOSProtection(mainWindow)

    /* -------- ADVANCED SECURITY -------- */

    applyAdvancedSecurity(mainWindow)

    /* -------- FOCUS CONTROL -------- */

    mainWindow.on("blur", () => {

        focusViolations++

        if(focusViolations === 1){
            mainWindow.webContents.send("focus-warning")
        }

        else if(focusViolations === 2){
            saveLock(10 * 60 * 1000)
            app.relaunch()
            app.quit()
        }

        else if(focusViolations >= 3){
            saveLock(60 * 60 * 1000)
            app.relaunch()
            app.quit()
        }

    })

}


/* =========================================
   IPC
========================================= */

ipcMain.handle("get-services", () => services)

ipcMain.on("load-service", async (event, url) => {

    if (!mainWindow) return

    const domain = extractDomain(url)

    if (!allowedDomains.includes(domain)) {
        console.log("Unauthorized service")
        return
    }

    await resetSession()

    mainWindow.webContents.send("navigate-service", url)

})

ipcMain.handle("validate-url", (event, url) => {

    try {
        const parsed = new URL(url)
        return allowedDomains.includes(parsed.hostname)
    } catch {
        return false
    }

})


/* =========================================
   SINGLE INSTANCE
========================================= */

const lock = app.requestSingleInstanceLock()

if (!lock) {
    app.quit()
} else {
    app.whenReady().then(createWindow)
}