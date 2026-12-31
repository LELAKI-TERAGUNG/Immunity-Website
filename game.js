// ===================================
// GAME ELEMENTS
// ===================================

const gameContainer = document.getElementById("game-container");

const player = document.getElementById("player");

const fullscreenButton = document.getElementById("expand");

const exitButton = document.getElementById("exit-fullscreen");


// ===================================
// ENTER FULLSCREEN
// ===================================

fullscreenButton.addEventListener("click", async () => {

    // Immediately expand the game
    gameContainer.classList.add("expanded");

    try {

        if (gameContainer.requestFullscreen) {

            await gameContainer.requestFullscreen();

        } else if (gameContainer.webkitRequestFullscreen) {

            await gameContainer.webkitRequestFullscreen();

        } else {

            console.log("Using window fullscreen mode.");

        }

    } catch (error) {

        // Keep the expanded view if fullscreen is blocked
        console.warn("Using backup fullscreen mode.", error);

    }

    // Return keyboard control to the game
    player.focus();

});


// ===================================
// EXIT FULLSCREEN
// ===================================

async function exitFullscreen() {

    try {

        if (document.fullscreenElement) {

            await document.exitFullscreen();

        } else if (document.webkitFullscreenElement) {

            await document.webkitExitFullscreen();

        }

    } catch (error) {

        console.warn("Unable to exit fullscreen.", error);

    }

    gameContainer.classList.remove("expanded");

    player.focus();

}

exitButton.addEventListener("click", exitFullscreen);


// ===================================
// DETECT BROWSER FULLSCREEN EXIT
// ===================================

function checkFullscreen() {

    if (
        !document.fullscreenElement &&
        !document.webkitFullscreenElement
    ) {

        gameContainer.classList.remove("expanded");

    }

}

document.addEventListener(
    "fullscreenchange",
    checkFullscreen
);

document.addEventListener(
    "webkitfullscreenchange",
    checkFullscreen
);


// ===================================
// ESCAPE KEY SUPPORT
// ===================================

function handleEscape(event) {

    if (
        event.key === "Escape" &&
        gameContainer.classList.contains("expanded") &&
        !document.fullscreenElement &&
        !document.webkitFullscreenElement
    ) {

        exitFullscreen();

    }

}

document.addEventListener("keydown", handleEscape);


// Detect Escape inside the Godot game

player.addEventListener("load", () => {

    if (player.contentDocument) {

        player.contentDocument.addEventListener(
            "keydown",
            handleEscape,
            true
        );

    }

});


// ===================================
// PAGE TRANSITION
// ===================================

const navigationLinks = document.querySelectorAll("header a");

navigationLinks.forEach(link => {

    link.addEventListener("click", event => {

        if (
            event.ctrlKey ||
            event.shiftKey ||
            event.metaKey ||
            event.altKey
        ) {
            return;
        }

        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        event.preventDefault();

        document.body.classList.add("leaving");

        setTimeout(() => {

            window.location.href = link.href;

        }, 220);

    });

});


// Restore the page when returning

window.addEventListener("pageshow", () => {

    document.body.classList.remove("leaving");

});