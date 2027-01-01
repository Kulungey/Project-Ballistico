extends RefCounted
## StaffFavorEngine.gd — Hardcore Boss/Assistant favor, sacking cooldowns & escape hatches

const CARETAKER_POOL := [
	"Mick Laptop", "Gareth Cone-Stack", "Tomasz Video-Clip", "Barry Bib-Wash",
	"Santi Pressing-Trap", "Darren Tea-Flask", "Luka Set-Piece", "Nobby Tracksuit",
]


static func apply_favor_delta(sf: Dictionary, role: String, raw_delta: int, balance: Dictionary) -> int:
	var cfg: Dictionary = balance.get("staff_favor", {})
	var cur := int(sf.get(role, 26))
	var delta := raw_delta
	if delta > 0 and cur > int(cfg.get("gain_soft_cap", 65)):
		delta = maxi(1, int(round(float(delta) * float(cfg.get("gain_soft_mult", 0.5)))))
	var next := clampi(cur + delta, 0, 100)
	sf[role] = next
	return next


static func apply_match_rating(sf: Dictionary, rating: float, red_card: bool, balance: Dictionary, rng: RandomNumberGenerator) -> void:
	var cfg: Dictionary = balance.get("staff_favor", {})
	if red_card:
		apply_favor_delta(sf, "head", rng.randi_range(int(cfg.get("red_card_min", -18)), int(cfg.get("red_card_max", -12))), balance)
	if rating <= float(cfg.get("bad_rating_threshold", 5.8)):
		apply_favor_delta(sf, "head", rng.randi_range(-14, -8), balance)
		apply_favor_delta(sf, "assistant", rng.randi_range(-5, -2), balance)
	elif rating >= float(cfg.get("good_rating_threshold", 7.6)):
		apply_favor_delta(sf, "head", rng.randi_range(2, 4), balance)
		apply_favor_delta(sf, "assistant", rng.randi_range(2, 3), balance)


static func tick_weekly(sf: Dictionary, losing_streak: bool, balance: Dictionary) -> Dictionary:
	var cfg: Dictionary = balance.get("staff_favor", {})
	var decay := int(cfg.get("losing_streak_decay", -2)) if losing_streak else int(cfg.get("weekly_decay", -1))
	apply_favor_delta(sf, "head", decay, balance)
	if int(sf.get("head", 26)) < int(cfg.get("lifeline_threshold", 25)):
		sf["weeks_below_25"] = int(sf.get("weeks_below_25", 0)) + 1
	else:
		sf["weeks_below_25"] = 0
	var hatches := {
		"u21_showcase": int(sf.get("head", 26)) < int(cfg.get("u21_threshold", 20)),
		"forced_loan": int(sf.get("head", 26)) < int(cfg.get("u21_threshold", 20)) and not bool(sf.get("on_loan", false)),
		"assistant_lifeline": int(sf.get("weeks_below_25", 0)) >= int(cfg.get("lifeline_weeks", 3)),
	}
	return hatches


static func run_u21_showcase(sf: Dictionary, balance: Dictionary, rng: RandomNumberGenerator) -> int:
	var gain := rng.randi_range(3, 5)
	return apply_favor_delta(sf, "head", gain, balance)


static func trigger_forced_loan(sf: Dictionary) -> void:
	sf["on_loan"] = true
	sf["loan_weeks_left"] = 24
	sf["head"] = 35


static func assistant_xp_mult(sf: Dictionary) -> float:
	return lerpf(0.7, 1.4, clampf(float(sf.get("assistant", 26)) / 100.0, 0.0, 1.0))


static func check_and_sack(club_state: Dictionary, sf: Dictionary, table_pos: int, total_clubs: int, week: int, balance: Dictionary, rng: RandomNumberGenerator) -> Dictionary:
	var cfg: Dictionary = balance.get("staff_favor", {})
	var earliest := int(cfg.get("earliest_sack_week", 8))
	var cooldown := int(cfg.get("sack_cooldown_weeks", 10))
	if week < earliest or week - int(club_state.get("last_sack_week", -99)) < cooldown:
		return { "sacked": false }
	var loss_streak := int(club_state.get("loss_streak", 0))
	var patience := int(club_state.get("board_patience", 60))
	var bottom_three := table_pos >= total_clubs - 2
	if loss_streak >= int(cfg.get("sack_loss_streak", 5)) or (bottom_three and patience < int(cfg.get("sack_board_patience", 20))):
		var old_head := str(club_state.get("head_coach", "Former Boss"))
		var new_head := str(club_state.get("assistant_coach", "Caretaker Boss"))
		var new_asst := "%s" % CARETAKER_POOL[rng.randi_range(0, CARETAKER_POOL.size() - 1)]
		if new_asst == new_head:
			new_asst += " II"
		club_state["head_coach"] = new_head
		club_state["assistant_coach"] = new_asst
		club_state["loss_streak"] = 0
		club_state["board_patience"] = 55
		club_state["last_sack_week"] = week
		var carry := int(round((float(sf.get("assistant", 30)) - 50.0) * 0.2))
		sf["head"] = clampi(rng.randi_range(40, 45) + carry, 10, 90)
		sf["assistant"] = clampi(rng.randi_range(28, 38), 10, 90)
		return { "sacked": true, "old_head": old_head, "new_head": new_head, "new_asst": new_asst }
	return { "sacked": false }
