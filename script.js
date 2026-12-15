"use strict";

const $ = (selector) => document.querySelector(selector);
const controls = $("#controls");
const PLAYER_SKILL = Object.freeze({ contact: 72, power: 64 });
const TIMING_INDEX = Object.freeze({ early: 0, onTime: 1, late: 2 });
let batterSwingToken = 0;
const PITCH_TYPES = [
  { name: "Fastball", weight: 0.52, idealTiming: "onTime", contactModifier: 0 },
  { name: "Curveball", weight: 0.25, idealTiming: "late", contactModifier: -0.055 },
  { name: "Changeup", weight: 0.23, idealTiming: "late", contactModifier: -0.035 },
];
const PITCH_LOCATIONS = [
  { name: "middle of the zone", inZone: true, weight: 0.27, contactBase: 0.72, quality: 1, calledStrikeChance: 0.96 },
  { name: "inside edge", inZone: true, weight: 0.14, contactBase: 0.64, quality: 0.8, calledStrikeChance: 0.83 },
  { name: "outside edge", inZone: true, weight: 0.14, contactBase: 0.62, quality: 0.77, calledStrikeChance: 0.81 },
  { name: "high in the zone", inZone: true, weight: 0.11, contactBase: 0.58, quality: 0.72, calledStrikeChance: 0.73 },
  { name: "low in the zone", inZone: true, weight: 0.11, contactBase: 0.57, quality: 0.71, calledStrikeChance: 0.72 },
  { name: "just off the plate inside", inZone: false, weight: 0.115, contactBase: 0.35, quality: 0.36, calledStrikeChance: 0.06 },
  { name: "just off the plate away", inZone: false, weight: 0.115, contactBase: 0.32, quality: 0.33, calledStrikeChance: 0.06 },
];
const BATTED_BALLS = {
  early: [
    { name: "ground ball", weight: 0.38 },
    { name: "fly ball", weight: 0.27 },
    { name: "line drive", weight: 0.21 },
    { name: "pop-up", weight: 0.14 },
  ],
  onTime: [
    { name: "line drive", weight: 0.38 },
    { name: "ground ball", weight: 0.3 },
    { name: "fly ball", weight: 0.24 },
    { name: "pop-up", weight: 0.08 },
  ],
  late: [
    { name: "line drive", weight: 0.3 },
    { name: "fly ball", weight: 0.29 },
    { name: "ground ball", weight: 0.25 },
    { name: "pop-up", weight: 0.16 },
  ],
};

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
  currentPitch: null,
  stats: { atBats: 0, hits: 0, homeRuns: 0, rbi: 0, battersFaced: 0, earnedRuns: 0, inningsPitched: 0 },
});

let game = freshGame();
let lastCall = "First pitch coming up. Set your timing, rookie.";

const random = (max) => Math.floor(Math.random() * max);
const battingForPlayer = () => game.half === "top";
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function playerNameParts() {
  const enteredName = $("#player-name").value.trim().replace(/\s+/g, " ");
  return (enteredName || "Your Player").split(" ");
}

