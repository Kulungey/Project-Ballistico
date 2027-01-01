extends RefCounted
## EventEngine.gd — normalize_event(), cooldowns, and tag-refresh (no duplicate stacking)

static func normalize_event(raw: Dictionary) -> Dictionary:
	var ev := raw.duplicate(true)
	if not ev.has("id"): ev["id"] = "ev_unnamed"
	if not ev.has("category"): ev["category"] = "legacy"
	if not ev.has("subtype"): ev["subtype"] = "goofy"
	if not ev.has("title"): ev["title"] = "Touchline Incident"
	if not ev.has("description"): ev["description"] = "Something bizarre happened near the cones."
	if not ev.has("stat"): ev["stat"] = "morale"
	if not ev.has("dc"): ev["dc"] = 12
	if not ev.has("tag_on_fail"): ev["tag_on_fail"] = ""
	if not ev.has("coach_delta"): ev["coach_delta"] = 0
	if not ev.has("assistant_delta"): ev["assistant_delta"] = 0
	if not ev.has("heat_delta"): ev["heat_delta"] = 0
	if not ev.has("choices"): ev["choices"] = []
	return ev


static func apply_active_tag(player: Dictionary, tag_id: String, weeks: int = 2, roll_mod: int = -1) -> void:
	if tag_id.is_empty():
		return
	var tags: Array = player.get("active_tags", [])
	for t in tags:
		if str(t.get("id", "")) == tag_id:
			t["weeks_left"] = maxi(int(t.get("weeks_left", 1)), weeks) # Refresh, never double stack
			return
	tags.append({ "id": tag_id, "weeks_left": weeks, "roll_mod": roll_mod })
	player["active_tags"] = tags


static func tick_tags(player: Dictionary, weeks: int = 1) -> void:
	var kept: Array = []
	for t in player.get("active_tags", []):
		var rem := int(t.get("weeks_left", 1)) - weeks
		if rem > 0:
			t["weeks_left"] = rem
			kept.append(t)
	player["active_tags"] = kept


static func pick_event(pool: Array, event_history: Dictionary, current_week: int, cooldown_weeks: int, rng: RandomNumberGenerator) -> Dictionary:
	if pool.is_empty():
		return {}
	var eligible: Array = []
	for raw in pool:
		var ev := normalize_event(raw)
		var last_w := int(event_history.get(str(ev["id"]), -999))
		if current_week - last_w >= cooldown_weeks:
			eligible.append(ev)
	var src: Array = eligible if not eligible.is_empty() else pool
	var chosen := normalize_event(src[rng.randi_range(0, src.size() - 1)])
	event_history[str(chosen["id"])] = current_week
	return chosen
