extends RefCounted
## RivalryEngine.gd — 3-tier rivalry heat + sync_rivals() orphan cleanup

static func get_tier(heat: int, balance: Dictionary) -> String:
	var cfg: Dictionary = balance.get("rivalry", {})
	if heat >= int(cfg.get("blood_feud_min", 85)):
		return "BLOOD_FEUD"
	if heat >= int(cfg.get("toxic_min", 60)):
		return "TOXIC"
	if heat >= int(cfg.get("spicy_min", 30)):
		return "SPICY"
	return "COLD"


static func adjust_heat(rivalries: Dictionary, key: String, delta: int) -> int:
	var next := clampi(int(rivalries.get(key, 0)) + delta, 0, 100)
	rivalries[key] = next
	return next


static func sync_rivals(player: Dictionary, rosters: Dictionary, balance: Dictionary, rng: RandomNumberGenerator) -> void:
	var riv: Dictionary = player.get("rivalries", {})
	var club_id := str(player.get("club_id", ""))
	var arch_id := str(player.get("archetype_id", ""))
	var ratio := float(balance.get("rivalry", {}).get("orphan_carry_ratio", 0.5))

	# 1) Squad Seat Rival — must exist in player's current club and be healthy (injury_weeks < 8)
	var sq_id := str(riv.get("squad_rival_id", ""))
	if not _find_valid_player(rosters.get(club_id, []), sq_id):
		var best := _pick_closest(rosters.get(club_id, []), arch_id, str(player.get("pos", "ST")), "", rng)
		if not best.is_empty():
			riv["squad_rival_id"] = str(best["id"])
			riv["squad_heat"] = int(round(float(riv.get("squad_heat", 20)) * ratio))

	# 2) Archetype Nemesis — must exist in ANY OTHER club and not long-term injured
	var nem_id := str(riv.get("nemesis_player_id", ""))
	var found_nem := false
	for cid in rosters.keys():
		if str(cid) == club_id:
			continue
		if _find_valid_player(rosters[cid], nem_id):
			found_nem = true
			break
	if not found_nem:
		var ext_pool: Array = []
		for cid in rosters.keys():
			if str(cid) == club_id:
				continue
			ext_pool.append_array(rosters[cid])
		var best_nem := _pick_closest(ext_pool, arch_id, str(player.get("pos", "ST")), "", rng)
		if not best_nem.is_empty():
			riv["nemesis_player_id"] = str(best_nem["id"])
			riv["nemesis_heat"] = int(round(float(riv.get("nemesis_heat", 25)) * ratio))

	player["rivalries"] = riv


static func _find_valid_player(list: Array, pid: String) -> bool:
	if pid.is_empty():
		return false
	for p in list:
		if str(p.get("id", "")) == pid and int(p.get("injury_weeks", 0)) < 8:
			return true
	return false


static func _pick_closest(pool: Array, arch_id: String, pos: String, exclude_id: String, rng: RandomNumberGenerator) -> Dictionary:
	var exact: Array = []
	var same_pos: Array = []
	for p in pool:
		if str(p.get("id", "")) == exclude_id or int(p.get("injury_weeks", 0)) >= 8:
			continue
		if str(p.get("archetype_id", "")) == arch_id:
			exact.append(p)
		elif str(p.get("pos", "")) == pos:
			same_pos.append(p)
	var src: Array = exact if not exact.is_empty() else (same_pos if not same_pos.is_empty() else pool)
	if src.is_empty():
		return {}
	return src[rng.randi_range(0, src.size() - 1)]
