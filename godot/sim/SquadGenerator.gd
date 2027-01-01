extends RefCounted
## SquadGenerator.gd — Seeded 23-man est_ovr squads (460 total, zero collisions)

const ROLE_SLOTS := {
	"GK": ["STAR", "BENCH"],
	"DF": ["STAR", "CORE", "CORE", "CORE", "BENCH", "BENCH", "YOUTH"],
	"MF": ["STAR", "CORE", "CORE", "CORE", "BENCH", "BENCH", "BENCH", "YOUTH"],
	"FW": ["CORE", "CORE", "BENCH", "BENCH", "YOUTH", "YOUTH"],
}

const ARCH_BY_POS := {
	"DF": ["DEF_STOPPER", "DEF_BPD", "DEF_WINGBACK", "DEF_RAT"],
	"MF": ["MID_REGISTA", "MID_B2B", "MID_DESTROYER", "MID_TEN"],
	"FW": ["ST_POACHER", "ST_TARGET", "ST_FALSE9", "ST_PRESSER"],
}


static func generate_all(clubs: Array, name_pools: Dictionary, balance: Dictionary, used_full_names: Dictionary, rng: RandomNumberGenerator) -> Dictionary:
	var rosters := {}
	var clubs_live := {}
	var sq_cfg: Dictionary = balance.get("squad", {})
	var offsets: Dictionary = sq_cfg.get("role_offsets", {})
	var meme_chance := float(sq_cfg.get("meme_name_chance", 0.06))
	var reroll_limit := int(sq_cfg.get("reroll_limit", 25))
	var seq := 1

	for club in clubs:
		var cid := str(club["id"])
		var est_ovr := int(club.get("est_ovr", 75))
		var squad: Array = []
		var club_surnames := {}
		for pos in ["GK", "DF", "MF", "FW"]:
			var roles: Array = ROLE_SLOTS[pos]
			for r in roles:
				var span: Array = offsets.get(r, [-2, 1])
				var ovr := clampi(est_ovr + rng.randi_range(int(span[0]), int(span[1])), 45, 96)
				var age := rng.randi_range(17, 20) if r == "YOUTH" else rng.randi_range(21, 33)
				var arch_id := "GK_DEFAULT"
				if ARCH_BY_POS.has(pos):
					var list: Array = ARCH_BY_POS[pos]
					arch_id = str(list[rng.randi_range(0, list.size() - 1)])
				var pname := _roll_unique_name(name_pools, used_full_names, club_surnames, meme_chance, reroll_limit, rng)
				used_full_names[pname] = true
				var parts := pname.split(" ", false)
				if parts.size() > 0:
					club_surnames[parts[parts.size() - 1]] = true
				squad.append({
					"id": "p_%s_%03d" % [cid, seq],
					"name": pname,
					"club_id": cid,
					"pos": pos,
					"role": r,
					"archetype_id": arch_id,
					"age": age,
					"ovr": ovr,
					"shithousery": rng.randi_range(30, 99),
					"ego": rng.randi_range(30, 99),
					"chaos": rng.randi_range(30, 99),
					"work_rate": rng.randi_range(30, 99),
					"height_cm": rng.randi_range(168, 199),
					"weight_kg": rng.randi_range(63, 94),
					"injury_weeks": 0,
					"value_m": maxf(0.4, snappedf(pow(float(ovr) / 70.0, 4.0) * 8.0 * (1.25 if age <= 22 else (0.65 if age >= 30 else 1.0)), 0.1)),
				})
				seq += 1
		rosters[cid] = squad
		var ratings := compute_unit_ratings(squad)
		clubs_live[cid] = {
			"id": cid,
			"name": club["name"],
			"short": club["short"],
			"est_ovr": est_ovr,
			"tier": club["tier"],
			"playstyle": club["playstyle"],
			"rival_id": club["rival_id"],
			"head_coach": club["head_coach"],
			"assistant_coach": club["assistant_coach"],
			"att": ratings["att"],
			"mid": ratings["mid"],
			"def": ratings["def"],
			"gk": ratings["gk"],
			"ovr": ratings["ovr"],
			"board_patience": 60,
			"loss_streak": 0,
			"last_sack_week": -99,
		}
	return { "rosters": rosters, "clubs_live": clubs_live }


static func compute_unit_ratings(squad: Array) -> Dictionary:
	var sums := { "GK": 0, "DF": 0, "MF": 0, "FW": 0 }
	var cnts := { "GK": 0, "DF": 0, "MF": 0, "FW": 0 }
	for p in squad:
		var pos := str(p.get("pos", "MF"))
		if sums.has(pos):
			sums[pos] += int(p.get("ovr", 70))
			cnts[pos] += 1
	var gk := int(round(float(sums["GK"]) / maxf(1.0, float(cnts["GK"]))))
	var df := int(round(float(sums["DF"]) / maxf(1.0, float(cnts["DF"]))))
	var mf := int(round(float(sums["MF"]) / maxf(1.0, float(cnts["MF"]))))
	var fw := int(round(float(sums["FW"]) / maxf(1.0, float(cnts["FW"]))))
	return { "gk": gk, "def": df, "mid": mf, "att": fw, "ovr": int(round(float(gk + df + mf + fw) / 4.0)) }


static func _roll_unique_name(pools: Dictionary, used: Dictionary, club_surnames: Dictionary, meme_chance: float, limit: int, rng: RandomNumberGenerator) -> String:
	var memes: Array = pools.get("rare_meme_names", [])
	for _i in range(limit):
		var cand := ""
		if memes.size() > 0 and rng.randf() < meme_chance:
			cand = str(memes[rng.randi_range(0, memes.size() - 1)])
		else:
			var bucket_key := _pick_bucket(pools.get("weights", {}), rng)
			var bucket: Dictionary = pools.get("pools", {}).get(bucket_key, {})
			var firsts: Array = bucket.get("first", ["Alex"])
			var lasts: Array = bucket.get("last", ["Smith"])
			cand = "%s %s" % [firsts[rng.randi_range(0, firsts.size() - 1)], lasts[rng.randi_range(0, lasts.size() - 1)]]
		var parts := cand.split(" ", false)
		var surname := parts[parts.size() - 1] if parts.size() > 0 else cand
		if not used.has(cand) and not club_surnames.has(surname):
			return cand
	var fallback_base := "Alex Mercer"
	var bucket0: Dictionary = pools.get("pools", {}).get("uk_ireland", {})
	var f0: Array = bucket0.get("first", ["Alex"])
	var l0: Array = bucket0.get("last", ["Mercer"])
	fallback_base = "%s %s" % [f0[rng.randi_range(0, f0.size() - 1)], l0[rng.randi_range(0, l0.size() - 1)]]
	var suffix := 2
	while used.has("%s %d" % [fallback_base, suffix]):
		suffix += 1
	return "%s %d" % [fallback_base, suffix]


static func _pick_bucket(weights: Dictionary, rng: RandomNumberGenerator) -> String:
	var total := 0
	for k in weights.keys():
		total += int(weights[k])
	if total <= 0:
		return "uk_ireland"
	var roll := rng.randi_range(1, total)
	var acc := 0
	for k in weights.keys():
		acc += int(weights[k])
		if roll <= acc:
			return str(k)
	return "uk_ireland"
