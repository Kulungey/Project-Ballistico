extends RefCounted
## LeagueTable.gd — Standings (Pts -> GD -> GF -> H2H -> Alpha) + form tracker

static func init_rows(clubs: Array) -> Array:
	var rows: Array = []
	for c in clubs:
		rows.append({
			"club_id": str(c["id"]),
			"name": str(c["name"]),
			"short": str(c.get("short", "")),
			"played": 0, "won": 0, "drawn": 0, "lost": 0,
			"gf": 0, "ga": 0, "pts": 0, "form": [],
		})
	return rows


static func apply_result(rows: Array, home_id: String, away_id: String, hg: int, ag: int, match_type: String = "LEAGUE") -> void:
	if match_type != "LEAGUE":
		return # Explicit guard: cup results never pollute league table
	for r in rows:
		var cid := str(r["club_id"])
		if cid != home_id and cid != away_id:
			continue
		var gf := hg if cid == home_id else ag
		var ga := ag if cid == home_id else hg
		r["played"] = int(r["played"]) + 1
		r["gf"] = int(r["gf"]) + gf
		r["ga"] = int(r["ga"]) + ga
		var res_ch := "D"
		if gf > ga:
			r["won"] = int(r["won"]) + 1
			r["pts"] = int(r["pts"]) + 3
			res_ch = "W"
		elif gf < ga:
			r["lost"] = int(r["lost"]) + 1
			res_ch = "L"
		else:
			r["drawn"] = int(r["drawn"]) + 1
			r["pts"] = int(r["pts"]) + 1
		var f: Array = r.get("form", [])
		f.append(res_ch)
		if f.size() > 5:
			f.pop_front()
		r["form"] = f


static func sort_rows(rows: Array, h2h_map: Dictionary = {}) -> Array:
	var out := rows.duplicate()
	out.sort_custom(func(a, b):
		if int(a["pts"]) != int(b["pts"]): return int(a["pts"]) > int(b["pts"])
		var gda := int(a["gf"]) - int(a["ga"])
		var gdb := int(b["gf"]) - int(b["ga"])
		if gda != gdb: return gda > gdb
		if int(a["gf"]) != int(b["gf"]): return int(a["gf"]) > int(b["gf"])
		var key := "%s|%s" % [a["club_id"], b["club_id"]]
		if h2h_map.has(key) and int(h2h_map[key]) != 0:
			return int(h2h_map[key]) > 0
		return str(a["club_id"]) < str(b["club_id"])
	)
	return out