function playerShortName() {
  const parts = playerNameParts();
  return parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(" ")}` : parts[0];
}

function updatePlayerIdentity() {
  const parts = playerNameParts();
  $("#player-initials").textContent = parts.map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  $("#batter-name").textContent = battingForPlayer() ? playerShortName().toUpperCase() : "M. WILSON";
}

function animatePitcher(pitchName = "Fastball") {
  const scene = $(".stadium-scene");
  ["pitch-in-motion", "motion-fastball", "motion-curveball", "motion-changeup"].forEach((className) => scene.classList.remove(className));
  void scene.offsetWidth;
  scene.classList.add("pitch-in-motion");
  scene.classList.add(`motion-${pitchName.toLowerCase()}`);
}

function animateBatter(timing = "onTime") {
  const bat = $(".batter-bat");
  const swingToken = ++batterSwingToken;
  const backAngle = timing === "early" ? -78 : timing === "late" ? -54 : -66;
  const contactAngle = timing === "early" ? 50 : timing === "late" ? 82 : 68;
  const keyframes = [
    { at: 0, angle: 0 },
    { at: 0.2, angle: backAngle },
    { at: 0.5, angle: contactAngle },
    { at: 1, angle: 0 },
  ];
  let startedAt = null;

  function animateFrame(timestamp) {
    if (swingToken !== batterSwingToken) return;
    if (startedAt === null) startedAt = timestamp;
    const progress = Math.min((timestamp - startedAt) / 480, 1);
    let segment = keyframes.findIndex((frame, index) => index < keyframes.length - 1 && progress <= keyframes[index + 1].at);
    if (segment < 0) segment = keyframes.length - 2;
    const from = keyframes[segment];
    const to = keyframes[segment + 1];
    const localProgress = clamp((progress - from.at) / (to.at - from.at), 0, 1);
    const easedProgress = localProgress * localProgress * (3 - 2 * localProgress);
    const angle = from.angle + (to.angle - from.angle) * easedProgress;
    bat.setAttribute("transform", `translate(47 35) rotate(${angle.toFixed(1)})`);
    if (progress < 1) requestAnimationFrame(animateFrame);
    else bat.setAttribute("transform", "translate(47 35)");
  }

  bat.setAttribute("transform", "translate(47 35)");
  requestAnimationFrame(animateFrame);
}

function animateHitBall(hitBases) {
  const diamond = $(".diamond");
  ["hit-flight-in-motion", "hit-1", "hit-2", "hit-3", "hit-4"].forEach((className) => diamond.classList.remove(className));
  void diamond.offsetWidth;
  diamond.classList.add(`hit-${hitBases}`);
  diamond.classList.add("hit-flight-in-motion");
}

function animateBatterRunner(hitBases) {
  const runner = $("#batter-runner");
  ["run-single", "run-double", "run-triple", "run-home-run"].forEach((className) => runner.classList.remove(className));
  void runner.offsetWidth;
  const runName = { 1: "single", 2: "double", 3: "triple", 4: "home-run" }[hitBases];
  runner.classList.add(`run-${runName}`);
}

function animateFielding(battedBall) {
  const diamond = $(".diamond");
  ["hit-flight-in-motion", "hit-1", "hit-2", "hit-3", "hit-4", "fielding-ball-in-motion", "fielding-ground", "fielding-fly", "fielding-popup", "fielding-line"].forEach((className) => diamond.classList.remove(className));
  void diamond.offsetWidth;
  const playType = { "ground ball": "ground", "fly ball": "fly", "pop-up": "popup", "line drive": "line" }[battedBall];
  diamond.classList.add(`fielding-${playType}`);
  diamond.classList.add("fielding-ball-in-motion");
}

function weightedPick(options) {
  const totalWeight = options.reduce((sum, option) => sum + option.weight, 0);
  let target = Math.random() * totalWeight;
  for (const option of options) {
    target -= option.weight;
    if (target < 0) return option;
  }
  return options[options.length - 1];
}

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
    const idealTiming = game.currentPitch?.idealTiming || "onTime";
    button("Early", () => swing("early"), idealTiming === "early" ? "primary" : "");
    button("On time", () => swing("onTime"), idealTiming === "onTime" ? "primary" : "");
    button("Late", () => swing("late"), idealTiming === "late" ? "primary" : "");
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
  const baseNames = ["first", "second", "third"];
  const occupiedBases = baseNames.filter((base, index) => game.bases[index]);
  $("#mini-diamond").setAttribute("aria-label", occupiedBases.length ? `Runner${occupiedBases.length > 1 ? "s" : ""} on ${occupiedBases.join(" and ")}` : "No runners on base");
  baseNames.forEach((base, index) => {
    const occupied = game.bases[index];
    $(`#base-${base}`).classList.toggle("occupied", occupied);
    const miniBase = $(`#mini-${base}`);
    miniBase.classList.toggle("occupied", occupied);
    miniBase.setAttribute("aria-label", `${base[0].toUpperCase()}${base.slice(1)} base${occupied ? ": runner on base" : ": empty"}`);
  });
}

