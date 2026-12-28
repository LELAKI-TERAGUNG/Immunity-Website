/* =================================
   SELECT GAME ELEMENTS
================================= */

const game = document.getElementById("godot-game");

const fullscreenButton =
    document.getElementById("fullscreen-button");

const backButton =
    document.getElementById("back-button");


/* =================================
   CLICK SOUND
================================= */

const clickSound = new Audio("assets/click.wav");

clickSound.volume = 0.5;

function playClickSound() {

    let soundEnabled = true;

    try {

        soundEnabled =
            localStorage.getItem("immunity-sound") !== "off";

    } catch (error) {

        console.warn("Sound preference unavailable.");

    }

    if (!soundEnabled) return;

    clickSound.currentTime = 0;

    clickSound.play().catch(() => {});

}


/* =================================
   FULLSCREEN GAME
================================= */

fullscreenButton.addEventListener("click", async () => {

    playClickSound();

    try {

        if (game.requestFullscreen &&
            document.fullscreenEnabled) {

            await game.requestFullscreen();

            game.focus();

        } else {

            window.open("game/index.html", "_blank");

        }

    } catch (error) {

        console.warn("Fullscreen unavailable.", error);

        alert("Fullscreen is unavailable in this browser.");

    }

});


/* =================================
   RETURN KEYBOARD CONTROL TO GAME
================================= */

game.addEventListener("load", () => {

    game.focus();

});


/* =================================
   BACK BUTTON TRANSITION
================================= */

backButton.addEventListener("click", (event) => {

    // Preserve normal browser shortcuts.

    if (
        event.ctrlKey ||
        event.shiftKey ||
        event.metaKey ||
        event.altKey
    ) {
        return;
    }

    event.preventDefault();

    playClickSound();

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    document.body.classList.add("page-exit");

    setTimeout(() => {

        window.location.href = "level-two.html";

    }, reducedMotion ? 0 : 400);

});


/* =================================
   RESTORE PAGE WHEN RETURNING
================================= */

window.addEventListener("pageshow", () => {

    document.body.classList.remove("page-exit");

});

/* =================================
   GO TO FINAL EXAMINATION
================================= */

const examButton =
    document.getElementById("exam-button");

examButton.addEventListener("click", (event) => {

    if (
        event.ctrlKey ||
        event.shiftKey ||
        event.metaKey ||
        event.altKey
    ) {
        return;
    }

    event.preventDefault();

    // Play existing click sound

    playClickSound();

    // Check animation preference

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // Start page transition

    document.body.classList.add("page-exit");

    // Open examination page

    setTimeout(() => {

        window.location.href = "final-examination.html";

    }, reducedMotion ? 0 : 400);

});