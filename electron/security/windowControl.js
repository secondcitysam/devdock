function applyWindowSecurity(win, app) {

    win.setMenuBarVisibility(false)

    win.setFullScreen(true)

    win.setResizable(false)

    win.setMinimizable(false)

    win.setMaximizable(false)

    win.on("leave-full-screen", () => {

        console.log("Fullscreen exited — terminating app")

        app.quit()

    })

}

module.exports = {
    applyWindowSecurity
}