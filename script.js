const SECONDS = 20;                       // time for each question
const app = document.getElementById("app");
const live = document.getElementById("live");

let order = [];      // the questions, shuffled
let picks = [];      // the option chosen for each question: a number, "late", or undefined
let left = [];       // seconds left for each question
let now = 0;         // the question on screen
let timer = null;

// Turn < and > into safe text so "<nav>" shows as words, not as a real tag.
const safe = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Fisher-Yates shuffle: walk backwards and swap each item with a random earlier one.
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const score = () => picks.filter((pick, i) => pick === order[i].answer).length;

// localStorage can be blocked, so reading and writing are both protected.
function readBest() { try { return Number(localStorage.getItem("pencil-quiz-best")) || 0; } catch { return 0; } }
function saveBest(value) { try { localStorage.setItem("pencil-quiz-best", value); } catch { /* the quiz still works */ } }

function showStart() {
  const best = readBest();
  app.innerHTML = `
    <h1>Pencil Quiz</h1>
    <p>${QUESTIONS.length} questions on HTML, CSS and JavaScript. You have ${SECONDS} seconds for each one. Answer before the pencil runs out.</p>
    ${best ? `<p>Your best score: <strong>${best} of ${QUESTIONS.length}</strong></p>` : ""}
    <button class="button" id="start">Start the quiz</button>`;
  document.getElementById("start").onclick = start;
}

function start() {
  order = shuffle(QUESTIONS);
  picks = Array(order.length).fill(undefined);
  left = Array(order.length).fill(SECONDS);
  now = 0;
  showQuestion();
}

function showQuestion() {
  const item = order[now];
  app.innerHTML = `
    <div class="top"><span>Question ${now + 1} of ${order.length}</span><span id="clock"></span></div>
    <div class="pencil" id="pencil" aria-hidden="true"><div class="body"></div><div class="tip"></div></div>
    <h2>${safe(item.q)}</h2>
    <div class="options">${item.options.map((text, i) =>
      `<button class="option" data-i="${i}"><span class="mark">${"ABCD"[i]}</span><span>${safe(text)}</span></button>`).join("")}</div>
    <p class="why" id="why"></p>
    <div class="row">
      <button class="button plain" id="back" ${now === 0 ? "disabled" : ""}>Back</button>
      <button class="button" id="next">${now === order.length - 1 ? "See my score" : "Next"}</button>
    </div>`;
  app.querySelector(".options").onclick = event => {
    const button = event.target.closest(".option");
    if (button) choose(Number(button.dataset.i));
  };
  document.getElementById("back").onclick = () => move(-1);
  document.getElementById("next").onclick = () => move(1);
  drawClock();
  if (picks[now] === undefined) runTimer(); else showFeedback();
  app.focus();
}

function runTimer() {
  document.getElementById("next").disabled = true;    // answer first
  const end = Date.now() + left[now] * 1000;          // a real end time stays right in a slow tab
  timer = setInterval(() => {
    left[now] = Math.max(0, (end - Date.now()) / 1000);
    drawClock();
    if (left[now] === 0) choose("late");
  }, 100);
}

function drawClock() {
  document.getElementById("clock").textContent = `${Math.ceil(left[now])}s`;
  const pencil = document.getElementById("pencil");
  pencil.firstElementChild.style.width = `${left[now] / SECONDS * 100}%`;
  pencil.classList.toggle("low", left[now] <= 5);
}

function choose(pick) {
  if (picks[now] !== undefined) return;               // only the first answer counts
  clearInterval(timer);
  picks[now] = pick;
  showFeedback();
  live.textContent = document.getElementById("why").textContent;
  document.getElementById("next").focus();
}

function showFeedback() {
  const item = order[now], pick = picks[now];
  app.querySelectorAll(".option").forEach((button, i) => {
    button.disabled = true;
    if (i === item.answer) { button.classList.add("right"); button.firstElementChild.textContent = "✓"; }
    else if (i === pick) { button.classList.add("wrong"); button.firstElementChild.textContent = "✕"; }
  });
  const word = pick === "late" ? "Time is up." : pick === item.answer ? "Correct." : "Not this one.";
  document.getElementById("why").innerHTML = `<strong>${word}</strong> ${safe(item.why)}`;
  document.getElementById("next").disabled = false;
}

function move(step) {
  clearInterval(timer);                               // the time left on this question is kept
  now += step;
  if (now === order.length) showResult(); else showQuestion();
}

function showResult() {
  const total = score(), isBest = total > readBest();
  if (isBest) saveBest(total);
  const line = total === order.length ? "Every answer was right." : total >= 7 ? "Strong work. Check the ones you missed." : "Read the answers below, then try again.";
  app.innerHTML = `
    <p style="margin:0">Your score</p>
    <div class="score">${total}/${order.length}</div>
    <p>${line}${isBest ? " This is your new best." : ""}</p>
    <button class="button" id="again">Try again</button>
    <ol class="review">${order.map((item, i) => {
      const good = picks[i] === item.answer;
      const yours = picks[i] === "late" ? "No answer" : item.options[picks[i]];
      return `<li><b>${safe(item.q)}</b><span class="${good ? "good" : "bad"}">${good ? "✓" : "✕"} ${safe(yours)}</span>${good ? "" : `<br>Right answer: ${safe(item.options[item.answer])}`}</li>`;
    }).join("")}</ol>`;
  document.getElementById("again").onclick = start;
  app.focus();
}

// Keyboard: press A, B, C, D or 1 to 4 to answer.
document.addEventListener("keydown", event => {
  if (!app.querySelector(".option") || event.ctrlKey || event.metaKey || event.altKey) return;
  const i = Math.max("abcd".indexOf(event.key.toLowerCase()), "1234".indexOf(event.key));
  if (i >= 0) choose(i);
});

showStart();
