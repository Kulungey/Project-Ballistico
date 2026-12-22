extends Node
## GameManager.gd (Autoload Singleton)
## Project Ballistico — Calendar Fixture Scheduler (UCL Wed / UEL Thu No-Sat Rule + >=2d Euro Buffer),
## Escalating Training Fatigue, Active 1-3 Day Mood/Chaos Tags, Traits, Cards/Suspensions/Injuries,
## Goofy Popups, Match Completion with Additive event_stat_deltas, and user://save.json Persistence.

const CLUBS_PATH := "res://data/clubs.json"
const EVENTS_PATH := "res://data/events.json"
const ITEMS_PATH := "res://data/items.json"
const SAVE_PATH := "user://save.json"
const RETIREMENT_AGE := 36
const WEEKS_PER_SEASON := 18
const DAYS_OF_WEEK := ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const MONTH_NAMES := ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"]
const MONTH_DAYS := [31, 30, 31, 30, 31, 31, 28, 31, 30, 31]
const RECOVERY_LOG_LINE := "Hamstring feels quiet again. Boots are by the door."

const FIRST_NAMES := [
	"Thomas", "Callum", "Owen", "Tariq", "Declan", "Liam", "Mateo", "Haruto",
	"Kieran", "Rory", "Lewis", "Darius", "Joel", "Finn", "Tomas", "Nikhil",
	"Charlie", "Archie", "Emil", "George", "Sander", "Luca", "Ellis", "Noah",
]

const LAST_NAMES := [
	"Bennett", "Barton", "Osei", "Callaghan", "Mercer", "Harrow", "Lindholm", "Kowalski",
	"Bellamy", "Takahashi", "Solberg", "Nassar", "Pritchard", "Gavin", "Donnelly", "Shaw",
	"Bates", "Keegan", "Vickers", "Sutton", "Fletcher", "Alder", "Cromwell", "Davies",
]

const POSITION_TRAITS := {
	"ST": ["shooting", "pace"],
	"MID": ["passing", "stamina"],
	"DEF": ["stamina", "passing"],
}

const STAT_LABELS := {
	"pace": "Pace", "shooting": "Shooting", "passing": "Passing",
	"stamina": "Stamina", "morale": "Morale", "form": "Form", "approval": "Approval",
}

const OUTCOME_LABELS := {
	"critical_fail": "CRITICAL FAIL", "fail": "FAIL",
	"success": "SUCCESS", "critical_success": "CRITICAL SUCCESS",
}

const GENERIC_COMMENTARY := [
	"Tidy triangle passing through the center circle.",
	"The away manager furiously gestures at the grass length.",
	"Long diagonal skips off wet turf on this cold, windy night.",
	"Fullback nails a gutter-hook overlap right down the chalk.",
	"Crowd cheers a throw-in like a cup final.",
	"Team bus eurobeat still seems to be humming in the winger's legs.",
	"Center-back stares down the striker with bizarrely calm posture.",
	"Kit man frantically digs for one un-ripped spare sock on the touchline.",
	"Referee waves play on after a firm crunch in the mud.",
	"A curling cross drifts narrowly past the back post.",
]

var clubs: Array = []
var events: Array = []
var items: Array = []

var player: Dictionary = {}
var league: Array = []
var fixtures: Array = []
var career_log: Array = []
var season_history: Array = []
var last_event_ids: Array = []
var euro_competition: String = ""
var options: Dictionary = { "match_speed": 2, "off_pitch_chance_pct": 40 }


func _ready() -> void:
	randomize()
	load_static_data()


func load_static_data() -> void:
	var c = _read_json(CLUBS_PATH)
	if typeof(c) == TYPE_DICTIONARY and c.has("clubs"):
		clubs = c["clubs"]
	var e = _read_json(EVENTS_PATH)
	if typeof(e) == TYPE_DICTIONARY and e.has("events"):
		events = e["events"]
	var it = _read_json(ITEMS_PATH)
	if typeof(it) == TYPE_DICTIONARY and it.has("items"):
		items = it["items"]


func _read_json(path: String) -> Variant:
	if not FileAccess.file_exists(path):
		return null
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return null
	var txt := f.get_as_text()
	f.close()
	return JSON.parse_string(txt)


