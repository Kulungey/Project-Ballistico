extends RefCounted
## TransferEngine.gd — Valuations, contracts, loans, and AI-to-AI churn

static func calc_value_m(ovr: int, age: int) -> float:
	var mult := 1.3 if age <= 22 else (0.95 if age <= 28 else 0.6)
	return maxf(0.4, snappedf(pow(float(ovr) / 70.0, 4.0) * 8.0 * mult, 0.1))


static func run_ai_window(rosters: Dictionary, clubs_live: Dictionary, squad_gen: Script, rng: RandomNumberGenerator, deals_count: int = 4) -> Array:
	var ids: Array = rosters.keys()
	if ids.size() < 2:
		return []
	var log: Array = []
	for _i in range(deals_count):
		var from_id := str(ids[rng.randi_range(0, ids.size() - 1)])
		var to_id := str(ids[rng.randi_range(0, ids.size() - 1)])
		if from_id == to_id:
			continue
		var from_sq: Array = rosters[from_id]
		var to_sq: Array = rosters[to_id]
		if from_sq.size() <= 18 or to_sq.size() >= 27:
			continue
		var idx := rng.randi_range(0, from_sq.size() - 1)
		var p: Dictionary = from_sq[idx]
		from_sq.remove_at(idx)
		p["club_id"] = to_id
		to_sq.append(p)
		_refresh_ratings(clubs_live, from_id, from_sq, squad_gen)
		_refresh_ratings(clubs_live, to_id, to_sq, squad_gen)
		log.append({ "player_id": p["id"], "name": p["name"], "from": from_id, "to": to_id, "fee_m": calc_value_m(int(p["ovr"]), int(p["age"])) })
	return log


static func apply_player_transfer(player: Dictionary, to_club_id: String, agent: Dictionary, clubs_live: Dictionary) -> Dictionary:
	var old_club := str(player.get("club_id", ""))
	player["club_id"] = to_club_id
	var wage_mult := float(agent.get("wage_mult", 1.0))
	player["wage"] = int(round(float(player.get("wage", 800)) * 1.2 * wage_mult))
	var target_rival := str(clubs_live.get(to_club_id, {}).get("rival_id", ""))
	var riv: Dictionary = player.get("rivalries", {})
	riv["club_rival_id"] = target_rival
	player["rivalries"] = riv
	return { "from": old_club, "to": to_club_id, "new_wage": int(player["wage"]) }


static func _refresh_ratings(clubs_live: Dictionary, cid: String, squad: Array, squad_gen: Script) -> void:
	if not clubs_live.has(cid):
		return
	var r: Dictionary = squad_gen.compute_unit_ratings(squad)
	clubs_live[cid]["att"] = r["att"]
	clubs_live[cid]["mid"] = r["mid"]
	clubs_live[cid]["def"] = r["def"]
	clubs_live[cid]["gk"] = r["gk"]
	clubs_live[cid]["ovr"] = r["ovr"]
