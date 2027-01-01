extends SceneTree
## tools/balance_audit.gd — Headless 10-season Dixon-Coles & scheduler verifier
## Run: godot4 --headless -s res://tools/balance_audit.gd

const DatabaseScript = preload("res://autoload/Database.gd")
const SquadGen = preload("res://sim/SquadGenerator.gd")
const Scheduler = preload("res://sim/FixtureScheduler.gd")
const MatchEngine = preload("res://sim/MatchEngine.gd")


func _init() -> void:
	var db := DatabaseScript.new()
	db.load_all()
	var rng := RandomNumberGenerator.new()
	rng.seed = 424242
	var used := {}
	var gen := SquadGen.generate_all(db.clubs, db.name_pools, db.balance, used, rng)
	var clubs_live: Dictionary = gen["clubs_live"]
	var fixtures := Scheduler.generate(db.clubs)
	var max_away := Scheduler.max_consecutive_away(fixtures, db.clubs_by_id.keys())

	var total_matches := 0
	var total_goals := 0
	var total_draws := 0
	for _s in range(10):
		for fx in fixtures:
			var h: Dictionary = clubs_live[fx["home_id"]]
			var a: Dictionary = clubs_live[fx["away_id"]]
			var res: Dictionary = MatchEngine.sim_match(h, a, db.balance, rng)
			var hg := int(res["home_goals"])
			var ag := int(res["away_goals"])
			total_matches += 1
			total_goals += hg + ag
			if hg == ag:
				total_draws += 1

	var avg_goals := float(total_goals) / float(total_matches)
	var draw_pct := (float(total_draws) / float(total_matches)) * 100.0
	print("10-SEASON AUDIT | Matches: %d | Avg Goals: %.2f (target 2.40-3.05) | Draws: %.1f%% (target 20-28%%) | Max Away: %d (<=2)" % [total_matches, avg_goals, draw_pct, max_away])
	var ok := avg_goals >= 2.40 and avg_goals <= 3.05 and draw_pct >= 20.0 and draw_pct <= 28.0 and max_away <= 2
	print("BALANCE_AUDIT: %s" % ("PASS" if ok else "FAIL"))
	quit(0 if ok else 1)