func get_club_by_id(club_id: String) -> Dictionary:
	for club in clubs:
		if club.get("id", "") == club_id:
			return club
	return clubs[0] if clubs.size() > 0 else {}


func format_date(day_idx: int) -> String:
	var dow: String = DAYS_OF_WEEK[posmod(day_idx, 7)]
	var rem := 9 + day_idx
	for i in range(MONTH_NAMES.size()):
		if rem < MONTH_DAYS[i]:
			return "%s %s %d" % [dow, MONTH_NAMES[i], rem + 1]
		rem -= MONTH_DAYS[i]
	return "%s May %d" % [dow, rem + 1]


func get_european_comp(club: Dictionary) -> String:
	var rep := int(club.get("reputation", 70))
	if rep >= 90: return "UCL"
	if rep >= 80: return "UEL"
	return ""


## Generates 18 EPL matchweeks + midweek UCL (Wed) / UEL (Thu) with "No Saturday Rule" and >=2-day Euro buffer.
func generate_season_fixtures(club_id: String) -> Array:
	var my_club := get_club_by_id(club_id)
	euro_competition = get_european_comp(my_club)
	var euro_weeks := [2, 4, 6, 8, 11, 14]
	var euro_days: Array = []
	if not euro_competition.is_empty():
		var off := 2 if euro_competition == "UCL" else 3
		for emw in euro_weeks:
			euro_days.append((emw - 1) * 7 + off)

	var opponents: Array = []
	for c in clubs:
		if c["id"] != club_id:
			opponents.append(c)
	var half1 := opponents.duplicate()
	half1.shuffle()
	var half2 := opponents.duplicate()
	half2.shuffle()
	var result: Array = []

	for mw in range(1, 19):
		var week_start := (mw - 1) * 7
		var has_euro := not euro_competition.is_empty() and euro_weeks.has(mw)
		if has_euro:
			var euro_offset := 2 if euro_competition == "UCL" else 3
			var euro_day := week_start + euro_offset
			var e_opp: Dictionary = half1[mw % half1.size()]
			result.append({
				"id": "mw%d_%s" % [mw, euro_competition.to_lower()],
				"matchweek": mw, "day_index": euro_day,
				"date_label": format_date(euro_day),
				"competition": euro_competition,
				"kickoff": "20:00" if euro_competition == "UCL" else "18:00",
				"home_id": club_id if mw % 4 == 2 else e_opp["id"],
				"away_id": e_opp["id"] if mw % 4 == 2 else club_id,
				"rest_rule_tag": "MIDWEEK %s" % euro_competition,
				"played": false, "home_goals": 0, "away_goals": 0,
			})

		var epl_offset := 5
		var kickoff := "15:00"
		var rest_tag := "STANDARD SAT"
		if has_euro and euro_competition == "UEL":
			var move_mon := mw in [8, 14]
			epl_offset = 7 if move_mon else 6
			kickoff = "20:00" if move_mon else "14:00"
			rest_tag = "NO-SAT UEL · MON · >=2D REST" if move_mon else "NO-SAT UEL · SUN · >=2D REST"
		elif has_euro and euro_competition == "UCL":
			epl_offset = 6 if mw % 2 == 0 else 5
			kickoff = "16:30" if epl_offset == 6 else "17:30"
			rest_tag = "POST-UCL · SUN · >=2D REST" if epl_offset == 6 else "POST-UCL · SAT LATE"
		else:
			var r := randf()
			if r > 0.84:
				epl_offset = 7
				kickoff = "20:00"
				rest_tag = "TV SLOT · MON"
			elif r > 0.60:
				epl_offset = 6
				kickoff = "16:30"
				rest_tag = "TV SLOT · SUN"

		var epl_day := week_start + epl_offset
		while _collides_or_violates_euro_buffer(result, euro_days, epl_day):
			epl_day += 1
			rest_tag = "SHIFTED · >=2D REST"

		var opp: Dictionary = half1[mw - 1] if mw <= 9 else half2[mw - 10]
		result.append({
			"id": "mw%d_epl" % mw,
			"matchweek": mw, "day_index": epl_day,
			"date_label": format_date(epl_day),
			"competition": "EPL", "kickoff": kickoff,
			"home_id": club_id if mw % 2 == 1 else opp["id"],
			"away_id": opp["id"] if mw % 2 == 1 else club_id,
			"rest_rule_tag": rest_tag,
			"played": false, "home_goals": 0, "away_goals": 0,
		})

	result.sort_custom(func(a, b): return int(a["day_index"]) < int(b["day_index"]))
	return result


