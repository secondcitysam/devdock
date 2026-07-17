function applyNavigationSecurity(win, allowedDomains) {

    const contents = win.webContents

    /* Block new windows */

    contents.setWindowOpenHandler(() => {

        return { action: "deny" }

    })

    /* Block external navigation */

    contents.on("will-navigate", (event, url) => {

        try {

            const parsed = new URL(url)

            if (!allowedDomains.includes(parsed.hostname)) {

                console.log("Blocked navigation:", url)

                event.preventDefault()

            }

        } catch {

            event.preventDefault()

        }

    })

    /* Block redirects */

    contents.on("will-redirect", (event, url) => {

        try {

            const parsed = new URL(url)

            if (!allowedDomains.includes(parsed.hostname)) {

                console.log("Blocked redirect:", url)

                event.preventDefault()

            }

        } catch {

            event.preventDefault()

        }

    })

    /* Block external protocols */

    contents.on("will-frame-navigate", (event, url) => {

        if (!url.startsWith("http")) {

            console.log("Blocked protocol:", url)

            event.preventDefault()

        }

    })

}

module.exports = {

    applyNavigationSecurity

}