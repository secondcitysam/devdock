const { contextBridge, ipcRenderer } = require("electron")

/* =========================================
   API BRIDGE
========================================= */

contextBridge.exposeInMainWorld("electronAPI", {

    getServices: () => ipcRenderer.invoke("get-services"),

    loadService: (url) => ipcRenderer.send("load-service", url),

    validateURL: (url) => ipcRenderer.invoke("validate-url", url),

    onNavigate: (callback) =>
        ipcRenderer.on("navigate-service", (event, url) => callback(url)),

    onFocusWarning: (callback) =>
        ipcRenderer.on("focus-warning", callback)

})


/* =========================================
   SECURITY HARDENING
========================================= */

window.addEventListener("contextmenu", (e) => e.preventDefault())

document.addEventListener("dragover", e => e.preventDefault())
document.addEventListener("drop", e => e.preventDefault())


/* =========================================
   CLIPBOARD BLOCK
========================================= */

Object.defineProperty(navigator, "clipboard", {

    value: {

        writeText: () => Promise.reject("Clipboard disabled"),
        readText: () => Promise.reject("Clipboard disabled")

    }

})