func _collides_or_violates_euro_buffer(existing: Array, euro_days: Array, day_idx: int) -> bool:
	for f in existing:
		if int(f["day_index"]) == day_idx:
			return true
	for ed in euro_days:
		if abs(day_idx - int(ed)) < 2:
			return true
	return false


func random_player_name() -> String:
	var fn: String = FIRST_NAMES[randi_range(0, FIRST_NAMES.size() - 1)]
	var ln: String = LAST_NAMES[randi_range(0, LAST_NAMES.size() - 1)]
	return "%s %s" % [fn, ln]


func normalize_injury_state(days_delta: int = 0) -> bool:
	var raw_days = player.get("injury_days", 0)
	var base_days := 0
	if typeof(raw_days) == TYPE_INT or typeof(raw_days) == TYPE_FLOAT:
		var num := float(raw_days)
		if is_finite(num) and num > 0.0:
			base_days = int(num)
	var was_injured := base_days > 0 or bool(player.get("injured", false))
	var next_days := maxi(0, base_days + days_delta)
	var now_injured := next_days > 0
	player["injury_days"] = next_days
	player["injured"] = now_injured
	if not now_injured:
		var kept_tags: Array = []
		for t in player.get("mood_tags", []):
			var tid := str(t.get("id", "")).to_lower()
			var tlbl := str(t.get("label", "")).to_lower()
			if tid != "injured" and not tlbl.contains("injured"):
				kept_tags.append(t)
		player["mood_tags"] = kept_tags
	return was_injured and not now_injured


func start_new_career(player_name: String, position: String, club_id: String) -> void:
	var stats := { "pace": 56, "shooting": 52, "passing": 62, "stamina": 60, "morale": 65, "form": 52 }
	if position == "ST":
		stats = { "pace": 60, "shooting": 62, "passing": 50, "stamina": 55, "morale": 65, "form": 52 }
	elif position == "DEF":
		stats = { "pace": 54, "shooting": 45, "passing": 55, "stamina": 64, "morale": 65, "form": 52 }
	var chosen_name := player_name.strip_edges()
	if chosen_name.is_empty():
		chosen_name = random_player_name()
	player = {
		"name": chosen_name,
		"position": position, "club_id": club_id,
		"age": 18, "season": 1, "week": 1, "day_index": 0,
		"approval": 48, "train_streak": 0, "mood_tags": [],
		"traits": [], "yellow_cards": 0, "suspended_matches": 0, "injury_days": 0, "injured": false,
		"buddy": {}, "rival": {}, "trophies": [],
		"stats": stats,
		"goals": 0, "assists": 0, "appearances": 0, "titles": 0,
		"cash": 40, "inventory": [], "equipped_item_id": "",
		"team_cohesion": 46, "pantry": 2, "boot_condition": "CLEAN",
	}
	league = _init_league()
	fixtures = generate_season_fixtures(club_id)
	season_history = []
	last_event_ids = []
	career_log = [{ "day": format_date(0), "summary": "Signed pro deal with %s (%s)." % [get_club_by_id(club_id)["name"], position] }]


func _init_league() -> Array:
	var rows: Array = []
	for c in clubs:
		rows.append({ "club_id": c["id"], "played": 0, "won": 0, "drawn": 0, "lost": 0, "gf": 0, "ga": 0, "points": 0 })
	return rows


func upsert_mood_tag(next_tag: Dictionary) -> void:
	var filtered: Array = []
	for t in player.get("mood_tags", []):
		if t.get("id", "") != next_tag.get("id", ""):
			filtered.append(t)
	filtered.push_front(next_tag)
	player["mood_tags"] = filtered.slice(0, 4)


