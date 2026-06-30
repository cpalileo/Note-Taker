const express = require("express");
const GameEngine = require("../game/engine/GameEngine");

const router = express.Router();
const engine = new GameEngine();

router.get("/game/state", (req, res) => {
  res.json(engine.getPublicState());
});

router.post("/game/new", (req, res) => {
  res.json(engine.startNewGame());
});

router.post("/game/action", (req, res) => {
  const { choiceId } = req.body;

  if (!choiceId) {
    return res.status(400).json({ error: "choiceId is required." });
  }

  const result = engine.makeChoice(choiceId);

  if (result.error) {
    return res.status(400).json(result);
  }

  res.json(result);
});

module.exports = router;
