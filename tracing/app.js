const guides = {
  A: "M160 65 L55 215 | M160 65 L265 215 | M95 158 H225",
  B: "M84 65 V215 | M84 65 H160 C245 65 245 137 160 137 H84 | M84 137 H160 C258 137 258 215 160 215 H84",
  C: "M239 88 C216 65 185 65 158 65 C50 65 50 215 158 215 C185 215 216 215 239 192",
  D: "M84 65 V215 | M84 65 H150 C270 65 270 215 150 215 H84",
  E: "M85 65 V215 | M85 65 H235 | M85 140 H212 | M85 215 H235",
  F: "M85 65 V215 | M85 65 H235 | M85 140 H212",
  G: "M237 88 C213 65 185 65 158 65 C50 65 50 215 158 215 C200 215 223 204 241 185 V145 H172",
  H: "M82 65 V215 | M238 65 V215 | M82 140 H238",
  I: "M160 65 V215 | M103 65 H217 | M103 215 H217",
  J: "M228 65 V167 C228 231 94 235 85 178 | M119 65 H228",
  K: "M82 65 V215 | M237 65 L82 157 | M153 115 L245 215",
  L: "M85 65 V215 | M85 215 H235",
  M: "M65 65 V215 | M65 65 L160 177 L255 65 | M255 65 V215",
  N: "M80 65 V215 | M80 65 L240 215 | M240 65 V215",
  O: "M160 65 C45 65 45 215 160 215 C275 215 275 65 160 65 Z",
  P: "M85 65 V215 | M85 65 H165 C264 65 264 147 165 147 H85",
  Q: "M160 65 C45 65 45 215 160 215 C275 215 275 65 160 65 Z | M183 170 L248 226",
  R: "M85 65 V215 | M85 65 H165 C264 65 264 143 165 143 H85 | M159 143 L242 215",
  S: "M228 88 C196 48 87 59 87 106 C87 155 233 122 233 174 C233 226 120 228 82 190",
  T: "M69 65 H251 | M160 65 V215",
  U: "M81 65 V148 C81 239 239 239 239 148 V65",
  V: "M61 65 L160 215 L259 65",
  W: "M45 65 L101 215 L160 98 L219 215 L275 65",
  X: "M78 65 L242 215 | M242 65 L78 215",
  Y: "M68 65 L160 143 | M252 65 L160 143 | M160 143 V215",
  Z: "M79 65 H241 L79 215 H241",
};

const board = document.querySelector("#board");
const context = board.getContext("2d");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const clear = document.querySelector("#clear");
const status = document.querySelector("#status");
const letters = Object.keys(guides);
const paths = letters.map((letter) => guides[letter].split(" | ").map((data) => {
  const geometry = document.createElementNS("http://www.w3.org/2000/svg", "path");
  geometry.setAttribute("d", data);
  const length = geometry.getTotalLength();
  const segments = Math.ceil(length / 10);
  return {
    outline: new Path2D(data),
    points: Array.from({ length: segments + 1 }, (_, index) => geometry.getPointAtLength(length * index / segments)),
  };
}));
const buttons = letters.map((letter, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = letter;
  button.lang = "en";
  button.addEventListener("click", () => selectLetter(index));
  document.querySelector("#letters").append(button);
  return button;
});

const width = 320;
const height = 280;
context.scale(board.width / width, board.height / height);
context.lineCap = "round";
context.lineJoin = "round";

let selected = 0;
let completed = 0;
let activePointer = null;
let lastPoint = null;
let checkpoint = 0;
let wentOutside = false;
const tolerance = 21;

function drawGuide(showMarker = true) {
  context.clearRect(0, 0, width, height);
  context.strokeStyle = "#e2d5b7";
  context.lineWidth = 1;
  [65, 140, 215].forEach((y) => {
    context.setLineDash(y === 140 ? [5, 6] : []);
    context.beginPath();
    context.moveTo(17, y);
    context.lineTo(width - 17, y);
    context.stroke();
  });
  context.setLineDash([]);
  const strokes = paths[selected];
  strokes.forEach(({ outline }, index) => {
    context.lineWidth = 29;
    context.strokeStyle = index === completed ? "#cdbcf0" : "#e8e0f5";
    context.stroke(outline);
  });
  context.setLineDash([1, 6]);
  context.lineWidth = 2;
  context.strokeStyle = "#9783bf";
  strokes.forEach(({ outline }) => context.stroke(outline));
  context.setLineDash([]);
  context.lineWidth = 12;
  context.strokeStyle = "#5541a7";
  strokes.slice(0, completed).forEach(({ outline }) => context.stroke(outline));
  if (!showMarker || completed === strokes.length) return;

  const { points } = strokes[completed];
  const start = points[0];
  const tip = points[Math.min(4, points.length - 1)];
  const beforeTip = points[Math.min(3, points.length - 2)];
  const angle = Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x);
  context.fillStyle = "#49389a";
  context.beginPath();
  context.moveTo(tip.x, tip.y);
  for (const offset of [-0.55, 0.55]) {
    context.lineTo(tip.x - 17 * Math.cos(angle + offset), tip.y - 17 * Math.sin(angle + offset));
  }
  context.fill();
  context.beginPath();
  context.arc(start.x, start.y, 14, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#fff";
  context.font = "bold 16px system-ui";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(completed + 1, start.x, start.y);
}

