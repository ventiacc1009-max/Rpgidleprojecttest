(function () {
	const enemies = [
		{ id: "slime", name: "Training Slime", hp: 15, dps: 1, reward: { power: 8, divinity: 0 } },
		{ id: "goblin", name: "Cave Goblin", hp: 45, dps: 3.5, reward: { power: 20, divinity: 0.25 } },
		{ id: "elemental", name: "Lesser Elemental", hp: 100, dps: 6.5, reward: { power: 40, divinity: 0.65 } },
		{ id: "titan", name: "Stone Titan", hp: 180, dps: 11, reward: { power: 75, divinity: 1.3 } },
		{ id: "wyrm", name: "Ancient Wyrm", hp: 260, dps: 16, reward: { power: 120, divinity: 2.2 } },
		{ id: "demigod", name: "Slumbering Demigod", hp: 380, dps: 22, reward: { power: 200, divinity: 3.5 } },
	];

	function listEnemies() {
		return enemies.slice();
	}

	function startFight(state, enemyId) {
		const enemy = enemies.find((e) => e.id === enemyId);
		if (!enemy) return { ok: false, message: "No enemy selected." };

		const playerDps = window.statsModule.getPlayerDps(state);
		const playerEhp = window.statsModule.getPlayerEhp(state);

		const timeToKillEnemy = enemy.hp / Math.max(playerDps, 0.1);
		const timeToDie = playerEhp / Math.max(enemy.dps, 0.1);

		const win = timeToKillEnemy <= timeToDie;
		if (win) {
			state.resources.power += enemy.reward.power;
			state.resources.divinity += enemy.reward.divinity;
			return {
				ok: true,
				win: true,
				message: `Defeated ${enemy.name}! +${enemy.reward.power} power, +${enemy.reward.divinity.toFixed(2)} divinity`,
			};
		}

		return { ok: true, win: false, message: `${enemy.name} overwhelmed you. Train up and try again.` };
	}

	window.combat = { listEnemies, startFight };
})();
