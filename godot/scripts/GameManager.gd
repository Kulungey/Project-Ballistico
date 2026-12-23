extends Node
## GameManager.gd (Autoload Singleton — Project Ballistico v0.2.1)
## ---------------------------------------------------------------------------
## Node-Path Contract (expected in res://scenes/Main.tscn):
##   Main (Control, script: res://scripts/Main.gd)
##     - Optional future scene nodes can subscribe to GameManager signals:
##         state_updated()
##         status_changed(status_id: String, active: bool)
##         loan_resolved(loan_id: String, paid: bool)
##         wire_updated(headline: String)
##         match_finished(result: Dictionary)
##     - Expected autoload path: /root/GameManager (configured in project.godot).
## ---------------------------------------------------------------------------
## Mirrors the TypeScript v0.2.1 simulation core:
##   - 20-club 2026-27 EPL lineup, 38-week Berger round-robin (380 full / 190 half)
##   - Frozen domestic cups & continental competitions for 0.2.1
##   - Symmetric 3-tier rivalries (NEUTRAL / MODERATE / BITTER)
##   - Club morale (0-100), momentum (-3..+3), [MELTDOWN] (-10 at <= 25 morale)
##   - Match pressure (1..10), 1/3 STEP UP rally speech, squadRespect & 5 teammate archetypes
##   - 5 Character Creation Origin Traits
##   - Shared JSON parity: clubs.json, events.json, items.json, news_pool.json
##   - schema_version = 2 + migrate_save() for legacy v1/v2 saves
##   - active_statuses[] (max 6) with daily decay and roll modifiers
##   - UK U18 economy: CARD_FLOOR = 0, EMERGENCY_BUFFER = -25, buddy/lender loans
##   - Weekly loan compounding, pawn resale (55%), mandatory charge distress
##   - Injury severity tiers (KNOCK / STRAIN / SERIOUS) + auto-clear at <= 0 days
##   - Anti-repetition cooldown bags for events and live news wire

signal state_updated
signal status_changed(status_id: String, active: bool)
signal loan_resolved(loan_id: String, paid: bool)
signal wire_updated(headline: String)
signal match_finished(result: Dictionary)

const CLUBS_PATH := "res://data/clubs.json"
const EVENTS_PATH := "res://data/events.json"
const ITEMS_PATH := "res://data/items.json"
const NEWS_POOL_PATH := "res://data/news_pool.json"
const SAVE_PATH := "user://save.json"
const SAVE_SCHEMA_VERSION := 2
const RETIREMENT_AGE := 36
const WEEKS_PER_SEASON := 38
const CUPS_FROZEN_BADGE := "[DOMESTIC CUPS — FROZEN FOR 0.2.1]"
const CONTINENTAL_FROZEN_BADGE := "[CONTINENTAL — FROZEN]"
const CARD_FLOOR := 0
const EMERGENCY_BUFFER := -25
const MAX_ACTIVE_STATUSES := 6
const EVENT_COOLDOWN_WEEKS := 6
const PRE_MATCH_HEADSPACE_POOL_COUNT := 18
const POST_MATCH_OPTIONS_POOL_COUNT := 20
const MAX_LENDER_LOAN := 100
const LENDER_MIN_INTEREST := 0.15
const LENDER_MAX_INTEREST := 0.25
const BUDDY_LOAN_MIN := 20
const BUDDY_LOAN_MAX := 80
const PAWN_RESALE_RATE := 0.55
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

const STATUS_CATALOG := {
	"hot_streak": { "label": "Hot Streak", "kind": "buff", "roll_mod": 2, "days": 3 },
	"locker_darling": { "label": "Locker Darling", "kind": "buff", "roll_mod": 1, "days": 4 },
	"well_rested": { "label": "Well Rested", "kind": "buff", "roll_mod": 1, "days": 2 },
	"big_match_nerve": { "label": "Big Match Nerve", "kind": "buff", "roll_mod": 2, "days": 2 },
	"canal_zen": { "label": "Canal Zen", "kind": "buff", "roll_mod": 1, "days": 3 },
	"boot_magic": { "label": "Boot Magic", "kind": "buff", "roll_mod": 1, "days": 3 },
	"sleep_deprived": { "label": "Sleep Deprived", "kind": "debuff", "roll_mod": -2, "days": 2 },
	"media_darling_curse": { "label": "Media Curse", "kind": "debuff", "roll_mod": -1, "days": 3 },
	"heavy_legs": { "label": "Heavy Legs", "kind": "debuff", "roll_mod": -1, "days": 2 },
	"locker_room_pariah": { "label": "Locker Pariah", "kind": "debuff", "roll_mod": -2, "days": 3 },
	"yellow_card_shadow": { "label": "On a Booking", "kind": "debuff", "roll_mod": -1, "days": 2 },
	"tactical_confusion": { "label": "Tactical Drift", "kind": "debuff", "roll_mod": -1, "days": 2 },
	"financial_distress": { "label": "Financial Distress", "kind": "debuff", "roll_mod": -2, "days": 5 },
	"restless": { "label": "Restless", "kind": "debuff", "roll_mod": -1, "days": 2 },
	"sugar_crash": { "label": "Sugar Crash", "kind": "debuff", "roll_mod": -1, "days": 1 },
	"rallied": { "label": "Rallied", "kind": "buff", "roll_mod": 2, "days": 1 },
	"giant_killer": { "label": "Giant Killer", "kind": "buff", "roll_mod": 3, "days": 1 },
	"flat_speech": { "label": "Flat Speech", "kind": "debuff", "roll_mod": -1, "days": 1 },
	"fired_up": { "label": "Fired Up", "kind": "buff", "roll_mod": 1, "days": 2 },
}

