// Load once, after tracking.js. Keep the original three quiz scripts in place.
(() => {
  "use strict";

  // Each quiz has a different submit button and result element.
  const quizzes = [
    { number: 1, max: 11, submit: "#submitBtn", result: "#scoreText" },
    { number: 2, max: 13, submit: "#check-quiz", result: "#score-banner" },
    { number: 3, max: 11, submit: "#submit-btn", result: "#result" }
  ];
  const quiz = quizzes.find(q => document.querySelector(q.submit));
  if (!quiz) return;

  const button = document.querySelector(quiz.submit);
  const result = document.querySelector(quiz.result);
  const note = document.getElementById("attempt-note");
  if (!result || !note) return;

  // Look for the full score, such as "9 / 11". Ignore section marks and percentages.
  const format = new RegExp("(?:^|[^\\d.,-])(\\d{1,2})\\s*(?:/|out of)\\s*" + quiz.max + "\\b", "i");
  function savedScore() {
    try {
      const attempt = JSON.parse(sessionStorage.getItem("immunity-attempt-v1"));
      return attempt?.marks?.[quiz.number - 1];
    } catch {
      return undefined;
    }
  }

  function showScore() {
    const saved = savedScore();
    if (Number.isInteger(saved)) {
      note.textContent = "First score in this tab: " + saved + "/" + quiz.max +
        ". Retakes are for practice.";
      return true;
    }
    return false;
  }
  if (showScore()) return;

  let timeout;
  let retry;
  const observer = new MutationObserver(readScore);
  function readScore() {
    clearTimeout(retry);
    // Never read a hidden placeholder or progress counter.
    if (result.closest("[hidden]") || !result.getClientRects().length) {
      retry = setTimeout(readScore, 100);
      return;
    }
    const match = result.textContent.match(format);
    if (!match || Number(match[1]) > quiz.max) {
      if (result.textContent.trim()) {
        note.textContent = "Could not read the total. Please show this result to your teacher.";
      }
      return;
    }
    stopWatching();
    // A quiz script may already have recorded this score directly.
    if (showScore()) return;
    window.Immunity?.record(quiz.number, Number(match[1]));
    if (!showScore()) note.textContent = "Score not recorded. Check registration and tracking.js.";
  }

  function stopWatching() {
    observer.disconnect();
    clearTimeout(timeout);
    clearTimeout(retry);
  }

  // Capture before the normal quiz handler runs. Ignore page load and restored results.
  button.addEventListener("click", event => {
    stopWatching();
    if (showScore()) return;

    if (quiz.number === 2) {
      const empty = Array.from(document.querySelectorAll(".blank-input"))
        .find(input => !input.value.trim());
      if (empty) {
        event.preventDefault();
        event.stopImmediatePropagation();
        note.textContent = "Complete all nine blanks before checking your answers.";
        empty.focus();
        empty.setCustomValidity("Fill in this blank first.");
        empty.reportValidity();
        empty.addEventListener("input", () => empty.setCustomValidity(""), { once: true });
        return;
      }
    }

    // A rejected submission does not write a result. Stop waiting after a short delay.
    observer.observe(result, { childList: true, characterData: true, subtree: true });
    timeout = setTimeout(stopWatching, 5000);
  }, true);

  document.addEventListener("click", event => {
    if (event.target.closest("#resetBtn, #reset-quiz, #reset-quiz-two, #reset-btn, #reset-part-two")) {
      stopWatching();
    }
  }, true);
})();
