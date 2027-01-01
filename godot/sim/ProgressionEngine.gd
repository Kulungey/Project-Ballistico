extends RefCounted
## ProgressionEngine.gd — Training, aging, XP, injuries, stamina, tag decay

static func train_weekly(player: Dictionary, stat_key: String, xp_mult: float, rng: RandomNumberGenerator) -> Dictionary:
	var stats: Dictionary = player.get("stats", {})
	var cur := int(stats.get(stat_key, 55))
	var base_gain := 2 if rng.randf() < 0.35 * xp_mult else 1
	var age := int(player.get("age", 18))
	if age >= 31:
		base_gain = 1 if rng.randf() < 0.45 else 0
	stats[stat_key] = clampi(cur + base_gain, 1, 99)
	stats["stamina"] = clampi(int(stats.get("stamina", 60)) - 1, 1, 99)
	player["stats"] = stats
	return { "stat": stat_key, "gain": base_gain, "new_val": int(stats[stat_key]) }


static func age_player_season(player: Dictionary, balance: Dictionary, rng: RandomNumberGenerator) -> bool:
	var cfg: Dictionary = balance.get("progression", {})
	var age := int(player.get("age", 18)) + 1
	player["age"] = age
	var decline_age := int(cfg.get("decline_age", 31))
	var stats: Dictionary = player.get("stats", {})
	if age >= decline_age:
		for k in ["pace", "stamina"]:
			stats[k] = clampi(int(stats.get(k, 50)) - rng.randi_range(1, 3), 20, 99)
	elif age <= int(cfg.get("peak_age_start", 24)):
		for k in ["pace", "shooting", "passing"]:
			stats[k] = clampi(int(stats.get(k, 50)) + rng.randi_range(0, 1), 20, 99)
	player["stats"] = stats
	player["injury_weeks"] = maxi(0, int(player.get("injury_weeks", 0)) - 4)
	return age >= int(cfg.get("retirement_age", 36))


static func tick_injury(player: Dictionary) -> void:
	var iw := int(player.get("injury_weeks", 0))
	if iw > 0:
		player["injury_weeks"] = iw - 1
