import projectGodot from '../../godot/project.godot?raw';
import mainTscn from '../../godot/scenes/Main.tscn?raw';
import gameManagerGd from '../../godot/scripts/GameManager.gd?raw';
import mainGd from '../../godot/scripts/Main.gd?raw';
import clubsJson from '../data/clubs.json?raw';
import eventsJson from '../data/events.json?raw';
import itemsJson from '../data/items.json?raw';

export interface GodotProjectFile {
  path: string;
  filename: string;
  description: string;
  content: string;
}

export const GODOT_PROJECT_FILES: GodotProjectFile[] = [
  {
    path: 'project.godot',
    filename: 'project.godot',
    description: 'Godot 4.x config (1280x720 desktop, nearest-neighbor pixel filter, GameManager autoload).',
    content: projectGodot,
  },
  {
    path: 'data/clubs.json',
    filename: 'clubs.json',
    description: '10 broadcast-legal parody league clubs with stadiums, managers, and ratings.',
    content: clubsJson,
  },
  {
    path: 'data/events.json',
    filename: 'events.json',
    description: '72 deadpan in-pitch, off-pitch, slice-of-life, and tunnel homage events.',
    content: eventsJson,
  },
  {
    path: 'data/items.json',
    filename: 'items.json',
    description: '8 High Street shop gear items and instant-use consumables.',
    content: itemsJson,
  },
  {
    path: 'scripts/GameManager.gd',
    filename: 'GameManager.gd',
    description: 'Autoload singleton: JSON loader, cash/economy, d20 dice math, league sim, and user://save.json.',
    content: gameManagerGd,
  },
  {
    path: 'scripts/Main.gd',
    filename: 'Main.gd',
    description: 'Full UI controller with ColorRect placeholders marked for Aseprite PNG swaps.',
    content: mainGd,
  },
  {
    path: 'scenes/Main.tscn',
    filename: 'Main.tscn',
    description: 'Minimal root scene wired directly to res://scripts/Main.gd.',
    content: mainTscn,
  },
];

export const GODOT_FOLDER_TREE = `project_ballistico/
|-- project.godot
|-- data/
|   |-- clubs.json
|   |-- events.json
|   \`-- items.json
|-- scenes/
|   \`-- Main.tscn
\`-- scripts/
    |-- GameManager.gd
    \`-- Main.gd`;