function render() {
  $("#away-score").textContent = game.away;
  $("#home-score").textContent = game.home;
  $("#inning-label").textContent = `${game.half.toUpperCase()} ${game.inning}`;
  $("#matchup-label").textContent = battingForPlayer() ? "AT BAT" : "ON THE MOUND";
  updatePlayerIdentity();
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
  const pitchType = weightedPick(PITCH_TYPES);
  animatePitcher(pitchType.name);
  const location = weightedPick(PITCH_LOCATIONS);
  game.pitchName = pitchType.name;
  game.currentPitch = { ...pitchType, location };
  game.waitingForSwing = true;
  const timingCue = pitchType.idealTiming === "late" ? "Stay back for the break." : "Be ready on time.";
  const locationCue = location.inZone ? "It catches the zone." : "It’s just off the plate.";
  setMessage(`${game.pitchName} · ${location.name}.`, `${locationCue} ${timingCue} Swing early, on time, late, or take it.`);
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

function awardWalk() {
  let runs = 0;
  if (game.bases[0] && game.bases[1] && game.bases[2]) runs = 1;
  if (game.bases[0] && game.bases[1]) game.bases[2] = true;
  if (game.bases[0]) game.bases[1] = true;
  game.bases[0] = true;
  if (runs) {
    if (battingForPlayer()) {
      game.away += 1;
      game.stats.rbi += 1;
    } else {
      game.home += 1;
      game.stats.earnedRuns += 1;
    }
  }
  return runs;
}

function scoreTagUpRun() {
  if (!game.bases[2]) return 0;
  game.bases[2] = false;
  if (battingForPlayer()) {
    game.away += 1;
    game.stats.rbi += 1;
  } else {
    game.home += 1;
    game.stats.earnedRuns += 1;
  }
  return 1;
}

function resetCount() {
  game.balls = 0;
  game.strikes = 0;
  game.waitingForSwing = false;
  game.pitchName = "";
  game.currentPitch = null;
}

function batterOut(reason, outsOnPlay = 1) {
  game.outs += outsOnPlay;
  if (!battingForPlayer() && game.outs >= 3) game.stats.inningsPitched += 1;
  resetCount();
  if (game.outs >= 3) {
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
  const pitch = game.currentPitch;
  const isBall = Math.random() >= (pitch?.location.calledStrikeChance ?? 0.5);
  if (isBall) {
    game.balls += 1;
    if (game.balls === 4) {
      awardWalk();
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

function timingDistance(timing, idealTiming) {
  return Math.abs(TIMING_INDEX[timing] - TIMING_INDEX[idealTiming]);
}

function chooseHitBases(battedBall) {
  const powerBonus = clamp((PLAYER_SKILL.power - 60) * 0.0025, -0.05, 0.08);
  const roll = Math.random();
  if (battedBall === "ground ball") return roll < 0.92 - powerBonus ? 1 : 2;
  if (battedBall === "line drive") {
    if (roll < 0.025 + powerBonus) return 4;
    if (roll < 0.05 + powerBonus) return 3;
    if (roll < 0.3 + powerBonus) return 2;
    return 1;
  }
  if (battedBall === "fly ball") {
    if (roll < 0.25 + powerBonus) return 4;
    if (roll < 0.33 + powerBonus) return 3;
    if (roll < 0.78 + powerBonus) return 2;
    return 1;
  }
  return 1;
}

function hitChanceFor(battedBall, quality) {
  const chances = {
    "line drive": 0.12 + quality * 0.54,
    "ground ball": 0.09 + quality * 0.33,
    "fly ball": 0.04 + quality * 0.18,
    "pop-up": 0.01 + quality * 0.04,
  };
  return chances[battedBall];
}

function resolveBattedBall(battedBall, quality, pitchName) {
  const isHit = Math.random() < hitChanceFor(battedBall, quality);
  if (isHit) {
    const hitBases = chooseHitBases(battedBall);
    animateHitBall(hitBases);
    animateBatterRunner(hitBases);
    game.stats.atBats += 1;
    game.stats.hits += 1;
    if (hitBases === 4) game.stats.homeRuns += 1;
    const runs = advanceRunner(hitBases);
    game.stats.rbi += runs;
    resetCount();
    const hitName = { 1: "SINGLE", 2: "DOUBLE", 3: "TRIPLE", 4: "HOME RUN!" }[hitBases];
    const description = hitBases === 4
      ? "You drove it over the wall. The runners score and you circle the bases."
      : `${hitName[0]}${hitName.slice(1).toLowerCase()} on a ${battedBall.toLowerCase()}${runs ? ` · ${runs} ${runs === 1 ? "run" : "runs"} score` : ""}.`;
    setMessage(`${battedBall.toUpperCase()} · ${hitName}`, description, `${pitchName.toUpperCase()} · ${battedBall.toUpperCase()} · ${hitName}${runs ? ` · ${runs} RUN${runs === 1 ? "" : "S"}` : ""}`);
    render();
    return;
  }

  game.stats.atBats += 1;
  let runs = 0;
  if (battedBall === "fly ball" && game.outs < 2) runs = scoreTagUpRun();
  const isDoublePlay = battedBall === "ground ball" && game.bases[0] && game.outs < 2 && Math.random() < 0.22;
  if (isDoublePlay) game.bases[0] = false;
  const outDescriptions = {
    "line drive": "LINE DRIVE CAUGHT",
    "ground ball": "GROUND OUT",
    "fly ball": "FLY BALL CAUGHT",
    "pop-up": "POP-UP CAUGHT",
  };
  animateFielding(battedBall);
  const result = isDoublePlay ? "DOUBLE PLAY" : outDescriptions[battedBall];
  const call = `${pitchName.toUpperCase()} · ${battedBall.toUpperCase()} · ${result}${runs ? " · SACRIFICE FLY, RUN SCORES" : ""}`;
  batterOut(call, isDoublePlay ? 2 : 1);
}

function swing(timing = "onTime") {
  animateBatter(timing);
  game.waitingForSwing = false;
  const pitch = game.currentPitch || {
    name: game.pitchName || "Fastball",
    idealTiming: "onTime",
    contactModifier: 0,
    location: PITCH_LOCATIONS[0],
  };
  const distance = timingDistance(timing, pitch.idealTiming);
  const timingAdjustments = [0.11, -0.05, -0.18];
  const timingQuality = [1, 0.72, 0.44][distance];
  const skillAdjustment = (PLAYER_SKILL.contact - 65) * 0.003;
  const contactChance = clamp(pitch.location.contactBase + timingAdjustments[distance] + skillAdjustment + pitch.contactModifier, 0.08, 0.93);
  const foulChance = clamp(0.09 + distance * 0.045 + (pitch.location.inZone ? 0 : 0.08) + (pitch.name === "Curveball" ? 0.025 : 0), 0.08, 0.32);
  const roll = Math.random();
  if (roll < 1 - contactChance - foulChance) {
    game.strikes += 1;
    if (game.strikes >= 3) {
      game.stats.atBats += 1;
      batterOut(`${pitch.name.toUpperCase()} · SWINGING STRIKE THREE`);
      return;
    }
    setMessage("Swing and a miss.", `${game.strikes} ${game.strikes === 1 ? "strike" : "strikes"}. Watch the next one.`, `${pitch.name.toUpperCase()} · ${pitch.location.name.toUpperCase()} · SWING AND MISS`);
  } else if (roll < 1 - contactChance) {
    if (game.strikes < 2) game.strikes += 1;
    setMessage("Foul ball.", game.strikes === 2 ? "Foul balls with two strikes keep the at-bat alive." : `${game.strikes} ${game.strikes === 1 ? "strike" : "strikes"}. The foul adds a strike.`, `${pitch.name.toUpperCase()} · FOUL BALL${game.strikes === 2 ? " · COUNT STAYS AT TWO STRIKES" : ""}`);
  } else {
    const battedBall = weightedPick(BATTED_BALLS[timing]);
    const quality = clamp(pitch.location.quality * timingQuality * (0.9 + PLAYER_SKILL.contact / 720), 0.08, 1);
    resolveBattedBall(battedBall.name, quality, pitch.name);
    return;
  }
  render();
}

function pitch(pitchName) {
  animatePitcher(pitchName);
  game.pitchName = pitchName;
  game.stats.battersFaced += 1;
  const pitchRoll = Math.random();
  const ballChance = pitchName === "Curveball" ? 0.31 : pitchName === "Changeup" ? 0.25 : 0.19;
  if (pitchRoll < ballChance) {
    game.balls += 1;
    if (game.balls === 4) {
      awardWalk();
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
      resetCount();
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
$("#player-name").addEventListener("input", updatePlayerIdentity);
render();
