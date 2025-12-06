(function () {
	const focusSkill = {
		id: "focus",
		name: "Focus",
		cooldownMs: 20000,
		durationMs: 10000,
	};

	function activateFocus(state, now) {
		const skill = state.skills.focus;
		const readyAt = skill.lastUsed + focusSkill.cooldownMs;
		if (now < readyAt) {
			const remaining = Math.max(0, Math.ceil((readyAt - now) / 1000));
			return { ok: false, message: `Cooling down (${remaining}s)` };
		}
		skill.active = true;
		skill.expiresAt = now + focusSkill.durationMs;
		skill.lastUsed = now;
		return { ok: true, message: "Focus active: training boosted" };
	}

	function tickSkills(state, now) {
		const skill = state.skills.focus;
		if (skill.active && now >= skill.expiresAt) {
			skill.active = false;
		}
	}

	function focusStatus(state, now) {
		const skill = state.skills.focus;
		if (skill.active) {
			const remaining = Math.max(0, Math.ceil((skill.expiresAt - now) / 1000));
			return `Focus active (${remaining}s)`;
		}
		const readyAt = skill.lastUsed + focusSkill.cooldownMs;
		if (now < readyAt) {
			const remaining = Math.max(0, Math.ceil((readyAt - now) / 1000));
			return `Cooldown (${remaining}s)`;
		}
		return "Ready";
	}

	window.skills = {
		focusSkill,
		activateFocus,
		tickSkills,
		focusStatus,
	};
})();
