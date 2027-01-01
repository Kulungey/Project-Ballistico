extends SceneTree
## tests/validate_data.gd — Headless Phase 0 integrity & save/load smoke test
## Run: godot4 --headless -s res://tests/validate_data.gd

const DatabaseScript = preload("res://autoload/Database.gd")
const GameStateScript = preload("res://autoload/GameState.gd")
const SaveManagerScript = preload("res://autoload/SaveManager.gd")
const SquadGen = preload("res://sim/SquadGenerator.gd")
const Scheduler = preload("res://sim/FixtureScheduler.gd")
const EventEngine = preload("res://sim/EventEngine.gd")


func _init() -> void:
	var db := DatabaseScript.new()
	db.load_all()
	var gs := GameStateScript.new()
	gs.init_seed(202627)
	var sm := SaveManagerScript.new()

	var ok := true
	ok = _check(db.clubs.size() == 20, "Expected 20 clubs, got %d" % db.clubs.size()) and ok
	for c in db.clubs:
		var cid := str(c["id"])
		var rid := str(c.get("rival_id", ""))
		ok = _check(rid != cid and db.clubs_by_id.has(rid), "Invalid rival_id '%s' on club '%s'" % [rid, cid]) and ok

	for aid in db.archetypes_by_id.keys():
		var a: Dictionary = db.archetypes_by_id[aid]
		var defs: Array = a.get("default_skills", [])
		ok = _check(defs.size() >= 1 and db.skills_by_id.has(str(defs[0])), "Archetype %s missing valid skill" % aid) and ok

	var gen := SquadGen.generate_all(db.clubs, db.name_pools, db.balance, gs.used_full_names, gs.rng)
	var seen_names := {}
	var total_players := 0
	for cid in gen["rosters"].keys():
		for p in gen["rosters"][cid]:
			total_players += 1
			ok = _check(not seen_names.has(p["name"]), "Duplicate player name: %s" % p["name"]) and ok
			seen_names[p["name"]] = true
	ok = _check(total_players == 460, "Expected 460 players, got %d" % total_players) and ok

	var fixtures := Scheduler.generate(db.clubs)
	var cids: Array = db.clubs_by_id.keys()
	var max_away := Scheduler.max_consecutive_away(fixtures, cids)
	ok = _check(fixtures.size() == 380, "Expected 380 league fixtures, got %d" % fixtures.size()) and ok
	ok = _check(max_away <= 2, "max_consecutive_away must be <= 2, got %d" % max_away) and ok

	ok = _check(db.events_expanded.size() == 36, "Expected 36 expanded events, got %d" % db.events_expanded.size()) and ok
	var player := gs.finalize_creation({
		"name": "Smoke Tester",
		"origin_id": "ORIGIN_SUNDAY_LEAGUE",
		"archetype_id": "ST_POACHER",
		"agent_id": "AGENT_SHADY_UNCLE",
		"club_id": "man_unite",
		"role_skills": ["SK_BACKPOST_GHOST"],
		"traits": ["TR_CLINICAL"],
		"height_cm": 182,
		"weight_kg": 76,
	}, db)
	EventEngine.apply_active_tag(player, "kebab_flu", 2, -1)
	EventEngine.apply_active_tag(player, "kebab_flu", 3, -1)
	ok = _check(player["active_tags"].size() == 1 and int(player["active_tags"][0]["weeks_left"]) == 3, "Tag refresh failed (no double stack)") and ok

	gs.rosters = gen["rosters"]
	gs.clubs_live = gen["clubs_live"]
	gs.fixtures = fixtures
	var saved := sm.save_game(gs, "user://test_validate_save.json")
	var gs2 := GameStateScript.new()
	var loaded := sm.load_game(gs2, db, "user://test_validate_save.json")
	ok = _check(saved and loaded, "Save/load round-trip failed") and ok
	ok = _check(typeof(gs2.season) == TYPE_INT and typeof(gs2.player.get("height_cm", null)) == TYPE_INT, "JSON float->int coercion failed") and ok
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://test_validate_save.json"))

	print("VALIDATE_DATA: %s" % ("PASS" if ok else "FAIL"))
	quit(0 if ok else 1)


func _check(cond: bool, msg: String) -> bool:
	if not cond:
		push_error("[FAIL] " + msg)
	return cond
