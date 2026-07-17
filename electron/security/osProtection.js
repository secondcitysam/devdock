function applyOSProtection(win) {

    win.setContentProtection(true)

    win.webContents.session.on("will-download", (event) => {

        console.log("Download blocked")

        event.preventDefault()

    })

}

module.exports = {
    applyOSProtection
}