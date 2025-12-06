(function () {
	const state = {
		resources: { power: 0, divinity: 0 },
		stats: { attack: 5, defense: 5, speed: 1 },
		training: { current: null },
		upgrades: { owned: {} },
		skills: {
			focus: { lastUsed: 0, active: false, expiresAt: 0 },
		},
		multipliers: {},
		settings: { tickMs: 1000, autosave: true, logLimit: 50 },
		lastTick: Date.now(),
		log: [],
	};

	window.gameState = state;

	const dom = {};

	document.addEventListener("DOMContentLoaded", init);

	function init() {
		cacheDom();
		renderEnemies();
		renderUpgrades();
		bindControls();

		window.upgrades.calculateMultipliers(state);

		const loaded = window.saveLoad.load();
		if (loaded) {
			window.saveLoad.applyLoadedState(state, loaded);
			window.upgrades.calculateMultipliers(state);
			const offlineSeconds = window.saveLoad.applyOfflineGains(state, loaded.timestamp);
			if (offlineSeconds > 0) addLog(`Applied offline gains for ${Math.floor(offlineSeconds)}s.`);
		}

		restartLoop();
		scheduleAutosave();
		updateUi();
	}

	function cacheDom() {
		dom.powerValue = document.getElementById("powerValue");
		dom.divinityValue = document.getElementById("divinityValue");
		dom.attackValue = document.getElementById("attackValue");
		dom.defenseValue = document.getElementById("defenseValue");
		dom.speedValue = document.getElementById("speedValue");
		dom.attackTrainRate = document.getElementById("attackTrainRate");
		dom.defenseTrainRate = document.getElementById("defenseTrainRate");
		dom.speedTrainRate = document.getElementById("speedTrainRate");
		dom.enemyList = document.getElementById("enemyList");
		dom.fightButton = document.getElementById("fightButton");
		dom.combatResult = document.getElementById("combatResult");
		dom.upgradeList = document.getElementById("upgradeList");
		dom.skillFocus = document.getElementById("skillFocus");
		dom.skillStatus = document.getElementById("skillStatus");
		dom.saveButton = document.getElementById("saveButton");
		dom.loadButton = document.getElementById("loadButton");
		dom.saveStatus = document.getElementById("saveStatus");
		dom.log = document.getElementById("log");
		dom.tickSpeed = document.getElementById("tickSpeed");
		dom.autosaveToggle = document.getElementById("autosaveToggle");
		dom.logLimit = document.getElementById("logLimit");
	}

	function renderEnemies() {
		const enemies = window.combat.listEnemies();
		dom.enemyList.innerHTML = "";
		enemies.forEach((enemy, idx) => {
			const wrapper = document.createElement("label");
			wrapper.className = "enemy-option";
			const radio = document.createElement("input");
			radio.type = "radio";
			radio.name = "enemy";
			radio.value = enemy.id;
			if (idx === 0) radio.checked = true;
			const span = document.createElement("span");
			span.textContent = `${enemy.name} (HP ${enemy.hp}, DPS ${enemy.dps})`;
			wrapper.appendChild(radio);
			wrapper.appendChild(span);
			dom.enemyList.appendChild(wrapper);
		});
	}

	function renderUpgrades() {
		const upgrades = window.upgrades.listUpgrades();
		dom.upgradeList.innerHTML = "";
		upgrades.forEach((u) => {
			const row = document.createElement("div");
			row.className = "upgrade-item";
			const info = document.createElement("div");
			info.innerHTML = `<strong>${u.name}</strong><br><span class="small-text">${u.desc}</span><br><span class="small-text">Cost: ${u.cost.power || 0} power / ${u.cost.divinity || 0} divinity</span>`;
			const btn = document.createElement("button");
			btn.textContent = "Buy";
			btn.dataset.upgradeId = u.id;
			row.appendChild(info);
			row.appendChild(btn);
			dom.upgradeList.appendChild(row);
		});
	}

	function bindControls() {
		document.querySelectorAll("button[data-train]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const stat = btn.getAttribute("data-train");
				state.training.current = stat;
				addLog(`Training ${stat}`);
				updateUi();
			});
		});

		dom.fightButton.addEventListener("click", () => {
			const selected = document.querySelector("input[name='enemy']:checked");
			const enemyId = selected ? selected.value : null;
			const result = window.combat.startFight(state, enemyId);
			dom.combatResult.textContent = result.message;
			if (result.ok) {
				addLog(result.message);
				updateUi();
			}
		});

		dom.upgradeList.addEventListener("click", (e) => {
			if (e.target.tagName !== "BUTTON") return;
			const id = e.target.dataset.upgradeId;
			if (window.upgrades.purchase(state, id)) {
				window.upgrades.calculateMultipliers(state);
				addLog(`Purchased ${id}`);
				updateUi();
			}
		});

		dom.skillFocus.addEventListener("click", () => {
			const now = Date.now();
			const res = window.skills.activateFocus(state, now);
			addLog(res.message);
			updateUi();
		});

		dom.saveButton.addEventListener("click", () => {
			const ts = window.saveLoad.save(state);
			dom.saveStatus.textContent = `Saved at ${new Date(ts).toLocaleTimeString()}`;
			addLog("Game saved.");
		});

		dom.loadButton.addEventListener("click", () => {
			const loaded = window.saveLoad.load();
			if (!loaded) {
				addLog("No save found.");
				return;
			}
			window.saveLoad.applyLoadedState(state, loaded);
			window.upgrades.calculateMultipliers(state);
			window.saveLoad.applyOfflineGains(state, loaded.timestamp);
			addLog("Loaded save.");
			updateUi();
		});

		dom.tickSpeed.addEventListener("change", () => {
			state.settings.tickMs = Number(dom.tickSpeed.value);
			restartLoop();
			addLog(`Tick speed set to ${state.settings.tickMs} ms`);
		});

		dom.autosaveToggle.addEventListener("change", () => {
			state.settings.autosave = dom.autosaveToggle.checked;
			scheduleAutosave();
			addLog(state.settings.autosave ? "Autosave enabled" : "Autosave disabled");
		});

		dom.logLimit.addEventListener("change", () => {
			const val = Math.min(200, Math.max(10, Number(dom.logLimit.value)));
			state.settings.logLimit = val;
			dom.logLimit.value = val;
			trimLog();
			refreshLog();
		});
	}

	function restartLoop() {
		if (state.loop) clearInterval(state.loop);
		state.loop = setInterval(tick, state.settings.tickMs);
	}

	function scheduleAutosave() {
		if (state.autosaveHandle) clearInterval(state.autosaveHandle);
		if (!state.settings.autosave) return;
		state.autosaveHandle = setInterval(() => {
			const ts = window.saveLoad.save(state);
			dom.saveStatus.textContent = `Autosaved at ${new Date(ts).toLocaleTimeString()}`;
		}, 30000);
	}

	function tick() {
		const now = Date.now();
		const delta = Math.max(0, (now - state.lastTick) / 1000);
		state.lastTick = now;

		window.upgrades.calculateMultipliers(state);
		state.resources.power += state.multipliers.powerPerSec * delta;
		state.resources.divinity += state.multipliers.divinityPerSec * delta;

		window.statsModule.tickTraining(state, delta);
		window.skills.tickSkills(state, now);

		updateUi();
	}

	function updateUi() {
		dom.powerValue.textContent = state.resources.power.toFixed(1);
		dom.divinityValue.textContent = state.resources.divinity.toFixed(2);
		dom.attackValue.textContent = state.stats.attack.toFixed(1);
		dom.defenseValue.textContent = state.stats.defense.toFixed(1);
		dom.speedValue.textContent = state.stats.speed.toFixed(1);

		dom.attackTrainRate.textContent = `+${window.statsModule.getTrainingRate(state, "attack").toFixed(2)}/s`;
		dom.defenseTrainRate.textContent = `+${window.statsModule.getTrainingRate(state, "defense").toFixed(2)}/s`;
		dom.speedTrainRate.textContent = `+${window.statsModule.getTrainingRate(state, "speed").toFixed(2)}/s`;

		const upgrades = window.upgrades.listUpgrades();
		dom.upgradeList.querySelectorAll("button").forEach((btn) => {
			const id = btn.dataset.upgradeId;
			const def = upgrades.find((u) => u.id === id);
			const owned = window.upgrades.owned(state, id);
			btn.disabled = owned || !window.upgrades.canAfford(state, def);
			btn.textContent = owned ? "Owned" : "Buy";
		});

		document.querySelectorAll("button[data-train]").forEach((btn) => {
			const stat = btn.getAttribute("data-train");
			btn.disabled = state.training.current === stat;
		});

		dom.skillFocus.disabled = state.skills.focus.active;
		dom.skillStatus.textContent = window.skills.focusStatus(state, Date.now());

		dom.tickSpeed.value = state.settings.tickMs;
		dom.autosaveToggle.checked = state.settings.autosave;
		dom.logLimit.value = state.settings.logLimit;

		refreshLog();
	}

	function addLog(message) {
		state.log.push({ message, time: new Date().toLocaleTimeString() });
		trimLog();
		refreshLog();
	}

	function trimLog() {
		while (state.log.length > state.settings.logLimit) state.log.shift();
	}

	function refreshLog() {
		dom.log.innerHTML = state.log
			.map((entry) => `<div class="log-entry">[${entry.time}] ${entry.message}</div>`)
			.join("");
	}
})();