func decay_mood_tags(days: int = 1) -> void:
	var kept: Array = []
	for t in player.get("mood_tags", []):
		var rem := int(t.get("days_left", 1)) - days
		if rem > 0:
			var copy: Dictionary = t.duplicate()
			copy["days_left"] = rem
			kept.append(copy)
	player["mood_tags"] = kept


func get_selection_info() -> Dictionary:
	var s: Dictionary = player["stats"]
	var ovr := roundi((float(s["pace"]) + float(s["shooting"]) + float(s["passing"]) + float(s["stamina"])) / 4.0)
	var score := roundi(ovr * 0.45 + float(player["approval"]) * 0.45 + float(s["form"]) * 0.10)
	var rep := int(get_club_by_id(player["club_id"]).get("reputation", 75))
	var start_req := 58 + roundi((rep - 75) * 0.25)
	var sub_req := 42 + roundi((rep - 75) * 0.25)
	if int(player.get("suspended_matches", 0)) > 0:
		return { "status": "reserve", "label": "Suspended", "score": score, "req": start_req, "blocked_reason": "suspended" }
	normalize_injury_state(0)
	if int(player.get("injury_days", 0)) > 0:
		return { "status": "reserve", "label": "Injured (%dd)" % int(player["injury_days"]), "score": score, "req": start_req, "blocked_reason": "injured" }
	if score >= start_req:
		return { "status": "starter", "label": "Starting XI", "score": score, "req": start_req }
	if score >= sub_req:
		return { "status": "sub", "label": "Bench (Sub)", "score": score, "req": start_req }
	return { "status": "reserve", "label": "Not Selected", "score": score, "req": start_req }


func get_fixture_on_day(day_idx: int) -> Dictionary:
	for f in fixtures:
		if not bool(f["played"]) and int(f["day_index"]) == day_idx:
			return f
	return {}


func get_next_fixture() -> Dictionary:
	for f in fixtures:
		if not bool(f["played"]) and int(f["day_index"]) >= int(player["day_index"]):
			return f
	return {}


func pick_event_by_subtypes(subtypes: Array) -> Dictionary:
	var pool: Array = []
	for ev in events:
		if subtypes.has(ev.get("subtype", "")):
			pool.append(ev)
	if pool.is_empty():
		return events[0] if events.size() > 0 else {}
	return pool[randi_range(0, pool.size() - 1)]


func get_modifier(stat_key: String) -> Dictionary:
	var s: Dictionary = player["stats"]
	var val := int(s.get(stat_key, 50))
	var attr_mod := floori(float(val - 50) / 5.0)
	var trait_mod := 2 if POSITION_TRAITS.get(player["position"], []).has(stat_key) else 0
	var form_mod := 0 if stat_key == "form" else floori(float(int(s["form"]) - 50) / 10.0)
	var mood_mod := 0
	for t in player.get("mood_tags", []):
		mood_mod += int(t.get("roll_bonus", 0))
		if t.get("stat_key", "") == stat_key:
			mood_mod += int(t.get("stat_delta", 0))
	return { "stat_key": stat_key, "attr": attr_mod, "trait": trait_mod, "form": form_mod, "mood": mood_mod, "total": attr_mod + trait_mod + form_mod + mood_mod }


func roll_choice(choice: Dictionary) -> Dictionary:
	var stat_key := str(choice.get("stat", "form"))
	var dc := int(choice.get("dc", 12))
	var mod := get_modifier(stat_key)
	var roll := randi_range(1, 20)
	var total := roll + int(mod["total"])
	var tier := "fail"
	if roll == 1: tier = "critical_fail"
	elif roll == 20 or total >= dc + 5: tier = "critical_success"
	elif total >= dc: tier = "success"
	return { "roll": roll, "dc": dc, "total": total, "mod": mod, "tier": tier, "label": OUTCOME_LABELS[tier], "outcome": choice["outcomes"][tier] }


