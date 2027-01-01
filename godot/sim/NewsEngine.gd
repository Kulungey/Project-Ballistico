extends RefCounted
## NewsEngine.gd — Headlines, pundit takes, and meme feed

const PUNDIT_LINES := [
	"Sources claim %s spent half-time shouting at a laminated cone.",
	"%s fans demand a statue after surviving a 0-0 mudbath.",
	"Studio panel labels %s's high line 'courageous malpractice'.",
	"A rogue fax machine reportedly delayed paperwork at %s.",
	"Training spies spotted %s practicing 40-yard throw-ins in fog.",
]


static func headline(club_name: String, rng: RandomNumberGenerator) -> String:
	var tmpl := str(PUNDIT_LINES[rng.randi_range(0, PUNDIT_LINES.size() - 1)])
	return tmpl % club_name


static func push(feed: Array, text: String, max_items: int = 20) -> void:
	feed.push_front(text)
	while feed.size() > max_items:
		feed.pop_back()
