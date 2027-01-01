extends RefCounted
## MatchEngine.gd — Tier 1: Exact 6x6 Dixon-Coles PMF | Tier 2: 6-highlight d20 loop

const HIGHLIGHT_ACTIONS := [
	"OPEN_PLAY_SHOT", "SET_PIECE_HEADER", "ONE_VS_ONE",
	"TAP_IN_REBOUND", "PENALTY", "BUILD_UP_PASS",
]


static func _poisson(k: int, lam: float) -> float:
	var fact := 1.0
	for i in range(2, k + 1):
		fact *= float(i)
	return exp(-lam) * pow(lam, float(k)) / fact


static func _tau(x: int, y: int, lh: float, la: float, rho: float) -> float:
	if x == 0 and y == 0:
		return maxf(0.0, 1.0 - lh * la * rho)
	if x == 0 and y == 1:
		return maxf(0.0, 1.0 + lh * rho)
	if x == 1 and y == 0:
		return maxf(0.0, 1.0 + la * rho)
	if x == 1 and y == 1:
		return maxf(0.0, 1.0 - rho)
	return 1.0


static func build_pmf(home_ovr: int, away_ovr: int, balance: Dictionary) -> Array:
	var cfg: Dictionary = balance.get("dixon_coles", {})
	var rho := float(cfg.get("rho", -0.06))
	var max_g := int(cfg.get("max_goals", 5))
	var base := float(cfg.get("base_lambda", 1.18))
	var adv := float(cfg.get("home_advantage", 1.18))
	var scale := float(cfg.get("ovr_scale", 0.032))
	var min_l := float(cfg.get("min_lambda", 0.35))
	var max_l := float(cfg.get("max_lambda", 3.4))

	var diff := float(home_ovr - away_ovr)
	var lh := clampf(base * adv * exp(diff * scale), min_l, max_l)
	var la := clampf(base * exp(-diff * scale), min_l, max_l)

	var grid: Array = []
	var total := 0.0
	for x in range(max_g + 1):
		for y in range(max_g + 1):
			var p := _poisson(x, lh) * _poisson(y, la) * _tau(x, y, lh, la, rho)
			grid.append({ "x": x, "y": y, "p": p })
			total += p
	for cell in grid:
		cell["p"] = float(cell["p"]) / maxf(total, 0.00001)
	return grid


static func sim_match(home_club: Dictionary, away_club: Dictionary, balance: Dictionary, rng: RandomNumberGenerator) -> Dictionary:
	var h_ovr := int(home_club.get("ovr", home_club.get("est_ovr", 75)))
	var a_ovr := int(away_club.get("ovr", away_club.get("est_ovr", 75)))
	var pmf := build_pmf(h_ovr, a_ovr, balance)
	var u := rng.randf()
	var acc := 0.0
	var chosen := pmf[0]
	for cell in pmf:
		acc += float(cell["p"])
		if u <= acc:
			chosen = cell
			break
	return { "home_goals": int(chosen["x"]), "away_goals": int(chosen["y"]), "match_type": "LEAGUE" }


static func play_highlights(player: Dictionary, opp_club: Dictionary, dice_script: Script, balance: Dictionary, coach_order: String, rng: RandomNumberGenerator) -> Dictionary:
	var opp_ovr := int(opp_club.get("ovr", opp_club.get("est_ovr", 75)))
	var stats: Dictionary = player.get("stats", {})
	var tags_mod := 0
	for t in player.get("active_tags", []):
		tags_mod += int(t.get("roll_mod", 0))
	var order_bonus := 1 if coach_order == "ATTACK" else (-1 if coach_order == "PARK_BUS" else 0)
	var log: Array = []
	var goals := 0
	var assists := 0
	var rating := 6.4

	for i in range(6):
		var action := str(HIGHLIGHT_ACTIONS[rng.randi_range(0, HIGHLIGHT_ACTIONS.size() - 1)])
		var dc_off := int(balance.get("dc_offsets", {}).get(action, 0))
		var attr_key := "passing" if action == "BUILD_UP_PASS" else ("shooting" if action in ["OPEN_PLAY_SHOT", "PENALTY", "TAP_IN_REBOUND"] else "pace")
		var attr_val := int(stats.get(attr_key, 55))
		var ctx := tags_mod + order_bonus
		var res: Dictionary = dice_script.resolve(attr_val, opp_ovr, dc_off, ctx, rng)
		if bool(res["pass"]):
			if action == "BUILD_UP_PASS":
				assists += 1 if bool(res["crit"]) or rng.randf() < 0.4 else 0
				rating += 0.25
			else:
				goals += 1 if (action == "PENALTY" or bool(res["crit"]) or rng.randf() < 0.55) else 0
				rating += 0.45
		else:
			rating -= 0.35 if bool(res["fumble"]) else 0.12
		log.append({
			"minute": [11, 24, 38, 52, 69, 86][i],
			"action": action,
			"roll": int(res["roll"]),
			"total": int(res["total"]),
			"dc": int(res["dc"]),
			"pass": bool(res["pass"]),
			"crit": bool(res["crit"]),
			"fumble": bool(res["fumble"]),
		})
	return { "goals": goals, "assists": assists, "rating": clampf(snappedf(rating, 0.1), 4.0, 10.0), "highlights": log }