func apply_deltas(deltas: Dictionary) -> void:
	var s: Dictionary = player["stats"]
	for k in ["pace", "shooting", "passing", "stamina", "morale", "form"]:
		if deltas.has(k): s[k] = clampi(int(s[k]) + int(deltas[k]), 1, 99)
	player["approval"] = clampi(int(player["approval"]) + int(deltas.get("approval", 0)), 0, 100)
	player["goals"] = maxi(0, int(player["goals"]) + int(deltas.get("goals", 0)))
	player["assists"] = maxi(0, int(player["assists"]) + int(deltas.get("assists", 0)))
	player["appearances"] = maxi(0, int(player["appearances"]) + int(deltas.get("appearances", 0)))
	var next_yellows := maxi(0, int(player.get("yellow_cards", 0)) + int(deltas.get("yellow_cards", 0)))
	var next_susp := int(player.get("suspended_matches", 0))
	if next_yellows >= 2:
		next_susp += 1
		next_yellows = 0
	player["yellow_cards"] = next_yellows
	player["suspended_matches"] = next_susp
	normalize_injury_state(int(deltas.get("injury_days", 0)))


func has_trait(trait_id: String) -> bool:
	for t in player.get("traits", []):
		if t.get("id", "") == trait_id:
			return true
	return false


func rest_day() -> String:
	var was_fatigued := false
	var kept: Array = []
	for t in player.get("mood_tags", []):
		if t.get("id", "") == "fatigued":
			was_fatigued = true
		else:
			kept.append(t)
	player["mood_tags"] = kept
	decay_mood_tags(1)
	player["train_streak"] = 0
	var hammy_pen := -1 if has_trait("glass_hamstring") else 0
	var stam_gain := maxi(1, (4 if was_fatigued else 2) + hammy_pen)
	var cleared_inj := normalize_injury_state(-1 if int(player.get("injury_days", 0)) > 0 else 0)
	apply_deltas({ "stamina": stam_gain, "morale": 1 })
	player["day_index"] = int(player["day_index"]) + 1
	player["week"] = mini(WEEKS_PER_SEASON, floori(int(player["day_index"]) / 7.0) + 1)
	if cleared_inj:
		career_log.push_front({ "day": format_date(int(player["day_index"])), "summary": RECOVERY_LOG_LINE })
		return RECOVERY_LOG_LINE
	return "Rested up: +%d Stamina%s." % [stam_gain, " (cleared Fatigued)" if was_fatigued else ""]


func train_stat(stat_key: String) -> String:
	var streak := int(player.get("train_streak", 0))
	var gain := 2 if randi_range(1, 100) >= 72 else 1
	var app_bonus := 0
	for t in player.get("mood_tags", []):
		app_bonus += int(t.get("approval_bonus", 0))
	var app := randi_range(4, 5) + app_bonus
	var base_cost := mini(3, 1 + streak) # -1, -2, -3 escalating cost
	var stam_cost := -(base_cost - 1) if stat_key == "stamina" else -base_cost
	apply_deltas({ stat_key: gain, "stamina": stam_cost, "form": 1, "approval": app, "morale": 1 })
	decay_mood_tags(1)
	var cleared_inj := normalize_injury_state(-1 if int(player.get("injury_days", 0)) > 0 else 0)
	player["train_streak"] = streak + 1
	var fatigued := false
	if int(player["train_streak"]) >= 3 or int(player["stats"]["stamina"]) <= 38:
		upsert_mood_tag({ "id": "fatigued", "label": "Fatigued", "effect_text": "-2 all rolls", "roll_bonus": -2, "days_left": 2 })
		fatigued = true
	player["day_index"] = int(player["day_index"]) + 1
	player["week"] = mini(WEEKS_PER_SEASON, floori(int(player["day_index"]) / 7.0) + 1)
	if cleared_inj:
		career_log.push_front({ "day": format_date(int(player["day_index"])), "summary": RECOVERY_LOG_LINE })
	var msg := "Trained %s: +%d, +%d Approval, %d Stamina.%s" % [STAT_LABELS[stat_key], gain, app, stam_cost, " FATIGUED (-2 rolls)!" if fatigued else ""]
	career_log.push_front({ "day": format_date(int(player["day_index"]) - 1), "summary": msg })
	return msg


