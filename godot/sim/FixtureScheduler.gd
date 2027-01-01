extends RefCounted
## FixtureScheduler.gd — Berger Table 38-week double round-robin (380 matches, max_consecutive_away <= 2)

static func generate(clubs: Array) -> Array:
	var ids: Array = []
	for c in clubs:
		ids.append(str(c["id"]))
	var n := ids.size()
	if n < 2 or n % 2 != 0:
		return []

	var rounds := n - 1
	var half := n / 2
	var rotating := ids.slice(1)
	var fixed := str(ids[0])
	var first_half: Array = []

	for r in range(rounds):
		var circle: Array = [fixed]
		circle.append_array(rotating)
		var week := r + 1
		for i in range(half):
			var a := str(circle[i])
			var b := str(circle[n - 1 - i])
			var home := a
			var away := b
			if i == 0:
				home = a if (r % 2 == 0) else b
				away = b if (r % 2 == 0) else a
			else:
				home = a if (i % 2 == 1) else b
				away = b if (i % 2 == 1) else a
			first_half.append({
				"id": "L_W%02d_%s_%s" % [week, home, away],
				"week": week,
				"home_id": home,
				"away_id": away,
				"match_type": "LEAGUE",
				"played": false,
				"home_goals": 0,
				"away_goals": 0,
			})
		var moved = rotating.pop_back()
		rotating.push_front(moved)

	# Reversed second-half order with swapped venues eliminates 19->20 repeat streaks (max away <= 2)
	var second_half: Array = []
	for fx in first_half:
		var w2 := (rounds * 2 + 1) - int(fx["week"])
		second_half.append({
			"id": "L_W%02d_%s_%s" % [w2, fx["away_id"], fx["home_id"]],
			"week": w2,
			"home_id": fx["away_id"],
			"away_id": fx["home_id"],
			"match_type": "LEAGUE",
			"played": false,
			"home_goals": 0,
			"away_goals": 0,
		})
	first_half.append_array(second_half)
	first_half.sort_custom(func(a, b): return int(a["week"]) < int(b["week"]))
	return first_half


static func max_consecutive_away(fixtures: Array, club_ids: Array) -> int:
	var best := 0
	var ordered := fixtures.duplicate()
	ordered.sort_custom(func(a, b): return int(a["week"]) < int(b["week"]))
	for cid in club_ids:
		var run := 0
		for fx in ordered:
			if str(fx["away_id"]) == str(cid):
				run += 1
				if run > best:
					best = run
			elif str(fx["home_id"]) == str(cid):
				run = 0
	return best
