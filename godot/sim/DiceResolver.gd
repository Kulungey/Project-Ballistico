extends RefCounted
## DiceResolver.gd — Shared d20 engine with runtime modifier clamp [-6, +9]

static func resolve(attr: int, opp_rating: int, action_dc: int, ctx_mod: int, rng: RandomNumberGenerator) -> Dictionary:
	var roll := rng.randi_range(1, 20)
	var attr_mod := int(floor((attr - 50) / 10.0))
	var clamped_ctx := clampi(ctx_mod, -6, 9) # Stops mid-season stacking from flattening DCs
	var dc := 10 + int(floor((opp_rating - 60) / 6.0)) + action_dc
	var total := roll + attr_mod + clamped_ctx
	return {
		"roll": roll,
		"total": total,
		"dc": dc,
		"attr_mod": attr_mod,
		"ctx_mod": clamped_ctx,
		"crit": roll == 20,
		"fumble": roll == 1,
		"pass": roll == 20 or (roll != 1 and total >= dc),
	}
