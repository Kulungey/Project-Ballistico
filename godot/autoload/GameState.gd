extends Node
## GameState.gd — Single source of truth for Project Ballistico v1.0.1

const BiometricsRef = preload("res://sim/Biometrics.gd")

var rng: RandomNumberGenerator = RandomNumberGenerator.new()
var career_seed: int = 202627
var season: int = 1
var week: int = 1
var midweek_cup_round: int = 0
var demo_mode: bool = false

var player: Dictionary = {}
var clubs_live: Dictionary = {}
var rosters: Dictionary = {}
var fixtures: Array = []
var cup_state: Dictionary = {}
var standings: Array = []
var used_full_names: Dictionary = {}
var event_history: Dictionary = {}
var news_feed: Array = []
var career_stats: Dictionary = { "goals": 0, "assists": 0, "apps": 0, "trophies": [] }


func _ready() -> void:
	rng.seed = career_seed


func init_seed(new_seed: int) -> void:
	career_seed = new_seed
	rng.seed = new_seed


func finalize_creation(payload: Dictionary, db_node: Node = null) -> Dictionary:
	var db: Node = db_node if db_node != null else Database
	var origin_id := str(payload.get("origin_id", ""))
	var arch_id := str(payload.get("archetype_id", ""))
	var agent_id := str(payload.get("agent_id", "AGENT_SHADY_UNCLE"))
	var club_id := str(payload.get("club_id", "man_unite"))
	var role_skills: Array = payload.get("role_skills", [])
	var traits: Array = payload.get("traits", [])

	assert(not origin_id.is_empty(), "finalize_creation: origin_id required")
	assert(not arch_id.is_empty(), "finalize_creation: archetype_id required")
	assert(role_skills.size() > 0, "finalize_creation: role_skills required")
	assert(traits.size() > 0, "finalize_creation: selected traits required")

	var height_cm := clampi(int(payload.get("height_cm", 180)), 165, 202)
	var weight_kg := clampi(int(payload.get("weight_kg", 75)), 60, 98)
	var bio := BiometricsRef.compute(height_cm, weight_kg)

	var origin: Dictionary = db.get_origin(origin_id)
	var arch: Dictionary = db.get_archetype(arch_id)
	var pos := str(arch.get("pos", "ST"))

	var base_stats := { "pace": 56, "shooting": 52, "passing": 62, "stamina": 60, "morale": 65, "form": 52 }
	if pos == "ST":
		base_stats = { "pace": 60, "shooting": 62, "passing": 50, "stamina": 55, "morale": 65, "form": 52 }
	elif pos == "DEF":
		base_stats = { "pace": 54, "shooting": 45, "passing": 55, "stamina": 64, "morale": 65, "form": 52 }

	var mod_cap := int(db.balance.get("dice", {}).get("creation_mod_cap", 8))
	var combined_mods := {}
	for src in [bio.get("stat_mods", {}), origin.get("mods", {}), arch.get("mods", {})]:
		for k in src.keys():
			combined_mods[k] = int(combined_mods.get(k, 0)) + int(src[k])

	for k in base_stats.keys():
		var delta := clampi(int(combined_mods.get(k, 0)), -mod_cap, mod_cap)
		base_stats[k] = clampi(int(base_stats[k]) + delta, 1, 99)

	var favor_cfg: Dictionary = db.balance.get("staff_favor", {})
	var base_favor := rng.randi_range(int(favor_cfg.get("start_min", 22)), int(favor_cfg.get("start_max", 32)))
	var head_favor := clampi(base_favor + int(origin.get("coach_favor_delta", 0)), 0, 100)
	var asst_favor := clampi(base_favor + int(origin.get("assistant_favor_delta", 0)), 0, 100)
	var club: Dictionary = db.get_club(club_id)
	var rival_club_id := str(club.get("rival_id", ""))

	var full_name := str(payload.get("name", "Jamie Prospect")).strip_edges()
	used_full_names[full_name] = true

	player = {
		"id": "user_player",
		"name": full_name,
		"pos": pos,
		"age": int(payload.get("age", 18)),
		"club_id": club_id,
		"origin_id": origin_id,
		"archetype_id": arch_id,
		"agent_id": agent_id,
		"role_skills": role_skills.duplicate(),
		"traits": traits.duplicate(),
		"biometrics": bio,
		"height_cm": height_cm,
		"weight_kg": weight_kg,
		"stats": base_stats,
		"staff_favor": {
			"head": head_favor,
			"assistant": asst_favor,
			"weeks_below_25": 0,
			"on_loan": false,
			"loan_weeks_left": 0,
		},
		"active_tags": [],
		"persona_tags": [],
		"rivalries": {
			"club_rival_id": rival_club_id,
			"club_heat": 35,
			"nemesis_player_id": "",
			"nemesis_heat": 25,
			"squad_rival_id": "",
			"squad_heat": 20,
		},
		"injury_weeks": 0,
		"yellow_cards": 0,
		"red_cards": 0,
		"suspended_matches": 0,
		"cash": 50,
		"wage": 800,
		"contract_years": 2,
		"on_transfer_list": false,
	}

	season = 1
	week = 1
	midweek_cup_round = 0
	EventBus.state_changed.emit()
	return player


func has_skill(skill_id: String) -> bool:
	return player.get("role_skills", []).has(skill_id)


func has_trait(trait_id: String) -> bool:
	return player.get("traits", []).has(trait_id)


func get_active_club_surnames(club_id: String) -> Dictionary:
	var out := {}
	for p in rosters.get(club_id, []):
		var parts := str(p.get("name", "")).split(" ", false)
		if parts.size() > 0:
			out[parts[parts.size() - 1]] = true
	return out


func to_save_dict() -> Dictionary:
	return {
		"seed": career_seed,
		"rng_state_str": str(rng.state),
		"season": season,
		"week": week,
		"midweek_cup_round": midweek_cup_round,
		"demo_mode": demo_mode,
		"player": player.duplicate(true),
		"clubs_live": clubs_live.duplicate(true),
		"rosters": rosters.duplicate(true),
		"fixtures": fixtures.duplicate(true),
		"cup_state": cup_state.duplicate(true),
		"standings": standings.duplicate(true),
		"used_full_names": used_full_names.duplicate(true),
		"event_history": event_history.duplicate(true),
		"news_feed": news_feed.duplicate(true),
		"career_stats": career_stats.duplicate(true),
	}


func from_save_dict(d: Dictionary) -> void:
	career_seed = int(d.get("seed", 202627))
	rng.seed = career_seed
	if d.has("rng_state"):
		rng.state = int(d["rng_state"])
	season = int(d.get("season", 1))
	week = int(d.get("week", 1))
	midweek_cup_round = int(d.get("midweek_cup_round", 0))
	demo_mode = bool(d.get("demo_mode", false))
	player = d.get("player", {})
	clubs_live = d.get("clubs_live", {})
	rosters = d.get("rosters", {})
	fixtures = d.get("fixtures", [])
	cup_state = d.get("cup_state", {})
	standings = d.get("standings", [])
	used_full_names = d.get("used_full_names", {})
	event_history = d.get("event_history", {})
	news_feed = d.get("news_feed", [])
	career_stats = d.get("career_stats", { "goals": 0, "assists": 0, "apps": 0, "trophies": [] })
	EventBus.state_changed.emit()
