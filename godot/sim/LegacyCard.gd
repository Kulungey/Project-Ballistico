extends RefCounted
## LegacyCard.gd — End-of-career retirement summary & epithet

static func build(player: Dictionary, career_stats: Dictionary) -> Dictionary:
	var goals := int(career_stats.get("goals", 0))
	var assists := int(career_stats.get("assists", 0))
	var apps := int(career_stats.get("apps", 0))
	var trophies: Array = career_stats.get("trophies", [])
	var epithet := "Journeyman of the Mud"
	if trophies.size() >= 3:
		epithet = "Premier League Folklore"
	elif goals >= 150:
		epithet = "Certified Goal Gremlin"
	elif assists >= 100:
		epithet = "Master of the Diagonal Ping"
	elif apps >= 300:
		epithet = "Iron-Lunged Cult Hero"
	return {
		"name": str(player.get("name", "Unknown")),
		"age": int(player.get("age", 36)),
		"origin_id": str(player.get("origin_id", "")),
		"archetype_id": str(player.get("archetype_id", "")),
		"apps": apps,
		"goals": goals,
		"assists": assists,
		"trophies": trophies.duplicate(),
		"epithet": epithet,
	}
