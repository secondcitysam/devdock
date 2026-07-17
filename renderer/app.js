/* =========================================
   GLOBAL STATE
========================================= */

let currentMode = "services"
let warningLevel = 0
let lockInterval = null


/* =========================================
   LOAD SERVICES
========================================= */

async function loadServices() {

    const services = await window.electronAPI.getServices()

    const defaultContainer = document.getElementById("defaultServices")
    const externalContainer = document.getElementById("externalServices")

    if (!defaultContainer || !externalContainer) return

    defaultContainer.innerHTML = ""
    externalContainer.innerHTML = ""

    services.forEach(service => {

        const card = createServiceCard(service)

        if (service.type === "default") {
            defaultContainer.appendChild(card)
        } else {
            externalContainer.appendChild(card)
        }

    })

    lucide.createIcons()
    enableCardTilt()

}


/* =========================================
   FILTER SERVICES
========================================= */

async function filterServices() {

    if (currentMode !== "services") return

    const input = document.getElementById("urlInput")
    if (!input) return

    const query = input.value.toLowerCase()

    const services = await window.electronAPI.getServices()

    const defaultContainer = document.getElementById("defaultServices")
    const externalContainer = document.getElementById("externalServices")

    defaultContainer.innerHTML = ""
    externalContainer.innerHTML = ""

    services
        .filter(service =>
            service.name.toLowerCase().includes(query) ||
            service.institution.toLowerCase().includes(query)
        )
        .forEach(service => {

            const card = createServiceCard(service)

            if (service.type === "default") {
                defaultContainer.appendChild(card)
            } else {
                externalContainer.appendChild(card)
            }

        })

    lucide.createIcons()
    enableCardTilt()

}


/* =========================================
   RANDOM ICON
========================================= */

function getRandomIcon(){

    const icons = ["rocket","cpu","layers","box","sparkles"]
    return icons[Math.floor(Math.random()*icons.length)]

}


/* =========================================
   CREATE CARD
========================================= */

function createServiceCard(service) {

    const card = document.createElement("div")
    card.className = "service-card animate-card"

    card.innerHTML = `
        <div class="service-icon">
            <i data-lucide="${getRandomIcon()}"></i>
        </div>

        <div class="service-title">${service.name}</div>

        <div class="service-desc">${service.description}</div>

        <div class="service-meta">${service.institution}</div>

        <div class="service-author">
            by ${service.author || "Unknown"}
        </div>

        <div class="service-type">${service.type}</div>
    `

    card.addEventListener("click", () => {
        launchService(service.url)
    })

    return card

}


/* =========================================
   LOAD SERVICE
========================================= */

function launchService(url) {

    const webview = document.getElementById("serviceView")
    if (!webview) return

    webview.src = url

}


/* =========================================
   VIEWER
========================================= */

function expandViewer(){

    const viewer = document.getElementById("viewerContainer")
    if(!viewer) return

    viewer.classList.remove("split-mode")
    viewer.classList.add("fullscreen-mode")

}

function closeViewer(){

    const viewer = document.getElementById("viewerContainer")
    const webview = document.getElementById("serviceView")

    if(!viewer || !webview) return

    viewer.classList.remove("fullscreen-mode")
    viewer.classList.add("split-mode")

    webview.src = ""

}


/* =========================================
   URL MODE
========================================= */

async function launchURL() {

    if (currentMode !== "url") return

    const input = document.getElementById("urlInput")
    if (!input) return

    const url = input.value.trim()
    if (!url) return

    const allowed = await window.electronAPI.validateURL(url)

    if (!allowed) {
        showToast("URL not allowed")
        return
    }

    launchService(url)

}


/* =========================================
   MODE TOGGLE
========================================= */

function switchMode(mode){

    const servicesBtn = document.getElementById("servicesMode")
    const urlBtn = document.getElementById("urlMode")

    currentMode = mode

    servicesBtn.classList.toggle("active", mode==="services")
    urlBtn.classList.toggle("active", mode==="url")

}


/* =========================================
   WARNING SYSTEM
========================================= */

function showWarningBanner(){

    let banner = document.getElementById("warningBanner")

    if(!banner){

        banner = document.createElement("div")
        banner.id = "warningBanner"

        banner.style.position = "fixed"
        banner.style.top = "0"
        banner.style.left = "0"
        banner.style.width = "100%"
        banner.style.padding = "10px"
        banner.style.background = "#ff4444"
        banner.style.color = "white"
        banner.style.textAlign = "center"
        banner.style.zIndex = "99999"
        banner.style.fontSize = "14px"

        document.body.appendChild(banner)
    }

    banner.innerText =
        `⚠ Warning Level ${warningLevel}/3 — Next violation will lock session`

}


