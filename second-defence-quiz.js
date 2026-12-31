(() => {
  "use strict";

  /* =================================
     SELECT ELEMENTS
  ================================= */

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const storageKey = "second-defence-quiz-progress-v1";

  const firstStage = $("#stage-one");
  const secondStage = $("#stage-two");

  let stage = 1;
  let locked = false;
  let submitted = false;

  const reduceMotion = () =>
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;


  /* =================================
     PIXEL ARCADE CLICK SOUND
  ================================= */

  let audio;

  function playQuizClick() {

    // Follow the main website sound setting

    try {

      if (
        localStorage.getItem("immunity-sound") === "off"
      ) {
        return false;
      }

    } catch (_) {}

    try {

      const AudioEngine =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioEngine) return false;

      audio ??= new AudioEngine();

      if (audio.state !== "running") {
        audio.resume().catch(() => {});
      }

      const tone = audio.createOscillator();

      const volume = audio.createGain();

      const now = audio.currentTime;

      // Arcade sound type

      tone.type = "triangle";

      // Sound frequency

      tone.frequency.setValueAtTime(840, now);

      tone.frequency.exponentialRampToValueAtTime(
        320,
        now + 0.065
      );

      // Sound volume

      volume.gain.setValueAtTime(0, now);

      volume.gain.linearRampToValueAtTime(
        0.11,
        now + 0.004
      );

      volume.gain.exponentialRampToValueAtTime(
        0.0001,
        now + 0.075
      );

      tone.connect(volume);

      volume.connect(audio.destination);

      tone.start(now);

      tone.stop(now + 0.08);

      return true;

    } catch (_) {

      return false;

    }

  }


  /* =================================
     APPLY SOUND TO BUTTONS
  ================================= */

  document.addEventListener("click", event => {

    const control = event.target.closest(
      'button:enabled, input[type="radio"]:enabled, a[href]'
    );

    if (
      !control ||
      event.defaultPrevented ||
      !playQuizClick()
    ) {
      return;
    }

    // Allow sound to finish before changing pages

    if (
      control.tagName !== "A" ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      control.target ||
      control.hasAttribute("download") ||
      !control.getAttribute("href").endsWith(".html")
    ) {
      return;
    }

    event.preventDefault();

    window.setTimeout(() => {

      window.location.assign(control.href);

    }, 100);

  });


  /* =================================
     SAVE QUIZ PROGRESS
  ================================= */

  function saveProgress() {

    try {

      const answers = {};

      $$("#second-line-quiz input[type=radio]")
        .forEach(input => {

          if (input.checked) {
            answers[input.name] = input.value;
          }

        });

      const blanks = $$(".blank-input")
        .map(input => input.value);

      const essays = $$(".essay-box")
        .map(input => input.value);

      sessionStorage.setItem(

        storageKey,

        JSON.stringify({
          answers,
          blanks,
          essays,
          stage,
          submitted
        })

      );

    } catch (_) {

      // Quiz remains usable without browser storage

    }

  }


  /* =================================
     UPDATE PROGRESS BAR
  ================================= */

  function updateProgress() {

    const answeredRadioQuestions =
      $$("#second-line-quiz .question-card[data-tf]")

        .filter(card =>
          $("input[type=radio]:checked", card)
        )

        .length;

    const answeredBlanks = $$(".blank-input")

      .filter(input => input.value.trim())

      .length;

    const total =
      answeredRadioQuestions + answeredBlanks;

    $("#progress-label").textContent =
      total + " / 13 answers";

    $("#quest-progress").value = total;

    $("#stage-label").textContent =
      stage === 1
        ? "STAGE 1 OF 2"
        : "STAGE 2 OF 2";

    saveProgress();

  }


  /* =================================
     PAGE TRANSITION
  ================================= */

  function changeStage(nextStage) {

    if (locked || nextStage === stage) {
      return;
    }

    // Complete all four questions first

    if (nextStage === 2) {

      const answered =
        $$("#stage-one input[type=radio]:checked")
          .length;

      if (answered !== 4) {

        $("#stage-one-message").textContent =
          "Choose TRUE or FALSE for all four scenes before continuing.";

        $("#stage-one-message").className =
          "feedback incorrect";

        return;

      }

      $("#stage-one-message").textContent = "";

      $("#stage-one-message").className =
        "feedback";

    }

    const oldPanel =
      stage === 1 ? firstStage : secondStage;

    const newPanel =
      nextStage === 1 ? firstStage : secondStage;


    function revealNextStage() {

      oldPanel.hidden = true;

      oldPanel.classList.remove("stage-leave");

      newPanel.hidden = false;

      newPanel.classList.remove("stage-enter");

      stage = nextStage;

      updateProgress();

      // Play entrance animation

      if (!reduceMotion()) {

        void newPanel.offsetWidth;

        newPanel.classList.add("stage-enter");

      }

      // Return to the top of the page

      window.scrollTo({

        top: 0,

        behavior: reduceMotion()
          ? "auto"
          : "smooth"

      });

      const heading =
        nextStage === 1
          ? $("#stage-one-title")
          : $("#stage-two-title");

      heading.focus({
        preventScroll: true
      });

      locked = false;

    }

    // Play exit animation

    if (reduceMotion()) {

      revealNextStage();

    } else {

      locked = true;

      oldPanel.classList.remove("stage-enter");

      oldPanel.classList.add("stage-leave");

      window.setTimeout(
        revealNextStage,
        240
      );

    }

  }


  /* =================================
     NORMALISE STUDENT ANSWERS
  ================================= */

  function normalizeAnswer(value) {

    return value

      .trim()

      .toLowerCase()

      .replace(/[’‘]/g, "'")

      .replace(/[.,!?;:]/g, "")

      .replace(/\s+/g, " ");

  }


  /* =================================
     CHECK QUIZ ANSWERS
  ================================= */

  function checkQuiz(scroll = true) {

    let score = 0;

    let total = 0;

    let unanswered = 0;


    /* ===============================
       STAGE 1 — TRUE OR FALSE
    =============================== */

    $$("#second-line-quiz .question-card[data-tf]")

      .forEach(card => {

        total++;

        const selected = $(
          'input[type="radio"]:checked',
          card
        );

        const feedback = $(".feedback", card);


        // Unanswered question

        if (!selected) {

          unanswered++;

          feedback.className =
            "feedback incorrect";

          feedback.textContent =
            "Choose TRUE or FALSE.";

          return;

        }


        // Correct answer

        if (selected.value === card.dataset.tf) {

          score++;

          feedback.className =
            "feedback correct";

          feedback.textContent =
            "✓ CORRECT! " + card.dataset.exp;

        } else {

          // Incorrect answer

          feedback.className =
            "feedback incorrect";

          feedback.textContent =
            "✗ TRY AGAIN. " + card.dataset.exp;

        }

      });


    /* ===============================
       STAGE 2 — FILL IN THE BLANK
    =============================== */

    for (
      let questionNumber = 1;
      questionNumber <= 4;
      questionNumber++
    ) {

      const feedback = $(
        "#fib-fb-" + questionNumber
      );

      const card =
        feedback.closest(".question-card");

      const inputs = $$(".blank-input", card);

      let allCorrect = true;

      const missed = [];


      inputs.forEach((input, index) => {

        total++;

        const acceptedAnswers =
          input.dataset.answers

            .split(",")

            .map(normalizeAnswer);

        const answer =
          normalizeAnswer(input.value);

        if (!answer) {
          unanswered++;
        }


        // Correct answer

        if (acceptedAnswers.includes(answer)) {

          score++;

          input.classList.add(
            "answer-correct"
          );

          input.classList.remove(
            "answer-incorrect"
          );

        } else {

          // Incorrect answer

          allCorrect = false;

          input.classList.add(
            "answer-incorrect"
          );

          input.classList.remove(
            "answer-correct"
          );

          const label =
            String.fromCharCode(97 + index);

          missed.push(
            "(" + label + ") " +
            acceptedAnswers.join(" / ")
          );

        }

      });


      // Display feedback

      feedback.className =
        "feedback " +
        (allCorrect ? "correct" : "incorrect");

      feedback.textContent = allCorrect

        ? "✓ STAGE CLEARED! All biological terms are correct."

        : "✗ Review these terms: " +
          missed.join(", ");

    }


    /* ===============================
       FINAL SCORE
    =============================== */

    submitted = true;

    const banner = $("#score-banner");

    banner.style.display = "block";

    const percentage =
      Math.round((score / total) * 100);

    let performanceMessage;

    if (percentage >= 90) {

      performanceMessage = "EXCELLENT!";

    } else if (percentage >= 70) {

      performanceMessage = "GOOD JOB!";

    } else if (percentage >= 50) {

      performanceMessage = "KEEP PRACTISING!";

    } else {

      performanceMessage = "DON'T GIVE UP!";

    }

    banner.textContent =

      performanceMessage +

      "\n\nQUEST SCORE: " +

      score + " / " + total + " MARKS" +

      "\n\n" + percentage + "%" +

      (unanswered
        ? "\n" + unanswered +
          " answer(s) still blank."
        : "") +

      "\n\nUse the Quest Scrolls to check your essay answers.";


    // Show navigation buttons

    $("#quiz-finish").hidden = false;

    saveProgress();


    // Automatically move towards score

    if (scroll) {

      banner.scrollIntoView({

        behavior: reduceMotion()
          ? "auto"
          : "smooth",

        block: "center"

      });

    }

  }


  /* =================================
     CLEAR OLD MARKING AFTER EDITING
  ================================= */

  function clearFeedback() {

    if (!submitted) return;

    submitted = false;

    $$(".feedback").forEach(feedback => {

      feedback.className = "feedback";

      feedback.textContent = "";

    });

    $$(".blank-input").forEach(input => {

      input.classList.remove(
        "answer-correct",
        "answer-incorrect"
      );

    });

    $("#score-banner").style.display = "none";

    $("#quiz-finish").hidden = true;

  }


  /* =================================
     RESET ENTIRE QUIZ
  ================================= */

  function resetQuiz() {

    if (locked) return;

    // Reset True or False

    $$("#second-line-quiz input[type=radio]")

      .forEach(input => {

        input.checked = false;

      });


    // Reset fill-in-the-blank questions

    $$(".blank-input").forEach(input => {

      input.value = "";

      input.classList.remove(
        "answer-correct",
        "answer-incorrect"
      );

    });


    // Reset essay questions

    $$(".essay-box").forEach(input => {

      input.value = "";

    });


    // Remove feedback

    $$(".feedback").forEach(feedback => {

      feedback.className = "feedback";

      feedback.textContent = "";

    });


    // Close marking guides

    $$(".model-answer").forEach(answer => {

      answer.hidden = true;

    });

    $$(".scroll-btn").forEach(button => {

      button.setAttribute(
        "aria-expanded",
        "false"
      );

      button.textContent =
        "OPEN QUEST SCROLL (MARKING GUIDE)";

    });


    // Remove score

    $("#score-banner").style.display = "none";

    $("#score-banner").textContent = "";

    $("#quiz-finish").hidden = true;

    $("#stage-one-message").textContent = "";

    $("#stage-one-message").className =
      "feedback";

    submitted = false;


    // Remove saved progress

    try {

      sessionStorage.removeItem(storageKey);

    } catch (_) {}


    // Return to Stage 1

    if (stage === 2) {

      changeStage(1);

    } else {

      window.scrollTo({

        top: 0,

        behavior: reduceMotion()
          ? "auto"
          : "smooth"

      });

    }

    updateProgress();

  }


  /* =================================
     NAVIGATION BUTTONS
  ================================= */

  $("#go-stage-two").addEventListener(
    "click",
    () => {

      changeStage(2);

    }
  );


  $("#back-stage-one").addEventListener(
    "click",
    () => {

      changeStage(1);

    }
  );


  $("#check-quiz").addEventListener(
    "click",
    () => {

      checkQuiz();

    }
  );


  $("#reset-quiz").addEventListener(
    "click",
    resetQuiz
  );


  $("#reset-quiz-two").addEventListener(
    "click",
    resetQuiz
  );


  /* =================================
     DETECT STUDENT ANSWERS
  ================================= */

  // Fill-in-the-blank questions

  $$(".blank-input").forEach(input => {

    input.addEventListener("input", () => {

      clearFeedback();

      updateProgress();

    });

  });


  // True or False questions

  $$("#second-line-quiz input[type=radio]")

    .forEach(input => {

      input.addEventListener("change", () => {

        clearFeedback();

        updateProgress();

        $("#stage-one-message").textContent = "";

        $("#stage-one-message").className =
          "feedback";

      });

    });


  // Save essay answers automatically

  $$(".essay-box").forEach(input => {

    input.addEventListener(
      "input",
      saveProgress
    );

  });


  /* =================================
     BOSS STAGE — MARKING GUIDE
  ================================= */

  $$(".scroll-btn").forEach(button => {

    const oldOnclick =
      button.getAttribute("onclick") || "";

    const match = oldOnclick.match(
      /toggleModelAnswer\('([^']+)'\)/
    );

    if (match) {

      button.dataset.answer = match[1];

    }

    button.removeAttribute("onclick");

    const answer = document.getElementById(
      button.dataset.answer
    );

    if (!answer) return;


    // Hide marking guide initially

    answer.hidden = true;

    button.setAttribute(
      "aria-expanded",
      "false"
    );


    // Open or close marking guide

    button.addEventListener("click", () => {

      answer.hidden = !answer.hidden;

      button.setAttribute(
        "aria-expanded",
        String(!answer.hidden)
      );

      if (answer.hidden) {

        button.textContent =
          "OPEN QUEST SCROLL (MARKING GUIDE)";

      } else {

        button.textContent =
          "CLOSE QUEST SCROLL";

      }

    });

  });


  /* =================================
     RESTORE SAVED PROGRESS
  ================================= */

  try {

    const saved = JSON.parse(

      sessionStorage.getItem(storageKey)
      || "null"

    );


    if (saved) {

      // Restore True or False

      for (const [name, value] of
        Object.entries(saved.answers || {})) {

        const radio = $(

          'input[name="' +

          CSS.escape(name) +

          '"][value="' +

          CSS.escape(value) +

          '"]'

        );

        if (radio) {

          radio.checked = true;

        }

      }


      // Restore fill-in-the-blank answers

      $$(".blank-input")

        .forEach((input, index) => {

          input.value =
            saved.blanks?.[index] || "";

        });


      // Restore essay answers

      $$(".essay-box")

        .forEach((input, index) => {

          input.value =
            saved.essays?.[index] || "";

        });


      // Restore submission state

      submitted = Boolean(saved.submitted);


      // Restore current stage

      if (
        saved.stage === 2 &&
        $$("#stage-one input[type=radio]:checked")
          .length === 4
      ) {

        firstStage.hidden = true;

        secondStage.hidden = false;

        stage = 2;

      }

    }

  } catch (_) {

    // Start a fresh quiz if saved data is unavailable

  }


  /* =================================
     INITIALISE QUIZ
  ================================= */

  updateProgress();

  if (submitted) {

    checkQuiz(false);

  }

})();