function stopDrawing(event) {
  if (event && event.pointerId !== activePointer) return;
  const pointer = activePointer;
  activePointer = null;
  lastPoint = null;
  if (pointer !== null && board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
}

function resetBoard() {
  stopDrawing();
  completed = 0;
  drawGuide();
  status.textContent = `${letters[selected]} · 1かくめ / ${paths[selected].length}かく`;
  clear.disabled = true;
}

function selectLetter(index) {
  selected = index;
  buttons.forEach((button, position) => button.setAttribute("aria-pressed", position === index));
  previous.disabled = index === 0;
  next.disabled = index === letters.length - 1;
  board.setAttribute("aria-label", `大文字 ${letters[index]} のお手本`);
  resetBoard();
}

function pointerPoint(event) {
  const bounds = board.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * width / bounds.width,
    y: (event.clientY - bounds.top) * height / bounds.height,
  };
}

function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function drawPoint(point) {
  context.beginPath();
  if (lastPoint) {
    const { points } = paths[selected][completed];
    const steps = Math.ceil(distance(lastPoint, point) / 5);
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      const sample = {
        x: lastPoint.x + (point.x - lastPoint.x) * fraction,
        y: lastPoint.y + (point.y - lastPoint.y) * fraction,
      };
      // Check nearby points in order, even when the browser skips a move event.
      while (checkpoint + 1 < points.length &&
        distance(sample, points[checkpoint + 1]) <= 10 &&
        distance(sample, points[checkpoint + 1]) < distance(sample, points[checkpoint])) {
        checkpoint++;
      }
      if (distance(sample, points[checkpoint]) > tolerance) wentOutside = true;
    }
    context.moveTo(lastPoint.x, lastPoint.y);
    context.lineTo(point.x, point.y);
    context.strokeStyle = "#5541a7";
    context.lineWidth = 12;
    context.stroke();
  } else {
    context.arc(point.x, point.y, 6, 0, Math.PI * 2);
    context.fillStyle = "#5541a7";
    context.fill();
  }
  lastPoint = point;
}

board.addEventListener("pointerdown", (event) => {
  if (activePointer !== null || event.button !== 0 || completed === paths[selected].length) return;
  const point = pointerPoint(event);
  if (distance(point, paths[selected][completed].points[0]) > tolerance) {
    status.textContent = "すうじの ところから はじめよう";
    return;
  }
  checkpoint = 0;
  wentOutside = false;
  activePointer = event.pointerId;
  board.setPointerCapture(activePointer);
  drawGuide(false);
  drawPoint(point);
  clear.disabled = false;
});
board.addEventListener("pointermove", (event) => {
  if (event.pointerId === activePointer) drawPoint(pointerPoint(event));
});
board.addEventListener("pointerup", (event) => {
  if (event.pointerId !== activePointer) return;
  const end = pointerPoint(event);
  drawPoint(end);
  const { points } = paths[selected][completed];
  const passed = !wentOutside && checkpoint >= points.length - 2 && distance(end, points.at(-1)) <= tolerance;
  stopDrawing(event);
  if (passed) {
    completed++;
    status.textContent = completed === paths[selected].length
      ? `${letters[selected]} が かけたよ！`
      : `${letters[selected]} · ${completed + 1}かくめ / ${paths[selected].length}かく`;
  } else {
    status.textContent = "もういちど、やじるしの むきに なぞろう";
  }
  clear.disabled = completed === 0;
  drawGuide();
});
function cancelStroke(event) {
  if (event.pointerId !== activePointer) return;
  stopDrawing(event);
  clear.disabled = completed === 0;
  drawGuide();
}
board.addEventListener("pointercancel", cancelStroke);
board.addEventListener("lostpointercapture", cancelStroke);
previous.addEventListener("click", () => selectLetter(selected - 1));
next.addEventListener("click", () => selectLetter(selected + 1));
clear.addEventListener("click", resetBoard);
selectLetter(0);
