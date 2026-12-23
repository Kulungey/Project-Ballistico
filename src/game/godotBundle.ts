import projectGodot from '../../godot/project.godot?raw';
import mainTscn from '../../godot/scenes/Main.tscn?raw';
import gameManagerGd from '../../godot/scripts/GameManager.gd?raw';
import mainGd from '../../godot/scripts/Main.gd?raw';
import clubsJson from '../data/clubs.json?raw';
import eventsJson from '../data/events.json?raw';
import itemsJson from '../data/items.json?raw';
import newsPoolJson from '../data/news_pool.json?raw';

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
    description: '20 broadcast-legal parody EPL clubs with symmetric rivalries, stadiums, managers, and ratings.',
    content: clubsJson,
  },
  {
    path: 'data/events.json',
    filename: 'events.json',
    description: '80 deadpan in-pitch, off-pitch, away-day hotel, follow-up, and tunnel homage events.',
    content: eventsJson,
  },
  {
    path: 'data/items.json',
    filename: 'items.json',
    description: '9 High Street shop gear items, consumables, and resale prices.',
    content: itemsJson,
  },
  {
    path: 'data/news_pool.json',
    filename: 'news_pool.json',
    description: '64 table-synced news wire headlines covering clubs, Europe, records, and oddities.',
    content: newsPoolJson,
  },
  {
    path: 'scripts/GameManager.gd',
    filename: 'GameManager.gd',
    description: 'Autoload singleton (v0.2.1): 20-club Berger round-robin, rivalries, morale/meltdowns, squad respect, origins, statuses, UK U18 loans, and schema v2 migration.',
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
    description: 'Minimal root scene wired directly to res://scripts/Main.gd with node-path contract.',
    content: mainTscn,
  },
];

export const GODOT_FOLDER_TREE = `project_ballistico/
|-- project.godot
|-- data/
|   |-- clubs.json
|   |-- events.json
|   |-- items.json
|   \`-- news_pool.json
|-- scenes/
|   \`-- Main.tscn
\`-- scripts/
    |-- GameManager.gd
    \`-- Main.gd`;
