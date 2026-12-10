"use strict";

const $ = (selector) => document.querySelector(selector);
const controls = $("#controls");

const freshGame = () => ({
  inning: 1,
  half: "top",
  balls: 0,
  strikes: 0,
  outs: 0,
  away: 0,
  home: 0,
  bases: [false, false, false],
  waitingForSwing: false,
  pitchName: "",
  stats: { atBats: 0, hits: 0, homeRuns: 0, rbi: 0, battersFaced: 0, earnedRuns: 0, inningsPitched: 0 },
});

let game = freshGame();
let lastCall = "First pitch coming up. Set your timing, rookie.";

const random = (max) => Math.floor(Math.random() * max);
const battingForPlayer = () => game.half === "top";

function setMessage(title, description, call) {
  $("#play-title").textContent = title;
  $("#play-description").textContent = description;
  if (call) {
    lastCall = call;
    $("#play-by-play").innerHTML = `<span class="pbp-icon">✦</span><span>${call}</span>`;
  }
}

function button(label, action, className = "") {
  const element = document.createElement("button");
  element.className = `game-button ${className}`.trim();
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", action);
  controls.append(element);
}

function renderControls() {
  controls.replaceChildren();
  if (game.waitingForSwing) {
    button("Swing", swing, "primary");
    button("Take pitch", takePitch);
    return;
  }

  if (battingForPlayer()) {
    button("Ready for pitch", deliverPitch, "primary");
    return;
  }

  button("Fastball", () => pitch("Fastball"), "pitch-fastball");
  button("Curveball", () => pitch("Curveball"), "pitch-curveball");
  button("Changeup", () => pitch("Changeup"), "pitch-changeup");
}

function updateStats() {
  const avg = game.stats.atBats ? (game.stats.hits / game.stats.atBats).toFixed(3).replace(/^0/, "") : ".000";
  const innings = game.stats.inningsPitched;
  const era = innings ? ((game.stats.earnedRuns * 9) / innings).toFixed(2) : "0.00";
  $("#stat-avg").textContent = avg;
  $("#stat-hr").textContent = String(game.stats.homeRuns).padStart(2, "0");
  $("#stat-rbi").textContent = String(game.stats.rbi).padStart(2, "0");
  $("#stat-era").textContent = era;
}

function updateCountLights() {
  const fillLights = (selector, count) => $(selector).querySelectorAll("i").forEach((light, index) => light.classList.toggle("on", index < count));
  fillLights("#ball-lights", game.balls);
  fillLights("#strike-lights", game.strikes);
  fillLights("#out-lights", game.outs);
  $("#board-balls").textContent = game.balls;
  $("#board-strikes").textContent = game.strikes;
  $("#board-outs").textContent = game.outs;
}

function updateBases() {
  ["#base-first", "#base-second", "#base-third"].forEach((selector, index) => $(selector).classList.toggle("occupied", game.bases[index]));
  ["#mini-first", "#mini-second", "#mini-third"].forEach((selector, index) => $(selector).classList.toggle("occupied", game.bases[index]));
}

function render() {
  $("#away-score").textContent = game.away;
  $("#home-score").textContent = game.home;
  $("#inning-label").textContent = `${game.half.toUpperCase()} ${game.inning}`;
  $("#matchup-label").textContent = battingForPlayer() ? "AT BAT" : "ON THE MOUND";
  $("#batter-name").textContent = battingForPlayer() ? "A. ROMERO" : "M. WILSON";
  $("#opponent-name").textContent = battingForPlayer() ? "J. CARTER · P" : "J. CARTER · BAT";
  $("#play-kicker").textContent = battingForPlayer() ? "YOUR TURN" : "YOUR DEFENSE";
  $("#scene-caption").textContent = battingForPlayer() ? "AT THE PLATE · FIND YOUR PITCH" : "ON THE MOUND · HIT YOUR SPOT";
  $("#game-status").textContent = game.inning >= 9 ? "LATE INNING" : "LIVE GAME";
  updateCountLights();
  updateBases();
  updateStats();
  renderControls();
}

function deliverPitch() {
  const pitches = ["Fastball", "Curveball", "Changeup"];
  game.pitchName = pitches[random(pitches.length)];
  game.waitingForSwing = true;
  setMessage(`${game.pitchName}. Your call.`, "Pick your moment: swing for a hit or hold off and judge the pitch.");
  render();
}

function advanceRunner(hitBases) {
  let runs = 0;
  for (let base = 2; base >= 0; base -= 1) {
    if (!game.bases[base]) continue;
    const destination = base + hitBases;
    if (destination >= 3) runs += 1;
    else game.bases[destination] = true;
    game.bases[base] = false;
  }
  if (hitBases >= 4) runs += 1;
  else game.bases[hitBases - 1] = true;
  if (runs) {
    game.away += battingForPlayer() ? runs : 0;
    game.home += battingForPlayer() ? 0 : runs;
    if (!battingForPlayer()) game.stats.earnedRuns += runs;
  }
  return runs;
}

function resetCount() {
  game.balls = 0;
  game.strikes = 0;
  game.waitingForSwing = false;
  game.pitchName = "";
}

function batterOut(reason) {
  game.outs += 1;
  if (!battingForPlayer()) game.stats.inningsPitched += game.outs === 3 ? 1 : 0;
  resetCount();
  if (game.outs === 3) {
    game.outs = 0;
    game.bases = [false, false, false];
    if (game.half === "top") {
      game.half = "bottom";
      setMessage("Your turn to pitch.", "The side is retired. Pick a pitch and try to get the Harbor batter out.", reason);
    } else {
      game.half = "top";
      game.inning += 1;
      setMessage(`Inning ${game.inning}. Back to the plate.`, "The next half-inning is underway. Look for a pitch to drive.", reason);
    }
  } else {
    setMessage("One away.", "Stay locked in. The next batter is stepping up.", reason);
  }
  render();
}

