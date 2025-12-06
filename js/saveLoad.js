(function () {
	const STORAGE_KEY = "idle-rpg-save";

	function serialize(state) {
		return {
			resources: state.resources,
			stats: state.stats,
			upgrades: state.upgrades,
			settings: state.settings,
			skills: {
				focus: {
					lastUsed: state.skills.focus.lastUsed,
					active: false,
					expiresAt: 0,
				},
			},
			timestamp: Date.now(),
		};
	}

	function save(state) {
		const payload = serialize(state);
		localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
		return payload.timestamp;
	}

	function load() {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		try {
			return JSON.parse(raw);
		} catch (err) {
			console.error("Failed to parse save", err);
			return null;
		}
	}

	function applyLoadedState(state, loaded) {
		if (!loaded) return;
		state.resources = loaded.resources || state.resources;
		state.stats = loaded.stats || state.stats;
		state.upgrades = loaded.upgrades || state.upgrades;
		state.settings = loaded.settings || state.settings;
		state.skills.focus.lastUsed = loaded.skills?.focus?.lastUsed || 0;
		state.skills.focus.active = false;
		state.skills.focus.expiresAt = 0;
	}

	function applyOfflineGains(state, loadedTimestamp) {
		if (!loadedTimestamp) return 0;
		const now = Date.now();
		const seconds = Math.max(0, (now - loadedTimestamp) / 1000);
		const powerGain = state.multipliers.powerPerSec * seconds;
		const divGain = state.multipliers.divinityPerSec * seconds;
		state.resources.power += powerGain;
		state.resources.divinity += divGain;
		const offlineTrainRate = window.statsModule.getTrainingRate(state, state.training.current || "attack");
		state.stats[state.training.current || "attack"] += offlineTrainRate * seconds;
		return seconds;
	}

	window.saveLoad = {
		save,
		load,
		applyLoadedState,
		applyOfflineGains,
	};
})();
