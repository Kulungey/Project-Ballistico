extends RefCounted
## CupEngine.gd — Midweek single-leg 16-team "Tinpot Cup" (separate midweek_cup_round, never drifts league week)

static func init_cup(all_club_ids: Array, user_club_id: String, rng: RandomNumberGenerator) -> Dictionary:
	var pool: Array = []
	for cid in all_club_ids:
		if str(cid) != user_club_id:
			pool.append(str(cid))
	# Fisher-Yates shuffle with seeded rng
	for i in range(pool.size() - 1, 0, -1):
		var j := rng.randi_range(0, i)
		var tmp = pool[i]
		pool[i] = pool[j]
		pool[j] = tmp
	var entrants: Array = [user_club_id]
	entrants.append_array(pool.slice(0, 15))
	# Shuffle bracket slots
	for i in range(entrants.size() - 1, 0, -1):
		var j := rng.randi_range(0, i)
		var tmp = entrants[i]
		entrants[i] = entrants[j]
		entrants[j] = tmp
	return {
		"name": "Tinpot Cup",
		"round": 1,
		"winner": "",
		"eliminated": false,
		"ties": _pair_ties(entrants, 1),
	}


static func _pair_ties(club_ids: Array, round_num: int) -> Array:
	var ties: Array = []
	for i in range(0, club_ids.size(), 2):
		if i + 1 >= club_ids.size():
			break
		ties.append({
			"id": "CUP_R%d_%d" % [round_num, i / 2],
			"round": round_num,
			"home_id": str(club_ids[i]),
			"away_id": str(club_ids[i + 1]),
			"match_type": "CUP",
			"played": false,
			"home_goals": 0,
			"away_goals": 0,
			"winner_id": "",
			"decided_on_pens": false,
		})
	return ties


static func resolve_round(cup_state: Dictionary, clubs_live: Dictionary, match_engine: Script, balance: Dictionary, rng: RandomNumberGenerator) -> Dictionary:
	if not str(cup_state.get("winner", "")).is_empty():
		return cup_state
	var winners: Array = []
	var rnd := int(cup_state.get("round", 1))
	for tie in cup_state.get("ties", []):
		var h_id := str(tie["home_id"])
		var a_id := str(tie["away_id"])
		var res: Dictionary = match_engine.sim_match(clubs_live.get(h_id, {}), clubs_live.get(a_id, {}), balance, rng)
		tie["played"] = true
		tie["home_goals"] = int(res["home_goals"])
		tie["away_goals"] = int(res["away_goals"])
		if int(tie["home_goals"]) > int(tie["away_goals"]):
			tie["winner_id"] = h_id
		elif int(tie["away_goals"]) > int(tie["home_goals"]):
			tie["winner_id"] = a_id
		else:
			tie["decided_on_pens"] = true
			tie["winner_id"] = h_id if rng.randf() < 0.52 else a_id
		winners.append(tie["winner_id"])
	if winners.size() == 1:
		cup_state["winner"] = winners[0]
	else:
		cup_state["round"] = rnd + 1
		cup_state["ties"] = _pair_ties(winners, rnd + 1)
	return cup_state


static func interactive_shootout(player_attr: int, gk_ovr: int, dice_script: Script, rng: RandomNumberGenerator) -> Dictionary:
	var user_score := 0
	var opp_score := 0
	var log: Array = []
	for kick in range(1, 6):
		var u_res: Dictionary = dice_script.resolve(player_attr, gk_ovr, -3, 0, rng)
		if bool(u_res["pass"]):
			user_score += 1
		var o_ok := rng.randf() < 0.72
		if o_ok:
			opp_score += 1
		log.append({ "kick": kick, "user_scored": bool(u_res["pass"]), "opp_scored": o_ok, "roll": int(u_res["roll"]) })
	var sd := 6
	while user_score == opp_score and sd < 15:
		var u_sd: Dictionary = dice_script.resolve(player_attr, gk_ovr, -3, 0, rng)
		var o_sd := rng.randf() < 0.72
		if bool(u_sd["pass"]): user_score += 1
		if o_sd: opp_score += 1
		log.append({ "kick": sd, "user_scored": bool(u_sd["pass"]), "opp_scored": o_sd, "roll": int(u_sd["roll"]) })
		sd += 1
	return { "won": user_score >= opp_score, "user_score": user_score, "opp_score": opp_score, "log": log }
