extends RefCounted
## Biometrics.gd — Height/weight -> BMI -> Frame Tag & physical duel deltas

static func compute(height_cm: int, weight_kg: int) -> Dictionary:
	var h := clampi(height_cm, 165, 202)
	var w := clampi(weight_kg, 60, 98)
	var hm := float(h) / 100.0
	var bmi := float(w) / (hm * hm)
	var frame := "MODERN"
	var stat_mods := {}
	if h <= 173 and bmi < 23.8:
		frame = "POCKET"
		stat_mods = { "pace": 2, "passing": 1, "stamina": -1 }
	elif bmi >= 25.0 and h <= 183:
		frame = "CUBE"
		stat_mods = { "stamina": 2, "shooting": 1, "pace": -2 }
	elif h >= 190 and bmi < 22.8:
		frame = "BEANPOLE"
		stat_mods = { "pace": 1, "shooting": 1, "stamina": -1 }
	elif h >= 189 and bmi >= 22.8:
		frame = "UNIT"
		stat_mods = { "stamina": 2, "morale": 1, "pace": -2 }
	return {
		"height_cm": h,
		"weight_kg": w,
		"bmi": snappedf(bmi, 0.1),
		"frame_tag": frame,
		"stat_mods": stat_mods,
	}


static func duel_bonus(a_bio: Dictionary, b_bio: Dictionary, duel_type: String) -> int:
	if duel_type == "aerial":
		return 1 if int(a_bio.get("height_cm", 180)) - int(b_bio.get("height_cm", 180)) >= 8 else 0
	if duel_type == "barge":
		return 1 if int(a_bio.get("weight_kg", 75)) - int(b_bio.get("weight_kg", 75)) >= 10 else 0
	return 0