## Mirrors TS recordCompletedFixture: merges approval_delta, event_stat_deltas, and post_match_deltas additively.
func finish_fixture(
	fix: Dictionary,
	hg: int,
	ag: int,
	played: bool,
	pg: int,
	pa: int,
	rating: float,
	app_delta: int,
	event_stat_deltas: Dictionary = {},
	post_match_deltas: Dictionary = {}
) -> bool:
	fix["played"] = true
	fix["home_goals"] = hg
	fix["away_goals"] = ag
	var was_suspended := int(player.get("suspended_matches", 0)) > 0
	var was_injured := int(player.get("injury_days", 0)) > 0
	var merged := {
		"pace": int(event_stat_deltas.get("pace", 0)) + int(post_match_deltas.get("pace", 0)),
		"shooting": int(event_stat_deltas.get("shooting", 0)) + int(post_match_deltas.get("shooting", 0)),
		"passing": int(event_stat_deltas.get("passing", 0)) + int(post_match_deltas.get("passing", 0)),
		"stamina": int(event_stat_deltas.get("stamina", 0)) + int(post_match_deltas.get("stamina", 0)),
		"morale": int(event_stat_deltas.get("morale", 0)) + int(post_match_deltas.get("morale", 0)),
		"form": int(event_stat_deltas.get("form", 0)) + int(post_match_deltas.get("form", 0)),
		"approval": app_delta + int(event_stat_deltas.get("approval", 0)) + int(post_match_deltas.get("approval", 0)),
		"goals": pg,
		"assists": pa,
		"appearances": 1 if played else 0,
		"yellow_cards": int(event_stat_deltas.get("yellow_cards", 0)),
		"injury_days": int(event_stat_deltas.get("injury_days", 0)) + int(post_match_deltas.get("injury_days", 0)) + (-1 if was_injured else 0),
	}
	apply_deltas(merged)
	if was_injured and int(player.get("injury_days", 0)) <= 0:
		career_log.push_front({ "day": fix["date_label"], "summary": RECOVERY_LOG_LINE })
	if was_suspended:
		player["suspended_matches"] = maxi(0, int(player.get("suspended_matches", 0)) - 1)
	decay_mood_tags(1)
	career_log.push_front({ "day": fix["date_label"], "summary": "[%s] %d-%d (Rating %.1f)" % [fix["competition"], hg, ag, rating] })
	player["day_index"] = int(fix["day_index"]) + 1
	player["week"] = mini(WEEKS_PER_SEASON, floori(int(player["day_index"]) / 7.0) + 1)
	if get_next_fixture().is_empty():
		player["age"] = int(player["age"]) + 1
		player["season"] = int(player["season"]) + 1
		player["week"] = 1
		player["day_index"] = 0
		player["train_streak"] = 0
		player["mood_tags"] = []
		player["yellow_cards"] = 0
		player["suspended_matches"] = 0
		player["injury_days"] = 0
		player["injured"] = false
		if int(player["age"]) >= RETIREMENT_AGE:
			return true
		fixtures = generate_season_fixtures(player["club_id"])
		league = _init_league()
	return false


func save_game() -> bool:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null: return false
	f.store_string(JSON.stringify({ "player": player, "league": league, "fixtures": fixtures, "career_log": career_log }, "\t"))
	f.close()
	return true


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func load_game() -> bool:
	var d = _read_json(SAVE_PATH)
	if typeof(d) != TYPE_DICTIONARY or not d.has("player"): return false
	player = d["player"]
	if not player.has("train_streak"): player["train_streak"] = 0
	if not player.has("mood_tags"): player["mood_tags"] = []
	if not player.has("traits"): player["traits"] = []
	if not player.has("yellow_cards"): player["yellow_cards"] = 0
	if not player.has("suspended_matches"): player["suspended_matches"] = 0
	if not player.has("injury_days"): player["injury_days"] = 0
	normalize_injury_state(0)
	if not player.has("trophies"): player["trophies"] = []
	if not player.has("buddy"): player["buddy"] = {}
	if not player.has("rival"): player["rival"] = {}
	league = d.get("league", _init_league())
	fixtures = d.get("fixtures", [])
	career_log = d.get("career_log", [])
	return true
