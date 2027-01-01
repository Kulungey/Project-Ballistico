extends Node
## SaveManager.gd — Atomic .tmp -> .bak -> .json save with int() coercion + rng.state

const SAVE_PATH := "user://ballistico_save.json"
const TMP_PATH := "user://ballistico_save.tmp"
const BAK_PATH := "user://ballistico_save.bak"
const SCHEMA_VERSION := 1


func save_game(state_node: Node, path_override: String = "") -> bool:
	var target := path_override if not path_override.is_empty() else SAVE_PATH
	var tmp := target + ".tmp" if not path_override.is_empty() else TMP_PATH
	var bak := target + ".bak" if not path_override.is_empty() else BAK_PATH

	var payload := state_node.to_save_dict()
	payload["schema_version"] = SCHEMA_VERSION
	var json_text := JSON.stringify(payload, "\t")

	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		return false
	f.store_string(json_text)
	f.flush()
	f.close()

	if not FileAccess.file_exists(tmp):
		return false
	if FileAccess.file_exists(target):
		if FileAccess.file_exists(bak):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(bak))
		DirAccess.rename_absolute(ProjectSettings.globalize_path(target), ProjectSettings.globalize_path(bak))
	var err := DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(target))
	return err == OK


func load_game(state_node: Node, db_node: Node, path_override: String = "") -> bool:
	var target := path_override if not path_override.is_empty() else SAVE_PATH
	var bak := target + ".bak" if not path_override.is_empty() else BAK_PATH
	var read_path := target if FileAccess.file_exists(target) else (bak if FileAccess.file_exists(bak) else "")
	if read_path.is_empty():
		return false
	var f := FileAccess.open(read_path, FileAccess.READ)
	if f == null:
		return false
	var raw = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(raw) != TYPE_DICTIONARY:
		return false
	var clean: Dictionary = db_node.coerce_ints(raw)
	# JSON floats lose 64-bit precision for rng_state if stored raw; parse string fallback safely.
	if clean.has("rng_state_str"):
		clean["rng_state"] = int(str(clean["rng_state_str"]))
	state_node.from_save_dict(clean)
	return true


func has_save(path_override: String = "") -> bool:
	var target := path_override if not path_override.is_empty() else SAVE_PATH
	return FileAccess.file_exists(target) or FileAccess.file_exists(target + ".bak")
