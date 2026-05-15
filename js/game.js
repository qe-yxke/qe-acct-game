window.GameEngine = (function () {
  "use strict";

  var state = {};
  var listeners = [];

  function targetKey(lineItem, period) {
    return lineItem + "|" + period;
  }

  function parseTargetKey(key) {
    var parts = key.split("|");
    return { lineItem: parts[0], period: parts[1] };
  }

  function init() {
    state = {
      phase: "START",
      difficulty: null,
      config: null,
      currentRound: 0,
      totalRounds: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      scenarios: [],
      currentScenario: null,
      selectedTargets: {},
      answers: [],
      lastResult: null
    };
    notify();
  }

  function selectDifficulty(level) {
    var config = window.GameData.DIFFICULTY_CONFIGS[level];
    if (!config) return;
    state.difficulty = level;
    state.config = config;
    state.scenarios = window.GameData.getScenariosForDifficulty(level);
    state.totalRounds = state.scenarios.length;
    state.currentRound = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.answers = [];
    state.lastResult = null;
    state.phase = "PLAYING";
    startRound();
  }

  function startRound() {
    if (state.currentRound >= state.totalRounds) {
      state.phase = "GAME_OVER";
      notify();
      return;
    }
    state.currentScenario = state.scenarios[state.currentRound];
    state.selectedTargets = {};
    state.lastResult = null;
    state.phase = "PLAYING";
    notify();
  }

  function toggleTarget(lineItemId, period) {
    if (state.phase !== "PLAYING") return;
    var key = targetKey(lineItemId, period);
    var current = state.selectedTargets[key];
    if (!current) {
      state.selectedTargets[key] = "+";
    } else if (current === "+") {
      state.selectedTargets[key] = "-";
    } else {
      delete state.selectedTargets[key];
    }
    notify();
  }

  function isSelected(lineItemId, period) {
    return state.selectedTargets[targetKey(lineItemId, period)] || false;
  }

  function submitAnswer() {
    if (state.phase !== "PLAYING") return;

    var scenario = state.currentScenario;
    var correctMap = {};
    scenario.correctTargets.forEach(function (t) {
      correctMap[targetKey(t.lineItem, t.period)] = t.sign;
    });

    var playerKeys = Object.keys(state.selectedTargets);
    var correctKeys = Object.keys(correctMap);

    var hits = [];
    var wrongSigns = [];
    var misses = [];
    var falsePositives = [];

    correctKeys.forEach(function (k) {
      var parsed = parseTargetKey(k);
      if (state.selectedTargets[k]) {
        if (state.selectedTargets[k] === correctMap[k]) {
          hits.push({ lineItem: parsed.lineItem, period: parsed.period, sign: correctMap[k] });
        } else {
          wrongSigns.push({ lineItem: parsed.lineItem, period: parsed.period, playerSign: state.selectedTargets[k], correctSign: correctMap[k] });
        }
      } else {
        misses.push({ lineItem: parsed.lineItem, period: parsed.period, sign: correctMap[k] });
      }
    });

    playerKeys.forEach(function (k) {
      if (!correctMap[k]) {
        var parsed = parseTargetKey(k);
        falsePositives.push({ lineItem: parsed.lineItem, period: parsed.period, sign: state.selectedTargets[k] });
      }
    });

    var isPerfect = hits.length === correctKeys.length && falsePositives.length === 0 && wrongSigns.length === 0;

    var config = state.config;
    var rawPoints = (hits.length * config.pointsPerHit) - (falsePositives.length * config.penaltyPerFalsePositive);
    var roundPoints = rawPoints;

    if (isPerfect && correctKeys.length > 0) {
      roundPoints = Math.round(rawPoints * config.perfectMultiplier);
      state.streak += 1;
      roundPoints += state.streak * config.streakBonus;
    } else if (isPerfect && correctKeys.length === 0) {
      roundPoints = Math.round(config.pointsPerHit * config.perfectMultiplier);
      state.streak += 1;
      roundPoints += state.streak * config.streakBonus;
    } else {
      state.streak = 0;
    }

    if (state.streak > state.bestStreak) {
      state.bestStreak = state.streak;
    }

    state.score += Math.max(0, roundPoints);

    var result = {
      scenario: scenario,
      selected: playerKeys.map(function (k) { var p = parseTargetKey(k); p.sign = state.selectedTargets[k]; return p; }),
      correctTargets: scenario.correctTargets.slice(),
      hits: hits,
      wrongSigns: wrongSigns,
      misses: misses,
      falsePositives: falsePositives,
      isPerfect: isPerfect,
      points: Math.max(0, roundPoints)
    };

    state.answers.push(result);
    state.lastResult = result;
    state.phase = "ROUND_RESULT";
    notify();
  }

  function nextRound() {
    state.currentRound += 1;
    if (state.currentRound >= state.totalRounds) {
      state.phase = "GAME_OVER";
      notify();
    } else {
      startRound();
    }
  }

  function buildReport() {
    var totalCorrect = 0;
    var totalTargets = 0;
    var totalFP = 0;
    var totalWrongSigns = 0;
    var perfectRounds = 0;
    var statementMisses = { income: 0, balance: 0, cashflow: 0 };
    var lineItemMap = {};
    window.GameData.LINE_ITEMS.forEach(function (li) {
      lineItemMap[li.id] = li;
    });

    state.answers.forEach(function (a) {
      totalCorrect += a.hits.length;
      totalTargets += a.correctTargets.length;
      totalFP += a.falsePositives.length;
      totalWrongSigns += a.wrongSigns.length;
      if (a.isPerfect) perfectRounds += 1;

      a.misses.forEach(function (m) {
        var li = lineItemMap[m.lineItem];
        if (li) {
          statementMisses[li.statement] = (statementMisses[li.statement] || 0) + 1;
        }
      });
    });

    var accuracy = totalTargets > 0 ? Math.round((totalCorrect / totalTargets) * 100) : 100;

    return {
      score: state.score,
      accuracy: accuracy,
      bestStreak: state.bestStreak,
      perfectRounds: perfectRounds,
      totalRounds: state.totalRounds,
      totalCorrectHits: totalCorrect,
      totalTargets: totalTargets,
      totalFalsePositives: totalFP,
      totalWrongSigns: totalWrongSigns,
      statementMisses: statementMisses,
      answers: state.answers,
      difficulty: state.difficulty
    };
  }

  function getHighScores() {
    try {
      var raw = localStorage.getItem("accounting_game_high_scores");
      return raw ? JSON.parse(raw) : { 1: 0, 2: 0, 3: 0 };
    } catch (e) {
      return { 1: 0, 2: 0, 3: 0 };
    }
  }

  function saveHighScore() {
    var scores = getHighScores();
    if (state.score > (scores[state.difficulty] || 0)) {
      scores[state.difficulty] = state.score;
      try {
        localStorage.setItem("accounting_game_high_scores", JSON.stringify(scores));
      } catch (e) { /* ignore */ }
      return true;
    }
    return false;
  }

  function onStateChange(fn) {
    listeners.push(fn);
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      listeners[i](state);
    }
  }

  function loadTutorialScenario(scenario) {
    state = {
      phase: "PLAYING",
      difficulty: null,
      config: { pointsPerHit: 50, penaltyPerFalsePositive: 0, perfectMultiplier: 1.5, streakBonus: 0 },
      currentRound: 0,
      totalRounds: 1,
      score: 0,
      streak: 0,
      bestStreak: 0,
      scenarios: [scenario],
      currentScenario: scenario,
      selectedTargets: {},
      answers: [],
      lastResult: null
    };
    notify();
  }

  function getState() {
    return state;
  }

  return {
    init: init,
    selectDifficulty: selectDifficulty,
    loadTutorialScenario: loadTutorialScenario,
    toggleTarget: toggleTarget,
    isSelected: isSelected,
    submitAnswer: submitAnswer,
    nextRound: nextRound,
    buildReport: buildReport,
    getHighScores: getHighScores,
    saveHighScore: saveHighScore,
    onStateChange: onStateChange,
    getState: getState
  };
})();
