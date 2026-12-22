extends Control
## Main.gd — Project Ballistico Godot 4.x Placeholder Controller (1280x720)
## Full Core Loop: Menu (New/Load/Options/Exit) -> Day-by-Day Calendar + Goofy Popups -> 3-Phase Live Match Window.
## PLACEHOLDER GUIDE: Search "PLACEHOLDER:" to replace ColorRect nodes with Aseprite PNG TextureRect nodes.

var root_margin: MarginContainer
var active_screen: Control = null
var banner_text: String = ""

# Live Match state (Phase 2 timer)
var match_timer: Timer
var match_fixture: Dictionary = {}
var match_minute: int = 0
var match_hg: int = 0
var match_ag: int = 0
var match_pg: int = 0
var match_pa: int = 0
var match_rating: float = 6.4
var match_app_delta: int = 0
var match_event_deltas: Dictionary = {}
var match_paused: bool = false
var match_log_label: Label
var match_clock_label: Label


func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("#F4F3EE")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	root_margin = MarginContainer.new()
	root_margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		root_margin.add_theme_constant_override("margin_" + side, 40)
	add_child(root_margin)

	match_timer = Timer.new()
	match_timer.wait_time = 0.25
	match_timer.timeout.connect(_on_match_tick)
	add_child(match_timer)

	show_main_menu()


func _swap(node: Control) -> void:
	if active_screen != null:
		active_screen.queue_free()
	active_screen = node
	root_margin.add_child(active_screen)


func _lbl(text: String, size: int = 18, color: Color = Color("#111111")) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


func _btn(text: String, cb: Callable, min_h: int = 44) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, min_h)
	b.pressed.connect(cb)
	return b


func _placeholder_box(label_text: String, _hex_color: String = "#E5E5E0", height: int = 180) -> ColorRect:
	# PLACEHOLDER: Replace ColorRect with TextureRect pointing to your Aseprite PNG export.
	var box := ColorRect.new()
	box.color = Color("#E5E5E0")
	box.custom_minimum_size = Vector2(0, height)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	box.add_child(center)
	var v := VBoxContainer.new()
	v.add_child(_lbl("[ %s ]" % label_text, 15, Color("#111111")))
	center.add_child(v)
	return box


func show_main_menu() -> void:
	match_timer.stop()
	var v := VBoxContainer.new()
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 14)
	v.add_child(_placeholder_box("ASEPRITE_TITLE_KEYART_640x480.png", "#1A4D36", 170))
	v.add_child(_lbl("PROJECT BALLISTICO", 52))
	v.add_child(_lbl("Wed UCL · Thu UEL (No-Sat Rule) · Sat/Sun/Mon EPL · Live 3-Phase Match RPG", 16, Color("#666666")))

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	row.add_child(_btn("New Game", show_creation, 48))
	var load_b := _btn("Load Game", func():
		if GameManager.load_game(): show_hub()
	, 48)
	load_b.disabled = not GameManager.has_save()
	row.add_child(load_b)
	row.add_child(_btn("Options", show_options, 48))
	row.add_child(_btn("Exit", func(): get_tree().quit(), 48))
	v.add_child(row)
	_swap(v)


func show_options() -> void:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 16)
	v.add_child(_lbl("Options", 36))
	v.add_child(_lbl("Dry-spell goofy popup chance: %d%%" % int(GameManager.options["off_pitch_chance_pct"]), 20))
	v.add_child(_btn("Set 25% Popup Chance", func(): GameManager.options["off_pitch_chance_pct"] = 25; show_options()))
	v.add_child(_btn("Set 50% Popup Chance", func(): GameManager.options["off_pitch_chance_pct"] = 50; show_options()))
	v.add_child(_btn("Back to Menu", show_main_menu))
	_swap(v)


func show_creation() -> void:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	v.add_child(_lbl("Create Your Prospect", 36))
	var name_edit := LineEdit.new()
	name_edit.text = GameManager.random_player_name()
	v.add_child(name_edit)
	var pos_opt := OptionButton.new()
	pos_opt.add_item("ST")
	pos_opt.add_item("MID")
	pos_opt.add_item("DEF")
	v.add_child(pos_opt)
	var club_opt := OptionButton.new()
	for c in GameManager.clubs:
		club_opt.add_item("%s (%s)" % [c["name"], c["code"]])
	v.add_child(club_opt)
	v.add_child(_btn("Sign Contract & Generate Season Fixtures", func():
		var codes := ["ST", "MID", "DEF"]
		GameManager.start_new_career(name_edit.text, codes[pos_opt.selected], GameManager.clubs[club_opt.selected]["id"])
		banner_text = "Season 1 fixtures generated!"
		show_hub()
	, 48))
	v.add_child(_btn("Back", show_main_menu))
	_swap(v)


