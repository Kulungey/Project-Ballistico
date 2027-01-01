extends Node
## Database.gd — O(1) JSON loader + int() coercion helper

const INT_KEYS := [
	"seed", "week", "season", "height_cm", "weight_kg", "heat",
	"est_ovr", "weeks_left", "age", "ovr", "dc", "fee_pct",
	"coach_favor_delta", "assistant_favor_delta", "coach_patience_delta",
	"coach_delta", "assistant_delta", "heat_delta", "days", "days_left",
	"rng_state", "size", "gk", "df", "mf", "fw", "reroll_limit",
	"spicy_min", "toxic_min", "blood_feud_min", "max_goals",
	"start_min", "start_max", "weekly_decay", "losing_streak_decay",
	"gain_soft_cap", "red_card_min", "red_card_max", "u21_threshold",
	"lifeline_threshold", "lifeline_weeks", "earliest_sack_week",
	"sack_cooldown_weeks", "sack_loss_streak", "sack_board_patience",
	"peak_age_start", "peak_age_end", "decline_age", "retirement_age",
	"ctx_min", "ctx_max", "creation_mod_cap", "base_dc", "opp_base", "attr_base",
]

const DICT_INT_KEYS := ["stats", "mods", "dc_offsets", "staff_favor", "weights", "stat_mods"]

var balance: Dictionary = {}
var clubs: Array = []
var clubs_by_id: Dictionary = {}
var name_pools: Dictionary = {}
var traits_by_id: Dictionary = {}
var origins_by_id: Dictionary = {}
var archetypes_by_id: Dictionary = {}
var skills_by_id: Dictionary = {}
var agents_by_id: Dictionary = {}
var events_core: Array = []
var events_expanded: Array = []
var loaded: bool = false


func _ready() -> void:
	load_all()


func load_all() -> void:
	balance = coerce_ints(_read_json("res://data/balance.json", {}))
	var clubs_raw: Dictionary = coerce_ints(_read_json("res://data/clubs_v1.json", {}))
	clubs = clubs_raw.get("clubs", [])
	clubs_by_id.clear()
	for c in clubs:
		clubs_by_id[str(c["id"])] = c

	name_pools = coerce_ints(_read_json("res://data/name_pools.json", {}))

	traits_by_id.clear()
	for t in coerce_ints(_read_json("res://data/traits.json", {})).get("traits", []):
		traits_by_id[str(t["id"])] = t

	origins_by_id.clear()
	archetypes_by_id.clear()
	var arch_raw: Dictionary = coerce_ints(_read_json("res://data/archetypes.json", {}))
	for o in arch_raw.get("origins", []):
		origins_by_id[str(o["id"])] = o
	for a in arch_raw.get("archetypes", []):
		archetypes_by_id[str(a["id"])] = a

	skills_by_id.clear()
	for s in coerce_ints(_read_json("res://data/skills.json", {})).get("skills", []):
		skills_by_id[str(s["id"])] = s

	agents_by_id.clear()
	for ag in coerce_ints(_read_json("res://data/agents.json", {})).get("agents", []):
		agents_by_id[str(ag["id"])] = ag

	var core_path := "res://data/events_core.json" if FileAccess.file_exists("res://data/events_core.json") else "res://data/events.json"
	events_core = coerce_ints(_read_json(core_path, {})).get("events", [])
	events_expanded = coerce_ints(_read_json("res://data/events_expanded.json", {})).get("events", [])
	loaded = true


func _read_json(path: String, fallback: Variant) -> Variant:
	if not FileAccess.file_exists(path):
		return fallback
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return fallback
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	return parsed if parsed != null else fallback


func coerce_ints(value: Variant, key: String = "") -> Variant:
	if value is Dictionary:
		var out := {}
		var force_children_int := DICT_INT_KEYS.has(key)
		for k in value.keys():
			var ks := str(k)
			var child = value[k]
			if force_children_int and child is float:
				out[ks] = int(round(child))
			else:
				out[ks] = coerce_ints(child, ks)
		return out
	if value is Array:
		var arr: Array = []
		for item in value:
			arr.append(coerce_ints(item, key))
		return arr
	if value is float and INT_KEYS.has(key):
		return int(round(value))
	return value


func get_club(club_id: String) -> Dictionary:
	return clubs_by_id.get(club_id, {})


func get_archetype(arch_id: String) -> Dictionary:
	return archetypes_by_id.get(arch_id, {})


func get_origin(origin_id: String) -> Dictionary:
	return origins_by_id.get(origin_id, {})


func get_skill(skill_id: String) -> Dictionary:
	return skills_by_id.get(skill_id, {})


func get_agent(agent_id: String) -> Dictionary:
	return agents_by_id.get(agent_id, {})


func get_dc_offset(action_key: String) -> int:
	return int(balance.get("dc_offsets", {}).get(action_key, 0))