const ORIGIN_TRAITS := {
	"academy_golden_boy": {
		"name": "Academy Golden Boy",
		"stat_mods": { "passing": 2, "morale": 1 },
		"gaffer_trust_delta": 10,
		"hard_leader_delta": -10,
		"quiet_grinder_delta": -10,
		"ignore_u19_penalty": false,
	},
	"street_cage_baller": {
		"name": "Street Cage Baller",
		"stat_mods": { "pace": 2, "shooting": 2 },
		"gaffer_trust_delta": -5,
		"hard_leader_delta": -4,
		"quiet_grinder_delta": 0,
		"ignore_u19_penalty": false,
	},
	"old_head": {
		"name": "Old Head",
		"stat_mods": { "morale": 2, "stamina": 1, "pace": -1 },
		"gaffer_trust_delta": 0,
		"hard_leader_delta": 6,
		"quiet_grinder_delta": 4,
		"ignore_u19_penalty": true,
	},
	"grafter": {
		"name": "Grafter",
		"stat_mods": { "stamina": 2, "form": 2, "passing": -1 },
		"gaffer_trust_delta": 3,
		"hard_leader_delta": 10,
		"quiet_grinder_delta": 10,
		"ignore_u19_penalty": false,
	},
	"silver_tongued_maverick": {
		"name": "Silver-Tongued Maverick",
		"stat_mods": { "morale": 2, "shooting": 1 },
		"gaffer_trust_delta": -2,
		"hard_leader_delta": -5,
		"quiet_grinder_delta": -2,
		"ignore_u19_penalty": false,
	},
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
var news_pool: Array = []

var player: Dictionary = {}
var league: Array = []
var club_states: Dictionary = {}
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
	var np = _read_json(NEWS_POOL_PATH)
	if typeof(np) == TYPE_ARRAY:
		news_pool = np
	elif typeof(np) == TYPE_DICTIONARY and np.has("entries"):
		news_pool = np["entries"]
	elif typeof(np) == TYPE_DICTIONARY and np.has("items"):
		news_pool = np["items"]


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


## Frozen for Project Ballistico 0.2.1 (returns empty string).
func get_european_comp(_club: Dictionary) -> String:
	return ""


## Symmetric 3-tier rivalry lookup accepting club ids or 3-letter codes.
func get_rivalry_tier(home_id: String, away_id: String) -> String:
	if home_id == away_id:
		return "NEUTRAL"
	var home_c := _find_club_by_id_or_code(home_id)
	var away_c := _find_club_by_id_or_code(away_id)
	if home_c.is_empty() or away_c.is_empty():
		return "NEUTRAL"
	var h_riv: Dictionary = home_c.get("rivalries", {})
	var a_riv: Dictionary = away_c.get("rivalries", {})
	var h_bitter: Array = h_riv.get("bitter", [])
	var a_bitter: Array = a_riv.get("bitter", [])
	var h_mod: Array = h_riv.get("moderate", [])
	var a_mod: Array = a_riv.get("moderate", [])
	if _list_matches_club(h_bitter, away_c) or _list_matches_club(a_bitter, home_c):
		return "BITTER"
	if _list_matches_club(h_mod, away_c) or _list_matches_club(a_mod, home_c):
		return "MODERATE"
	return "NEUTRAL"


func _find_club_by_id_or_code(id_or_code: String) -> Dictionary:
	for c in clubs:
		if str(c.get("id", "")) == id_or_code or str(c.get("code", "")) == id_or_code:
			return c
	return {}


func _list_matches_club(entries: Array, target: Dictionary) -> bool:
	var tid := str(target.get("id", ""))
	var tcode := str(target.get("code", ""))
	for item in entries:
		var s := str(item)
		if s == tid or s == tcode:
			return true
	return false


func create_initial_club_states() -> Dictionary:
	var out := {}
	for c in clubs:
		var cid := str(c.get("id", ""))
		out[cid] = {
			"club_id": cid,
			"morale": int(c.get("morale", 55)),
			"momentum": int(c.get("momentum", 0)),
		}
	return out


func get_effective_club_ovr(club: Dictionary, dynamic_state: Dictionary = {}) -> Dictionary:
	var base_ovr := roundi((float(club.get("attack", 70)) + float(club.get("defense", 70))) / 2.0)
	var morale := clampi(int(dynamic_state.get("morale", club.get("morale", 55))), 0, 100)
	var momentum := clampi(int(dynamic_state.get("momentum", club.get("momentum", 0))), -3, 3)
	var is_meltdown := morale <= 25
	var morale_adj := roundi(float(morale - 50) * 0.35)
	var momentum_adj := momentum * 4
	var meltdown_pen := -10 if is_meltdown else 0
	return {
		"effective_ovr": base_ovr + morale_adj + momentum_adj + meltdown_pen,
		"base_ovr": base_ovr,
		"morale": morale,
		"momentum": momentum,
		"is_meltdown": is_meltdown,
	}


func update_club_morale_and_momentum(current: Dictionary, result: String, rivalry_tier: String = "NEUTRAL") -> Dictionary:
	var swing := 8 if rivalry_tier == "BITTER" else (4 if rivalry_tier == "MODERATE" else 0)
	var out := current.duplicate()
	var m := int(out.get("morale", 55))
	var mom := int(out.get("momentum", 0))
	if result == "WIN":
		out["morale"] = clampi(m + 7 + swing, 0, 100)
		out["momentum"] = clampi(mom + 1, -3, 3)
	elif result == "LOSS":
		out["morale"] = clampi(m - 7 - swing, 0, 100)
		out["momentum"] = clampi(mom - 1, -3, 3)
	else:
		out["morale"] = clampi(m + (1 if m < 45 else -1), 0, 100)
		out["momentum"] = mom - 1 if mom > 0 else (mom + 1 if mom < 0 else 0)
	return out


func calculate_match_pressure(base: int, rivalry_tier: String, opp_eff_ovr: int, player_eff_ovr: int, team_morale: int) -> int:
	var riv_bonus := 2 if rivalry_tier == "BITTER" else (1 if rivalry_tier == "MODERATE" else 0)
	var gap := opp_eff_ovr - player_eff_ovr
	var underdog_bonus := 2 if gap >= 12 else (1 if gap >= 8 else 0)
	var morale_relief := roundi(float(team_morale - 50) / 15.0)
	return clampi(base + riv_bonus + underdog_bonus - morale_relief, 1, 10)


func should_trigger_step_up(opp_eff_ovr: int, player_eff_ovr: int, team_morale: int, rivalry_tier: String, roll_override: float = -1.0) -> bool:
	var eligible := (opp_eff_ovr - player_eff_ovr >= 8) or (team_morale < 45) or (rivalry_tier == "BITTER")
	if not eligible:
		return false
	var v := roll_override if roll_override >= 0.0 else randf()
	return v < (1.0 / 3.0)


func resolve_step_up_speech(club_name: String, forced_roll: int = -1, dc: int = 12) -> Dictionary:
	var rolled := forced_roll if forced_roll > 0 else randi_range(1, 20)
	var comp_mod := floori(float(int(player["stats"]["morale"]) - 50) / 5.0)
	var respect_bonus := 2 if int(player.get("squad_respect", 42)) >= 60 else 0
	var origin_bonus := 2 if str(player.get("origin_trait_id", "")) == "old_head" else 0
	var total := rolled + comp_mod + respect_bonus + origin_bonus
	if rolled == 20 or (rolled != 1 and total >= dc + 5):
		return { "tier": "CRIT", "status_grant": "giant_killer", "bonus_status": "fired_up", "morale_delta": 15, "total": total, "rolled": rolled, "dc": dc, "club": club_name }
	if rolled != 1 and total >= dc:
		return { "tier": "SUCCESS", "status_grant": "rallied", "bonus_status": "", "morale_delta": 15, "total": total, "rolled": rolled, "dc": dc, "club": club_name }
	return { "tier": "FAIL", "status_grant": "flat_speech", "bonus_status": "", "morale_delta": -5, "total": total, "rolled": rolled, "dc": dc, "club": club_name }


func compute_initial_squad_respect(age: int, origin_trait_id: String = "") -> int:
	var ignore_u19 := false
	if ORIGIN_TRAITS.has(origin_trait_id):
		ignore_u19 = bool(ORIGIN_TRAITS[origin_trait_id].get("ignore_u19_penalty", false))
	var base := 52
	var pen := -10 if (age <= 19 and not ignore_u19) else 0
	return clampi(base + pen, 0, 100)


func build_club_teammates(buddy_name: String, age: int, origin_trait_id: String = "") -> Array:
	var spec: Dictionary = ORIGIN_TRAITS.get(origin_trait_id, {})
	var is_u19 := age <= 19 and not bool(spec.get("ignore_u19_penalty", false))
	return [
		{ "id": "tm_captain", "name": "G. Barrow", "pos": "CB", "age": 31, "personality": "HARD_LEADER", "approval": clampi(55 + (-15 if is_u19 else 0) + int(spec.get("hard_leader_delta", 0)), 0, 100) },
		{ "id": "tm_buddy", "name": buddy_name, "pos": "MF", "age": 25, "personality": "CHILL_VET", "approval": clampi(65, 0, 100) },
		{ "id": "tm_maverick", "name": "D. Kowal", "pos": "RW", "age": 23, "personality": "MAVERICK", "approval": 48 },
		{ "id": "tm_company", "name": "R. Penn", "pos": "CM", "age": 27, "personality": "COMPANY_MAN", "approval": clampi(50 + roundi(float(spec.get("gaffer_trust_delta", 0)) * 0.5), 0, 100) },
		{ "id": "tm_grinder", "name": "T. Hesketh", "pos": "LB", "age": 29, "personality": "QUIET_GRINDER", "approval": clampi(52 + (-5 if is_u19 else 0) + int(spec.get("quiet_grinder_delta", 0)), 0, 100) },
	]


## Berger / circle-method round-robin generator.
## 20 clubs -> 19 weeks / 190 matches (half), 38 weeks / 380 matches (full).
func generate_league_round_robin(half_only: bool = false) -> Array:
	var ids: Array = []
	for c in clubs:
		ids.append(str(c.get("id", "")))
	if ids.size() % 2 != 0:
		return []
	var n := ids.size()
	var rounds := n - 1
	var half := n / 2
	var rotating := ids.slice(1)
	var fixed := str(ids[0])
	var first_half: Array = []

	for r in range(rounds):
		var circle: Array = [fixed]
		circle.append_array(rotating)
		var mw := r + 1
		var day_idx := r * 7 + 5
		for i in range(half):
			var a := str(circle[i])
			var b := str(circle[n - 1 - i])
			var home_id := a if (r + i) % 2 == 0 else b
			var away_id := b if home_id == a else a
			var riv := get_rivalry_tier(home_id, away_id)
			first_half.append({
				"id": "mw%d_%s_%s" % [mw, home_id, away_id],
				"matchweek": mw, "day_index": day_idx,
				"date_label": format_date(day_idx),
				"competition": "EPL", "kickoff": "15:00",
				"home_id": home_id, "away_id": away_id,
				"rivalry_tier": riv,
				"is_derby": riv == "BITTER",
				"rest_rule_tag": "STANDARD SAT",
				"played": false, "home_goals": 0, "away_goals": 0,
			})
		var last = rotating.pop_back()
		rotating.push_front(last)

	if half_only:
		return first_half

	var second_half: Array = []
	for fx in first_half:
		var mw2 := int(fx["matchweek"]) + rounds
		var day2 := (mw2 - 1) * 7 + 5
		second_half.append({
			"id": "mw%d_%s_%s" % [mw2, fx["away_id"], fx["home_id"]],
			"matchweek": mw2, "day_index": day2,
			"date_label": format_date(day2),
			"competition": "EPL", "kickoff": "15:00",
			"home_id": fx["away_id"], "away_id": fx["home_id"],
			"rivalry_tier": fx["rivalry_tier"],
			"is_derby": fx["is_derby"],
			"rest_rule_tag": "STANDARD SAT",
			"played": false, "home_goals": 0, "away_goals": 0,
		})
	first_half.append_array(second_half)
	return first_half


## Extracts the player's 38 EPL fixtures for 0.2.1 (cups & continental frozen).
func generate_season_fixtures(club_id: String) -> Array:
	euro_competition = ""
	var all_fx := generate_league_round_robin(false)
	var mine: Array = []
	for f in all_fx:
		if str(f["home_id"]) == club_id or str(f["away_id"]) == club_id:
			mine.append(f)
	mine.sort_custom(func(a, b): return int(a["day_index"]) < int(b["day_index"]))
	return mine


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


func get_injury_severity(days: int) -> String:
	if days <= 0: return ""
	if days <= 2: return "KNOCK"
	if days <= 5: return "STRAIN"
	return "SERIOUS"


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
	player["injury_severity"] = get_injury_severity(next_days)
	if not now_injured:
		var kept_tags: Array = []
		for t in player.get("mood_tags", []):
			var tid := str(t.get("id", "")).to_lower()
			var tlbl := str(t.get("label", "")).to_lower()
			if tid != "injured" and not tlbl.contains("injured"):
				kept_tags.append(t)
		player["mood_tags"] = kept_tags
	return was_injured and not now_injured


func grant_status(status_id: String, duration_override: int = -1) -> void:
	if not STATUS_CATALOG.has(status_id):
		return
	var spec: Dictionary = STATUS_CATALOG[status_id]
	var days: int = duration_override if duration_override > 0 else int(spec["days"])
	var statuses: Array = player.get("active_statuses", [])
	var next: Array = []
	for st in statuses:
		if str(st.get("id", "")) != status_id:
			next.append(st)
	next.push_front({
		"id": status_id,
		"label": spec["label"],
		"kind": spec["kind"],
		"roll_mod": int(spec["roll_mod"]),
		"days_left": days,
	})
	player["active_statuses"] = next.slice(0, MAX_ACTIVE_STATUSES)
	emit_signal("status_changed", status_id, true)


func remove_status(status_id: String) -> void:
	var statuses: Array = player.get("active_statuses", [])
	var kept: Array = []
	var removed := false
	for st in statuses:
		if str(st.get("id", "")) == status_id:
			removed = true
		else:
			kept.append(st)
	player["active_statuses"] = kept
	if removed:
		emit_signal("status_changed", status_id, false)


func tick_active_statuses(days: int = 1) -> void:
	var kept: Array = []
	for st in player.get("active_statuses", []):
		var rem := int(st.get("days_left", 1)) - days
		if rem > 0:
			var copy: Dictionary = st.duplicate()
			copy["days_left"] = rem
			kept.append(copy)
		else:
			emit_signal("status_changed", str(st.get("id", "")), false)
	player["active_statuses"] = kept


func get_status_roll_modifier() -> int:
	var total := 0
	for st in player.get("active_statuses", []):
		total += int(st.get("roll_mod", 0))
	return total


func sync_debt_total() -> int:
	var total := 0
	for loan in player.get("loans", []):
		total += maxi(0, int(loan.get("balance", 0)))
	player["debt"] = total
	return total


func can_afford_card_purchase(cost: int) -> bool:
	return int(player.get("cash", 0)) - cost >= CARD_FLOOR


func apply_mandatory_charge(amount: int) -> bool:
	var next_cash := int(player.get("cash", 0)) - amount
	var clamped := maxi(EMERGENCY_BUFFER, next_cash)
	player["cash"] = clamped
	if next_cash < EMERGENCY_BUFFER:
		player["financial_distress"] = true
		grant_status("financial_distress")
		return true
	return false


func request_buddy_loan(amount: int, roll_override: int = -1) -> Dictionary:
	var clamped := clampi(amount, BUDDY_LOAN_MIN, BUDDY_LOAN_MAX)
	var trust := int(player.get("buddy_trust", 50))
	var mod := floori(float(trust - 50) / 10.0)
	var dc := 11 if clamped <= 40 else (13 if clamped <= 60 else 15)
	var roll := roll_override if roll_override > 0 else randi_range(1, 20)
	var ok := roll == 20 or (roll != 1 and roll + mod >= dc)
	if ok:
		var loans: Array = player.get("loans", [])
		var lid := "buddy_%d" % int(player.get("day_index", 0))
		loans.append({
			"id": lid,
			"lender": "buddy",
			"principal": clamped,
			"balance": clamped,
			"weekly_rate": 0.0,
			"taken_day": int(player.get("day_index", 0)),
		})
		player["loans"] = loans
		player["cash"] = int(player.get("cash", 0)) + clamped
		sync_debt_total()
		emit_signal("state_updated")
		return { "ok": true, "amount": clamped, "roll": roll, "dc": dc }
	player["buddy_trust"] = clampi(trust - 4, 0, 100)
	emit_signal("state_updated")
	return { "ok": false, "amount": 0, "roll": roll, "dc": dc }


func request_lender_advance(amount: int) -> Dictionary:
	var clamped := clampi(amount, 10, MAX_LENDER_LOAN)
	var rate := LENDER_MIN_INTEREST if clamped <= 50 else LENDER_MAX_INTEREST
	var loans: Array = player.get("loans", [])
	var lid := "lender_%d" % int(player.get("day_index", 0))
	loans.append({
		"id": lid,
		"lender": "lender",
		"principal": clamped,
		"balance": clamped,
		"weekly_rate": rate,
		"taken_day": int(player.get("day_index", 0)),
	})
	player["loans"] = loans
	player["cash"] = int(player.get("cash", 0)) + clamped
	sync_debt_total()
	emit_signal("state_updated")
	return { "ok": true, "id": lid, "amount": clamped, "rate": rate }


func repay_loan(loan_id: String, amount: int) -> bool:
	var loans: Array = player.get("loans", [])
	var kept: Array = []
	var paid_any := false
	for loan in loans:
		if str(loan.get("id", "")) == loan_id:
			var bal := int(loan.get("balance", 0))
			var pay := mini(bal, mini(amount, maxi(0, int(player.get("cash", 0)))))
			if pay <= 0:
				return false
			paid_any = true
			player["cash"] = int(player.get("cash", 0)) - pay
			var rem := bal - pay
			if rem > 0:
				var copy: Dictionary = loan.duplicate()
				copy["balance"] = rem
				kept.append(copy)
			else:
				emit_signal("loan_resolved", loan_id, true)
		else:
			kept.append(loan)
	player["loans"] = kept
	sync_debt_total()
	if sync_debt_total() == 0:
		player["financial_distress"] = false
		remove_status("financial_distress")
	emit_signal("state_updated")
	return paid_any


func compound_weekly_loans() -> int:
	var interest_total := 0
	var next_loans: Array = []
	for loan in player.get("loans", []):
		var copy: Dictionary = loan.duplicate()
		var rate := float(copy.get("weekly_rate", 0.0))
		if rate > 0.0:
			var add := maxi(1, roundi(float(copy.get("balance", 0)) * rate))
			copy["balance"] = int(copy.get("balance", 0)) + add
			interest_total += add
		next_loans.append(copy)
	player["loans"] = next_loans
	var debt := sync_debt_total()
	if debt >= 120:
		player["financial_distress"] = true
		grant_status("financial_distress")
	return interest_total


func pawn_or_sell_item(item_id: String) -> int:
	var inv: Array = player.get("inventory", [])
	if not inv.has(item_id):
		return 0
	var sell_price := 0
	for it in items:
		if str(it.get("id", "")) == item_id:
			sell_price = int(it.get("sell_price", roundi(float(it.get("price", 0)) * PAWN_RESALE_RATE)))
			break
	if sell_price <= 0:
		return 0
	inv.erase(item_id)
	player["inventory"] = inv
	if str(player.get("equipped_item_id", "")) == item_id:
		player["equipped_item_id"] = ""
	player["cash"] = int(player.get("cash", 0)) + sell_price
	emit_signal("state_updated")
	return sell_price


func pick_from_cooldown_bag(pool: Array, cooldowns: Dictionary, current_day: int, cooldown_days: int = 7) -> Dictionary:
	if pool.is_empty():
		return {}
	var eligible: Array = []
	for entry in pool:
		var eid := str(entry.get("id", ""))
		var until_day := int(cooldowns.get(eid, -999))
		if current_day >= until_day:
			eligible.append(entry)
	var source: Array = eligible if not eligible.is_empty() else pool
	var chosen: Dictionary = source[randi_range(0, source.size() - 1)]
	var cid := str(chosen.get("id", ""))
	if not cid.is_empty():
		cooldowns[cid] = current_day + cooldown_days
	return chosen


func start_new_career(player_name: String, position: String, club_id: String, origin_trait_id: String = "") -> void:
	var stats := { "pace": 56, "shooting": 52, "passing": 62, "stamina": 60, "morale": 65, "form": 52 }
	if position == "ST":
		stats = { "pace": 60, "shooting": 62, "passing": 50, "stamina": 55, "morale": 65, "form": 52 }
	elif position == "DEF":
		stats = { "pace": 54, "shooting": 45, "passing": 55, "stamina": 64, "morale": 65, "form": 52 }
	var trust := 48
	if ORIGIN_TRAITS.has(origin_trait_id):
		var o_spec: Dictionary = ORIGIN_TRAITS[origin_trait_id]
		var mods: Dictionary = o_spec.get("stat_mods", {})
		for k in mods.keys():
			if stats.has(k):
				stats[k] = clampi(int(stats[k]) + int(mods[k]), 1, 99)
		trust = clampi(trust + int(o_spec.get("gaffer_trust_delta", 0)), 0, 100)
	var chosen_name := player_name.strip_edges()
	if chosen_name.is_empty():
		chosen_name = random_player_name()
	player = {
		"name": chosen_name,
		"position": position, "club_id": club_id,
		"origin_trait_id": origin_trait_id,
		"age": 18, "season": 1, "week": 1, "day_index": 0,
		"approval": trust, "gaffer_trust": trust, "buddy_trust": 50, "rival_heat": 40,
		"squad_respect": compute_initial_squad_respect(18, origin_trait_id),
		"heavy_legs_immune_used_week": -1,
		"teammates": build_club_teammates("Kenji Sato", 18, origin_trait_id),
		"dressing_room_mood": "STEADY", "press_tone": "QUIET", "match_sharpness": 60,
		"train_streak": 0, "mood_tags": [], "active_statuses": [],
		"traits": [], "yellow_cards": 0, "suspended_matches": 0,
		"injury_days": 0, "injured": false, "injury_severity": "",
		"buddy": {}, "rival": {}, "trophies": [],
		"stats": stats,
		"goals": 0, "assists": 0, "appearances": 0, "titles": 0,
		"cash": 40, "debt": 0, "loans": [], "financial_distress": false,
		"inventory": [], "equipped_item_id": "",
		"team_cohesion": 46, "pantry": 2, "boot_condition": "CLEAN",
		"event_cooldowns": {}, "news_cooldowns": {}, "follow_up_queue": [],
	}
	league = _init_league()
	club_states = create_initial_club_states()
	fixtures = generate_season_fixtures(club_id)
	season_history = []
	last_event_ids = []
	career_log = [{ "day": format_date(0), "summary": "Signed pro deal with %s (%s). %s" % [get_club_by_id(club_id)["name"], position, CUPS_FROZEN_BADGE] }]
	if not news_pool.is_empty():
		var first_news := pick_from_cooldown_bag(news_pool, player["news_cooldowns"], 0, 14)
		emit_signal("wire_updated", str(first_news.get("template", "")))
	emit_signal("state_updated")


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
		return { "status": "reserve", "label": "Injured (%s %dd)" % [player["injury_severity"], int(player["injury_days"])], "score": score, "req": start_req, "blocked_reason": "injured" }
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
	var cooldowns: Dictionary = player.get("event_cooldowns", {})
	return pick_from_cooldown_bag(pool, cooldowns, int(player.get("day_index", 0)), 7)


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
	var status_mod := get_status_roll_modifier()
	return {
		"stat_key": stat_key, "attr": attr_mod, "trait": trait_mod,
		"form": form_mod, "mood": mood_mod, "status": status_mod,
		"total": attr_mod + trait_mod + form_mod + mood_mod + status_mod,
	}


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
	player["gaffer_trust"] = player["approval"]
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


func _advance_day_common() -> int:
	var prev_day := int(player.get("day_index", 0))
	var next_day := prev_day + 1
	player["day_index"] = next_day
	player["week"] = mini(WEEKS_PER_SEASON, floori(next_day / 7.0) + 1)
	tick_active_statuses(1)
	var interest := 0
	if next_day % 7 == 0:
		interest = compound_weekly_loans()
	return interest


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
	remove_status("sleep_deprived")
	player["train_streak"] = 0
	var hammy_pen := -1 if has_trait("glass_hamstring") else 0
	var stam_gain := maxi(1, (4 if was_fatigued else 2) + hammy_pen)
	var cleared_inj := normalize_injury_state(-1 if int(player.get("injury_days", 0)) > 0 else 0)
	apply_deltas({ "stamina": stam_gain, "morale": 1 })
	player["match_sharpness"] = maxi(30, int(player.get("match_sharpness", 60)) - 2)
	_advance_day_common()
	emit_signal("state_updated")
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
	var base_cost := mini(3, 1 + streak)
	var stam_cost := -(base_cost - 1) if stat_key == "stamina" else -base_cost
	apply_deltas({ stat_key: gain, "stamina": stam_cost, "form": 1, "approval": app, "morale": 1 })
	decay_mood_tags(1)
	var cleared_inj := normalize_injury_state(-1 if int(player.get("injury_days", 0)) > 0 else 0)
	player["train_streak"] = streak + 1
	var fatigued := false
	if int(player["train_streak"]) >= 3 or int(player["stats"]["stamina"]) <= 38:
		upsert_mood_tag({ "id": "fatigued", "label": "Fatigued", "effect_text": "-2 all rolls", "roll_bonus": -2, "days_left": 2 })
		grant_status("heavy_legs")
		fatigued = true
	_advance_day_common()
	if cleared_inj:
		career_log.push_front({ "day": format_date(int(player["day_index"])), "summary": RECOVERY_LOG_LINE })
	var msg := "Trained %s: +%d, +%d Approval, %d Stamina.%s" % [STAT_LABELS[stat_key], gain, app, stam_cost, " FATIGUED (-2 rolls)!" if fatigued else ""]
	career_log.push_front({ "day": format_date(int(player["day_index"]) - 1), "summary": msg })
	emit_signal("state_updated")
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
	if rating >= 7.8:
		grant_status("hot_streak")
	decay_mood_tags(1)
	tick_active_statuses(1)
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
		player["active_statuses"] = []
		player["yellow_cards"] = 0
		player["suspended_matches"] = 0
		player["injury_days"] = 0
		player["injured"] = false
		player["injury_severity"] = ""
		if int(player["age"]) >= RETIREMENT_AGE:
			emit_signal("match_finished", { "home_goals": hg, "away_goals": ag, "rating": rating, "retired": true })
			emit_signal("state_updated")
			return true
		fixtures = generate_season_fixtures(player["club_id"])
		league = _init_league()
	emit_signal("match_finished", { "home_goals": hg, "away_goals": ag, "rating": rating, "retired": false })
	emit_signal("state_updated")
	return false


func migrate_save(raw: Dictionary) -> Dictionary:
	var out: Dictionary = raw.duplicate(true)
	var p: Dictionary = out.get("player", {})
	if not p.has("train_streak"): p["train_streak"] = 0
	if not p.has("mood_tags"): p["mood_tags"] = []
	if not p.has("active_statuses"): p["active_statuses"] = []
	if not p.has("traits"): p["traits"] = []
	if not p.has("yellow_cards"): p["yellow_cards"] = 0
	if not p.has("suspended_matches"): p["suspended_matches"] = 0
	if not p.has("injury_days"): p["injury_days"] = 0
	if not p.has("trophies"): p["trophies"] = []
	if not p.has("buddy"): p["buddy"] = {}
	if not p.has("rival"): p["rival"] = {}
	if not p.has("loans"): p["loans"] = []
	if not p.has("debt"): p["debt"] = 0
	if not p.has("financial_distress"): p["financial_distress"] = false
	if not p.has("buddy_trust"): p["buddy_trust"] = 50
	if not p.has("rival_heat"): p["rival_heat"] = 40
	if not p.has("gaffer_trust"): p["gaffer_trust"] = int(p.get("approval", 48))
	if not p.has("dressing_room_mood"): p["dressing_room_mood"] = "STEADY"
	if not p.has("press_tone"): p["press_tone"] = "QUIET"
	if not p.has("match_sharpness"): p["match_sharpness"] = 60
	if not p.has("follow_up_queue"): p["follow_up_queue"] = []
	if not p.has("event_cooldowns"): p["event_cooldowns"] = {}
	if not p.has("news_cooldowns"): p["news_cooldowns"] = {}
	if not p.has("origin_trait_id"): p["origin_trait_id"] = ""
	if not p.has("squad_respect"): p["squad_respect"] = compute_initial_squad_respect(int(p.get("age", 18)), str(p.get("origin_trait_id", "")))
	if not p.has("heavy_legs_immune_used_week"): p["heavy_legs_immune_used_week"] = -1
	if not p.has("teammates"): p["teammates"] = build_club_teammates("Kenji Sato", int(p.get("age", 18)), str(p.get("origin_trait_id", "")))
	if not out.has("club_states"): out["club_states"] = create_initial_club_states()
	if not out.has("last_seen_week"): out["last_seen_week"] = {}
	if not out.has("last_headspace_ids"): out["last_headspace_ids"] = []
	if not out.has("last_post_match_option_ids"): out["last_post_match_option_ids"] = []
	out["player"] = p
	out["schema_version"] = SAVE_SCHEMA_VERSION
	return out


func save_game() -> bool:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null: return false
	var payload := {
		"schema_version": SAVE_SCHEMA_VERSION,
		"player": player,
		"league": league,
		"fixtures": fixtures,
		"career_log": career_log,
	}
	f.store_string(JSON.stringify(payload, "\t"))
	f.close()
	return true


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func load_game() -> bool:
	var d = _read_json(SAVE_PATH)
	if typeof(d) != TYPE_DICTIONARY or not d.has("player"): return false
	var migrated := migrate_save(d)
	player = migrated["player"]
	normalize_injury_state(0)
	sync_debt_total()
	league = migrated.get("league", _init_league())
	fixtures = migrated.get("fixtures", [])
	career_log = migrated.get("career_log", [])
	emit_signal("state_updated")
	return true