func show_hub() -> void:
	match_timer.stop()
	var p: Dictionary = GameManager.player
	var sel := GameManager.get_selection_info()
	var today_fix := GameManager.get_fixture_on_day(int(p["day_index"]))
	var next_fix := GameManager.get_next_fixture()

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	v.add_child(_lbl("%s · %s · %s · Age %d" % [p["name"], p["position"], GameManager.format_date(int(p["day_index"])), int(p["age"])], 28))
	v.add_child(_lbl("Manager Approval: %d/100 · Status: %s (Score %d / Start %d)" % [int(p["approval"]), sel["label"], int(sel["score"]), int(sel["req"])], 18, Color("#111111")))
	if not banner_text.is_empty():
		v.add_child(_lbl(banner_text, 16, Color("#444444")))

	if not today_fix.is_empty():
		v.add_child(_btn("PLAY MATCHDAY (%s)" % today_fix["competition"], func():
			start_matchday(today_fix)
		, 54))
	else:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		row.add_child(_btn("Advance / Rest 1 Day", func():
			banner_text = GameManager.rest_day()
			if GameManager.get_fixture_on_day(int(p["day_index"])).is_empty() and randi_range(1, 100) <= int(GameManager.options["off_pitch_chance_pct"]):
				show_popup_event(GameManager.pick_event_by_subtypes(["goofy", "home", "party", "explore"]))
			else:
				show_hub()
		))
		row.add_child(_btn("Train Shooting (+Approval)", func(): banner_text = GameManager.train_stat("shooting"); show_hub()))
		row.add_child(_btn("Goofy Off-Pitch Event", func(): show_popup_event(GameManager.pick_event_by_subtypes(["goofy"]))))
		v.add_child(row)

	if not next_fix.is_empty():
		v.add_child(_lbl("Next Fixture: %s · %s (%s)" % [next_fix["date_label"], next_fix["competition"], next_fix["kickoff"]], 16, Color("#666666")))

	var util := HBoxContainer.new()
	util.add_theme_constant_override("separation", 10)
	util.add_child(_btn("Fixtures", show_fixtures))
	util.add_child(_btn("Save", func(): banner_text = "Saved!" if GameManager.save_game() else "Save failed."; show_hub()))
	util.add_child(_btn("Menu", show_main_menu))
	v.add_child(util)
	_swap(v)


func show_fixtures() -> void:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	v.add_child(_lbl("Season %d Fixtures" % int(GameManager.player["season"]), 30))
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var list := VBoxContainer.new()
	for f in GameManager.fixtures:
		list.add_child(_lbl("%s  [%s]  %s vs %s  %s" % [f["date_label"], f["competition"], f["home_id"], f["away_id"], "FT" if f["played"] else f["kickoff"]], 15))
	sc.add_child(list)
	v.add_child(sc)
	v.add_child(_btn("Back", show_hub))
	_swap(v)


func show_popup_event(ev: Dictionary) -> void:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	v.add_child(_placeholder_box(str(ev.get("illustration_placeholder", "GOOFY.png")), str(ev.get("placeholder_color", "#6E2E46")), 180))
	v.add_child(_lbl(str(ev.get("title", "Off-Pitch Incident")), 30))
	v.add_child(_lbl(str(ev.get("description", "")), 18))
	for c in ev.get("choices", []):
		var cap: Dictionary = c
		v.add_child(_btn("%s  [%s vs DC %d]" % [c["label"], c["stat"], int(c["dc"])], func():
			var res := GameManager.roll_choice(cap)
			GameManager.apply_deltas(res["outcome"].get("deltas", {}))
			banner_text = "%s: %s" % [res["label"], res["outcome"].get("text", "")]
			show_hub()
		))
	_swap(v)


func start_matchday(fix: Dictionary) -> void:
	match_fixture = fix
	match_minute = 0
	match_hg = 0
	match_ag = 0
	match_pg = 0
	match_pa = 0
	match_rating = 6.4
	match_app_delta = 0
	match_event_deltas = {}
	match_paused = false

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 14)
	match_clock_label = _lbl("0'  |  %s  0 - 0  %s" % [fix["home_id"], fix["away_id"]], 34, Color("#111111"))
	v.add_child(match_clock_label)
	match_log_label = _lbl("Kickoff! Live commentary starting...", 18)
	v.add_child(match_log_label)
	v.add_child(_btn("Pause / Resume", func(): match_paused = not match_paused))
	_swap(v)
	match_timer.start()


func _on_match_tick() -> void:
	if match_paused: return
	match_minute += 1
	match_clock_label.text = "%d'  |  %s  %d - %d  %s" % [match_minute, match_fixture["home_id"], match_hg, match_ag, match_fixture["away_id"]]
	if match_minute in [25, 60, 84]:
		match_paused = true
		var ev := GameManager.pick_event_by_subtypes(["match"])
		var choice: Dictionary = ev["choices"][0]
		var res := GameManager.roll_choice(choice)
		var deltas: Dictionary = res["outcome"].get("deltas", {})
		for k in ["pace", "shooting", "passing", "stamina", "morale", "form", "approval"]:
			if deltas.has(k):
				match_event_deltas[k] = int(match_event_deltas.get(k, 0)) + int(deltas[k])
		var g := int(deltas.get("goals", 0))
		if g > 0:
			match_pg += g
			match_hg += g
			match_rating += 0.6
		match_log_label.text = "%d' [%s] %s — %s" % [match_minute, res["label"], ev["title"], res["outcome"]["log"]]
		match_paused = false
	elif match_minute % 8 == 0:
		match_log_label.text = "%d' %s" % [match_minute, GameManager.GENERIC_COMMENTARY[randi_range(0, GameManager.GENERIC_COMMENTARY.size() - 1)]]
	if match_minute >= 90:
		match_timer.stop()
		var retired := GameManager.finish_fixture(match_fixture, match_hg, match_ag, true, match_pg, match_pa, match_rating, match_app_delta, match_event_deltas)
		banner_text = "Full Time: %d - %d (Rating %.1f)" % [match_hg, match_ag, match_rating]
		if retired: show_main_menu()
		else: show_hub()
