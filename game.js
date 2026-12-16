const POINTS_PER_CHECK = 1;
const LIST_EXIT_MS = 600; // Keep in sync with the .leaving animation in style.css.

const pointsEl = document.getElementById("points");
const slotEl = document.getElementById("list-slot");

let points = 0;
let queue = [];
let lastList = null;

const completionBonus = (list) => list.items.length;

function shuffle(source) {
  const result = [...source];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Deals every list once in random order, then reshuffles.
function nextList() {
  if (queue.length === 0) {
    queue = shuffle(LISTS);
    // Don't show the same list twice in a row across a reshuffle.
    if (queue.length > 1 && queue[0] === lastList) queue.push(queue.shift());
  }
  lastList = queue.shift();
  return lastList;
}

function addPoints(amount) {
  points += amount;
  pointsEl.textContent = points.toLocaleString("en");
}

function showNextList({ focus = false } = {}) {
  const list = nextList();
  const bonus = completionBonus(list);
  let remaining = list.items.length;

  const card = document.createElement("section");
  card.className = "card";

  const title = document.createElement("h1");
  title.id = "list-title";
  card.setAttribute("aria-labelledby", title.id);
  const reward = document.createElement("span");
  reward.className = "reward";
  reward.textContent = `(+${bonus} pts)`;
  title.append(list.title, " ", reward);

  const itemsEl = document.createElement("ul");
  for (const text of list.items) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const textEl = document.createElement("span");
    textEl.textContent = text;
    label.append(checkbox, textEl);

    // Checks are permanent, so a box can't be toggled for endless points.
    let done = false;
    checkbox.addEventListener("click", (event) => {
      if (done) {
        event.preventDefault();
        return;
      }
      done = true;
      checkbox.setAttribute("aria-disabled", "true");
      addPoints(POINTS_PER_CHECK);
      remaining--;
      if (remaining === 0) {
        addPoints(bonus);
        card.classList.add("leaving");
        setTimeout(() => showNextList({ focus: true }), LIST_EXIT_MS);
      }
    });

    const item = document.createElement("li");
    item.append(label);
    itemsEl.append(item);
  }

  card.append(title, itemsEl);
  slotEl.replaceChildren(card);
  // Keeps keyboard players in the list when the old one is removed.
  if (focus) card.querySelector("input").focus({ preventScroll: true });
}

showNextList();
