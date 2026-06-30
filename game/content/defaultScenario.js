const scenes = {
  tomb_entrance: {
    id: "tomb_entrance",
    title: "The Plate Room",
    text:
      "Dust drifts through torchlight. You stand upon the Skeleton Plate — a stone dais where your bones were bound centuries ago. " +
      "Footsteps echo from the corridor. Something living is coming.",
    choices: [
      {
        id: "brace",
        label: "Brace for impact",
        narrative:
          "You lock your joints and grip a rusted blade. The plate hums beneath your feet.",
        effects: { integrity: -5, threat: -10 },
        nextScene: "aftermath",
      },
      {
        id: "hide",
        label: "Slump into the shadows",
        narrative:
          "You fold into a pile of bones near the wall. Maybe they will pass you by.",
        effects: { integrity: 2, threat: 5, memory: -3 },
        nextScene: "aftermath",
      },
      {
        id: "remember",
        label: "Reach for a memory",
        narrative:
          "A name flickers behind your empty eyes. The plate grows warm.",
        effects: { memory: 12, integrity: -3 },
        nextScene: "aftermath",
        setFlags: { reached_for_memory: true },
      },
      {
        id: "rest",
        label: "Rest and mend",
        hint: "Requires low threat",
        requires: [{ stat: "threat", max: 40 }],
        narrative: "You settle onto the plate and let hairline cracks seal shut.",
        effects: { integrity: 10, threat: 8 },
        nextScene: "aftermath",
      },
    ],
  },
  aftermath: {
    id: "aftermath",
    title: "Echoes Fade",
    text: "The chamber settles. The plate still holds you, for now. Another disturbance will come.",
    choices: [
      {
        id: "patrol",
        label: "Patrol the antechamber",
        narrative: "You rattle through side halls, scattering rats and old coins.",
        effects: { threat: -8, integrity: -4 },
        nextScene: "tomb_entrance",
      },
      {
        id: "listen",
        label: "Listen at the sealed door",
        narrative: "Muffled voices. Treasure hunters, or worse.",
        effects: { threat: 12, memory: 5 },
        nextScene: "tomb_entrance",
      },
      {
        id: "inscribe",
        label: "Carve a mark into the plate",
        hint: "Requires recovered memory",
        requires: [{ stat: "memory", min: 25 }],
        narrative:
          "Your claw etches a sigil you almost recognize. The plate answers with a pulse of light.",
        effects: { memory: 8, integrity: 5, threat: -5 },
        nextScene: "tomb_entrance",
        setFlags: { marked_plate: true },
      },
      {
        id: "challenge",
        label: "Challenge the intruders directly",
        hint: "High risk",
        requires: [{ stat: "integrity", min: 20 }],
        narrative:
          "You march into the corridor, bones clacking a war rhythm. Steel meets ribcage.",
        effects: { integrity: -15, threat: -20, memory: 6 },
        nextScene: "tomb_entrance",
      },
    ],
  },
};

module.exports = {
  id: "skeleton-plate-default",
  title: "Skeleton Plate",
  intro:
    "Welcome to Skeleton Plate — a text prototype for testing tomb-guardian mechanics. " +
    "Keep your Bone Integrity up, manage Threat, and recover Memory before the plate fails.",
  startSceneId: "tomb_entrance",
  initialStats: {
    integrity: 60,
    threat: 30,
    memory: 10,
  },
  scenes,
  checkEnd(state) {
    if (state.stats.integrity <= 0) {
      return {
        ended: true,
        outcome: "defeat",
        message:
          "Your bones scatter across the plate. The tomb falls silent — unguarded at last.",
      };
    }

    if (state.stats.memory >= 100) {
      return {
        ended: true,
        outcome: "awakening",
        message:
          "Memory floods back in a single breath you no longer need. You remember your name — and choose to leave the plate behind.",
      };
    }

    if (state.turn > 12 && state.stats.threat <= 10 && state.flags.marked_plate) {
      return {
        ended: true,
        outcome: "victory",
        message:
          "The intruders retreat. The plate holds. You remain, sentinel and sigil, until the next age.",
      };
    }

    return { ended: false };
  },
};