function takePitch() {
  game.waitingForSwing = false;
  const isBall = Math.random() < 0.39;
  if (isBall) {
    game.balls += 1;
    if (game.balls === 4) {
      const runs = advanceRunner(1);
      game.stats.rbi += runs;
      resetCount();
      setMessage("Ball four. Take your base.", "A patient plate appearance earns a walk.", "WALK · FOUR BALLS");
    } else {
      setMessage("Ball.", `${game.balls} ${game.balls === 1 ? "ball" : "balls"}. Stay patient.`, `TAKEN · BALL ${game.balls}`);
    }
  } else {
    game.strikes += 1;
    if (game.strikes === 3) {
      game.stats.atBats += 1;
      batterOut("CALLED STRIKE THREE");
      return;
    }
    setMessage("Called strike.", `${game.strikes} ${game.strikes === 1 ? "strike" : "strikes"}. You can still turn this around.`, `TAKEN · STRIKE ${game.strikes}`);
  }
  render();
}

function swing() {
  game.waitingForSwing = false;
  const roll = Math.random();
  if (roll < 0.36) {
    game.strikes += 1;
    if (game.strikes >= 3) {
      game.stats.atBats += 1;
      batterOut(`${game.pitchName.toUpperCase()} · SWINGING STRIKE THREE`);
      return;
    }
    setMessage("Swing and a miss.", `${game.strikes} ${game.strikes === 1 ? "strike" : "strikes"}. Watch the next one.`, `${game.pitchName.toUpperCase()} · SWING AND MISS`);
  } else if (roll < 0.52) {
    game.strikes += 1;
    setMessage("Foul ball.", "You got a piece of it. The count moves to the next pitch.", `${game.pitchName.toUpperCase()} · FOUL BALL`);
  } else {
    const hitRoll = Math.random();
    const hitBases = hitRoll < 0.04 ? 4 : hitRoll < 0.12 ? 3 : hitRoll < 0.37 ? 2 : 1;
    game.stats.atBats += 1;
    game.stats.hits += 1;
    const runs = advanceRunner(hitBases);
    game.stats.rbi += runs;
    resetCount();
    const label = hitBases === 4 ? "HOME RUN!" : hitBases === 3 ? "TRIPLE!" : hitBases === 2 ? "DOUBLE!" : "BASE HIT!";
    if (hitBases === 4) game.stats.homeRuns += 1;
    const detail = hitBases === 4 ? "You crushed it over the wall. Round the bases!" : `${hitBases === 3 ? "Three bases" : hitBases === 2 ? "Two bases" : "First base"} on the hit${runs ? ` · ${runs} ${runs === 1 ? "run" : "runs"} score` : ""}.`;
    setMessage(label, detail, `${game.pitchName.toUpperCase()} · ${label}${runs ? ` · ${runs} RUN${runs === 1 ? "" : "S"}` : ""}`);
  }
  render();
}

function pitch(pitchName) {
  game.pitchName = pitchName;
  game.stats.battersFaced += 1;
  const pitchRoll = Math.random();
  const ballChance = pitchName === "Curveball" ? 0.31 : pitchName === "Changeup" ? 0.25 : 0.19;
  if (pitchRoll < ballChance) {
    game.balls += 1;
    if (game.balls === 4) {
      advanceRunner(1);
      resetCount();
      setMessage("Ball four. Batter takes first.", "Regroup and pick your next pitch.", `${pitchName.toUpperCase()} · BALL FOUR`);
    } else {
      setMessage("Just off the plate.", `${game.balls} ${game.balls === 1 ? "ball" : "balls"}. Try to hit the zone next time.`, `${pitchName.toUpperCase()} · BALL`);
    }
  } else if (Math.random() < (pitchName === "Fastball" ? 0.43 : 0.34)) {
    game.strikes += 1;
    if (game.strikes >= 3) {
      batterOut(`${pitchName.toUpperCase()} · STRIKEOUT LOOKING`);
      return;
    }
    setMessage("Strike called!", `${game.strikes} ${game.strikes === 1 ? "strike" : "strikes"}. Keep the pressure on.`, `${pitchName.toUpperCase()} · CALLED STRIKE`);
  } else {
    const contactRoll = Math.random();
    if (contactRoll < 0.33) {
      game.strikes += 1;
      if (game.strikes >= 3) {
        batterOut(`${pitchName.toUpperCase()} · SWINGING STRIKE THREE`);
        return;
      }
      setMessage("Swing and a miss!", "The batter came up empty. You are ahead in the count.", `${pitchName.toUpperCase()} · SWINGING STRIKE`);
    } else if (contactRoll < 0.61) {
      if (game.strikes < 2) game.strikes += 1;
      setMessage("Foul tip.", "The batter stays alive. Go back to your pitch selection.", `${pitchName.toUpperCase()} · FOUL BALL`);
    } else if (contactRoll < 0.94) {
      batterOut("BALL IN PLAY · ROUTINE OUT");
      return;
    } else {
      const runs = advanceRunner(1);
      setMessage("Single through the infield.", "The batter reaches safely. Find your next pitch.", `${pitchName.toUpperCase()} · SINGLE${runs ? ` · ${runs} RUN${runs === 1 ? "" : "S"}` : ""}`);
    }
  }
  render();
}

function startNewGame() {
  game = freshGame();
  setMessage("Read the pitch.", "The pitcher is set. Choose when to swing, or wait for a better pitch.", "First pitch coming up. Set your timing, rookie.");
  render();
}

$("#new-game").addEventListener("click", startNewGame);
render();
