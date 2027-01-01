extends CanvasLayer
## tools/DevDemoPanel.gd — F12 Viva trigger panel (gated by GameState.demo_mode flag)

const StaffFavor = preload("res://sim/StaffFavorEngine.gd")
const Rivalry = preload("res://sim/RivalryEngine.gd")
const EventEngine = preload("res://sim/EventEngine.gd")

var panel: PanelContainer


func _ready() -> void:
	visible = false
	panel = PanelContainer.new()
	panel.position = Vector2(20, 20)
	var vb := VBoxContainer.new()
	panel.add_child(vb)

	var lbl := Label.new()
	lbl.text = "VIVA DEMO PANEL (F12)"
	vb.add_child(lbl)

	vb.add_child(_mk_btn("Trigger Manager Sacking", func():
		var cid := str(GameState.player.get("club_id", ""))
		if GameState.clubs_live.has(cid):
			GameState.clubs_live[cid]["loss_streak"] = 6
			var res := StaffFavor.check_and_sack(GameState.clubs_live[cid], GameState.player["staff_favor"], 18, 20, maxi(8, GameState.week), Database.balance, GameState.rng)
			if bool(res.get("sacked", false)):
				EventBus.manager_sacked.emit(cid, str(res["new_head"]))
	))
	vb.add_child(_mk_btn("Spike Rivalry -> Blood Feud", func():
		Rivalry.adjust_heat(GameState.player["rivalries"], "club_heat", 60)
		EventBus.state_changed.emit()
	))
	vb.add_child(_mk_btn("Fire Random Expanded Event", func():
		var ev := EventEngine.pick_event(Database.events_expanded, GameState.event_history, GameState.week, 1, GameState.rng)
		if not ev.is_empty():
			EventBus.event_triggered.emit(ev)
	))
	vb.add_child(_mk_btn("Save Atomic Snapshot", func():
		SaveManager.save_game(GameState)
	))
	add_child(panel)


func _unhandled_input(event: InputEvent) -> void:
	if not GameState.demo_mode:
		return
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F12:
		visible = not visible


func _mk_btn(label: String, cb: Callable) -> Button:
	var b := Button.new()
	b.text = label
	b.pressed.connect(cb)
	return b
