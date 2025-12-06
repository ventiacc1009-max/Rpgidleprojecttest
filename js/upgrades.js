(function () {
	const upgradeDefs = [
		{
			id: "power-gen-1",
			name: "Power Generator I",
			desc: "+1 power per second",
			cost: { power: 50 },
			effects: { powerPerSec: 1 },
		},
		{
			id: "power-gen-2",
			name: "Power Generator II",
			desc: "+2 power per second",
			cost: { power: 120 },
			effects: { powerPerSec: 2 },
		},
		{
			id: "divinity-flow-1",
			name: "Divinity Flow",
			desc: "+0.1 divinity per second",
			cost: { power: 150 },
			effects: { divinityPerSec: 0.1 },
		},
		{
			id: "divinity-flow-2",
			name: "Divinity Surge",
			desc: "+0.25 divinity per second",
			cost: { power: 260, divinity: 0.5 },
			effects: { divinityPerSec: 0.25 },
		},
		{
			id: "training-boost-1",
			name: "Focused Drills",
			desc: "+20% training speed",
			cost: { power: 80 },
			effects: { trainingMult: 0.2 },
		},
		{
			id: "training-boost-2",
			name: "Master Lessons",
			desc: "+30% training speed",
			cost: { power: 180, divinity: 0.4 },
			effects: { trainingMult: 0.3 },
		},
		{
			id: "combat-boost-1",
			name: "Sharpened Blades",
			desc: "+20% combat damage",
			cost: { power: 120 },
			effects: { damageMult: 0.2 },
		},
		{
			id: "combat-boost-2",
			name: "War Chant",
			desc: "+35% combat damage",
			cost: { power: 220, divinity: 0.8 },
			effects: { damageMult: 0.35 },
		},
	];

	function listUpgrades() {
		return upgradeDefs.slice();
	}

	function owned(state, id) {
		return Boolean(state.upgrades.owned[id]);
	}

	function canAfford(state, upgrade) {
		const { power = 0, divinity = 0 } = upgrade.cost;
		return state.resources.power >= power && state.resources.divinity >= divinity;
	}

	function purchase(state, id) {
		const upgrade = upgradeDefs.find((u) => u.id === id);
		if (!upgrade || owned(state, id) || !canAfford(state, upgrade)) return false;
		state.resources.power -= upgrade.cost.power || 0;
		state.resources.divinity -= upgrade.cost.divinity || 0;
		state.upgrades.owned[id] = true;
		return true;
	}

	function calculateMultipliers(state) {
		const multipliers = {
			powerPerSec: 1, // base
			divinityPerSec: 0.05, // base
			trainingMult: 0,
			damageMult: 0,
		};

		upgradeDefs.forEach((u) => {
			if (!owned(state, u.id)) return;
			multipliers.powerPerSec += u.effects.powerPerSec || 0;
			multipliers.divinityPerSec += u.effects.divinityPerSec || 0;
			multipliers.trainingMult += u.effects.trainingMult || 0;
			multipliers.damageMult += u.effects.damageMult || 0;
		});

		state.multipliers = multipliers;
		return multipliers;
	}

	window.upgrades = {
		listUpgrades,
		owned,
		canAfford,
		purchase,
		calculateMultipliers,
	};
})();
