(function () {
	const baseTrainingRate = 0.2; // base stat gain per second

	function getTrainingRate(state, stat) {
		const mult = 1 + (state.multipliers.trainingMult || 0);
		const focusBoost = state.skills.focus.active ? 0.5 : 0;
		return baseTrainingRate * (mult + focusBoost);
	}

	function tickTraining(state, deltaSeconds) {
		const target = state.training.current;
		if (!target) return 0;
		const rate = getTrainingRate(state, target);
		state.stats[target] += rate * deltaSeconds;
		return rate;
	}

	function getPlayerDps(state) {
		const damageMult = 1 + (state.multipliers.damageMult || 0);
		return state.stats.attack * (1 + state.stats.speed * 0.05) * damageMult;
	}

	function getPlayerEhp(state) {
		return state.stats.defense * 10;
	}

	window.statsModule = {
		baseTrainingRate,
		getTrainingRate,
		tickTraining,
		getPlayerDps,
		getPlayerEhp,
	};
})();
