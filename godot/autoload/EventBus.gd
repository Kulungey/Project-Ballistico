extends Node
## EventBus.gd — Decoupled signals for Project Ballistico v1.0.1

signal match_finished(result: Dictionary)
signal event_triggered(event_data: Dictionary)
signal trait_changed(trait_id: String, added: bool)
signal staff_favor_changed(head_favor: int, assistant_favor: int)
signal manager_sacked(club_id: String, new_head_coach: String)
signal transfer_completed(player_id: String, from_club: String, to_club: String)
signal state_changed
