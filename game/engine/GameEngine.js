const defaultScenario = require("../content/defaultScenario");

const MAX_LOG_ENTRIES = 50;

class GameEngine {
  constructor(scenario = defaultScenario) {
    this.scenario = scenario;
    this.state = null;
  }

  startNewGame() {
    this.state = {
      id: Date.now().toString(36),
      scenarioId: this.scenario.id,
      turn: 1,
      phase: "playing",
      stats: { ...this.scenario.initialStats },
      flags: {},
      log: [
        {
          turn: 0,
          type: "system",
          text: this.scenario.intro,
        },
      ],
      currentSceneId: this.scenario.startSceneId,
      outcome: null,
    };

    this._appendScene(this.scenario.startSceneId);
    return this.getPublicState();
  }

  getPublicState() {
    if (!this.state) {
      return { status: "no_game" };
    }

    const scene = this.scenario.scenes[this.state.currentSceneId];

    return {
      status: "active",
      id: this.state.id,
      scenarioId: this.state.scenarioId,
      title: this.scenario.title,
      turn: this.state.turn,
      phase: this.state.phase,
      stats: this.state.stats,
      log: this.state.log.slice(-MAX_LOG_ENTRIES),
      scene: scene
        ? {
            id: scene.id,
            title: scene.title,
            text: scene.text,
            choices: this._getAvailableChoices(scene),
          }
        : null,
      outcome: this.state.outcome,
    };
  }

  makeChoice(choiceId) {
    if (!this.state || this.state.phase !== "playing") {
      return { error: "No active game." };
    }

    const scene = this.scenario.scenes[this.state.currentSceneId];
    const choice = scene?.choices?.find((entry) => entry.id === choiceId);

    if (!choice || !this._choiceIsAvailable(choice)) {
      return { error: "That action is not available." };
    }

    this.state.log.push({
      turn: this.state.turn,
      type: "player",
      text: `> ${choice.label}`,
    });

    if (choice.effects) {
      this._applyEffects(choice.effects);
    }

    if (choice.setFlags) {
      Object.assign(this.state.flags, choice.setFlags);
    }

    if (choice.narrative) {
      this.state.log.push({
        turn: this.state.turn,
        type: "narrative",
        text: choice.narrative,
      });
    }

    const endCheck = this.scenario.checkEnd?.(this.state);
    if (endCheck?.ended) {
      this._endGame(endCheck);
      return this.getPublicState();
    }

    const nextSceneId = choice.nextScene || scene.id;
    this.state.turn += 1;
    this._appendScene(nextSceneId);

    const postTurnEnd = this.scenario.checkEnd?.(this.state);
    if (postTurnEnd?.ended) {
      this._endGame(postTurnEnd);
    }

    return this.getPublicState();
  }

  _appendScene(sceneId) {
    const scene = this.scenario.scenes[sceneId];
    if (!scene) {
      return;
    }

    this.state.currentSceneId = sceneId;
    this.state.log.push({
      turn: this.state.turn,
      type: "scene",
      text: scene.text,
    });
  }

  _getAvailableChoices(scene) {
    return (scene.choices || [])
      .filter((choice) => this._choiceIsAvailable(choice))
      .map(({ id, label, hint }) => ({ id, label, hint }));
  }

  _choiceIsAvailable(choice) {
    if (!choice.requires) {
      return true;
    }

    return choice.requires.every((rule) => {
      if (rule.stat) {
        const value = this.state.stats[rule.stat];
        if (rule.min !== undefined && value < rule.min) return false;
        if (rule.max !== undefined && value > rule.max) return false;
      }

      if (rule.flag && this.state.flags[rule.flag] !== rule.equals) {
        return false;
      }

      return true;
    });
  }

  _applyEffects(effects) {
    for (const [stat, delta] of Object.entries(effects)) {
      if (stat in this.state.stats) {
        this.state.stats[stat] = Math.max(
          0,
          Math.min(100, this.state.stats[stat] + delta)
        );
      }
    }
  }

  _endGame({ outcome, message }) {
    this.state.phase = "ended";
    this.state.outcome = outcome;
    this.state.log.push({
      turn: this.state.turn,
      type: "system",
      text: message,
    });
  }
}

module.exports = GameEngine;
