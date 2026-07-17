function applyKeyboardSecurity(win) {

    win.webContents.on("before-input-event", (event, input) => {

        const key = input.key.toLowerCase()

        // ✅ ALWAYS allow ESC (IMPORTANT)
        if (key === "escape") {
            return
        }

        // 🔒 Block only risky combinations
        if (input.control || input.meta) {

            const blocked = [
                "c", // copy
                "v", // paste
                "x", // cut
                "a", // select all
                "s", // save
                "i", // dev tools
                "u"  // view source
            ]

            if (blocked.includes(key)) {
                event.preventDefault()
                console.log("Blocked shortcut:", key)
            }
        }

        // ❌ DO NOT block TAB globally (breaks UI)
        // ❌ DO NOT block normal typing

    })

}

module.exports = {
    applyKeyboardSecurity
}