/* =========================================
   FOCUS WARNING HANDLER
========================================= */

function showFocusWarning(){

    warningLevel = 1

    showWarningBanner()

    const overlay = document.createElement("div")

    overlay.style.position = "fixed"
    overlay.style.top = "0"
    overlay.style.left = "0"
    overlay.style.width = "100%"
    overlay.style.height = "100%"
    overlay.style.background = "rgba(0,0,0,0.85)"
    overlay.style.display = "flex"
    overlay.style.alignItems = "center"
    overlay.style.justifyContent = "center"
    overlay.style.zIndex = "999999"

    overlay.innerHTML = `
        <div style="text-align:center;color:white">
            <h2>⚠ Focus Lost</h2>
            <p>You switched away from the application.</p>
            <p>Next violation will lock your session.</p>
        </div>
    `

    document.body.appendChild(overlay)

    setTimeout(()=> overlay.remove(), 3000)

}


/* =========================================
   LOCK SCREEN (RENDERER SIDE)
========================================= */

function showLockOverlay(lockedUntil){

    const overlay = document.createElement("div")

    overlay.style.position = "fixed"
    overlay.style.top = "0"
    overlay.style.left = "0"
    overlay.style.width = "100%"
    overlay.style.height = "100%"
    overlay.style.background = "#0b0d12"
    overlay.style.color = "white"
    overlay.style.display = "flex"
    overlay.style.flexDirection = "column"
    overlay.style.alignItems = "center"
    overlay.style.justifyContent = "center"
    overlay.style.zIndex = "999999"

    const timerEl = document.createElement("h2")

    overlay.innerHTML = `
        <h1>🔒 Session Locked</h1>
        <p>You violated usage rules.</p>
    `

    overlay.appendChild(timerEl)
    document.body.appendChild(overlay)

    function updateTimer(){

        const remaining = lockedUntil - Date.now()

        if(remaining <= 0){

            overlay.remove()
            clearInterval(lockInterval)
            return

        }

        const mins = Math.floor(remaining/60000)
        const secs = Math.floor((remaining%60000)/1000)

        timerEl.innerText = `Unlocks in ${mins}m ${secs}s`

    }

    updateTimer()

    lockInterval = setInterval(updateTimer,1000)

}


/* =========================================
   ESC KEY
========================================= */
function handleEscape(){

    const webview = document.getElementById("serviceView")
    const viewer = document.getElementById("viewerContainer")

    if (!webview || !viewer) return

    const isServiceActive = webview.src && webview.src !== ""

    // 🔹 CASE 1 — Inside service
    if (isServiceActive) {

        const confirmExit = confirm("Exit this service and return to home?")

        if (confirmExit) {

            webview.src = ""

            viewer.classList.remove("fullscreen-mode")
            viewer.classList.add("split-mode")

        }

        return
    }

    // 🔹 CASE 2 — Home screen
    const confirmExitApp = confirm("Exit University Services?")

    if (confirmExitApp) {
        window.close()
    }

}


/* =========================================
   CARD EFFECTS
========================================= */

function enableCardTilt(){

    const cards=document.querySelectorAll(".service-card")

    cards.forEach(card=>{

        card.addEventListener("mousemove",(e)=>{

            const rect=card.getBoundingClientRect()

            const x=e.clientX-rect.left
            const y=e.clientY-rect.top

            const centerX=rect.width/2
            const centerY=rect.height/2

            const rotateX=-(y-centerY)/18
            const rotateY=(x-centerX)/18

            card.style.transform=
            `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`

            card.style.setProperty("--x",`${x}px`)
            card.style.setProperty("--y",`${y}px`)

        })

        card.addEventListener("mouseleave",()=>{
            card.style.transform="rotateX(0) rotateY(0) scale(1)"
        })

    })

}


/* =========================================
   INIT
========================================= */

window.addEventListener("DOMContentLoaded", () => {

    loadServices()

    document.getElementById("expandBtn")?.addEventListener("click", expandViewer)
    document.getElementById("closeViewerBtn")?.addEventListener("click", closeViewer)

    document.getElementById("servicesMode")?.addEventListener("click", () => switchMode("services"))
    document.getElementById("urlMode")?.addEventListener("click", () => switchMode("url"))
document.addEventListener("keydown", (e) => {

    if(e.key === "Escape"){
        handleEscape()
    }

    if(e.key === "Enter" && currentMode === "url"){
        launchURL()
    }

})

})


/* =========================================
   IPC LISTENERS
========================================= */

if(window.electronAPI){

    window.electronAPI.onNavigate?.((url)=>{
        launchService(url)
    })

    window.electronAPI.onFocusWarning?.(()=>{
        showFocusWarning()
    })

}