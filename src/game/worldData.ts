import type {
  CityLocationId,
  Club,
  Fixture,
  LeagueRow,
  LeagueWireItem,
  PlayerState,
  SelectionStatus,
} from './types';

export interface CityLocationDef {
  id: CityLocationId;
  fig: string;
  name: string;
  plateCaption: string;
  summary: string;
  hasShop?: boolean;
}

export const CITY_LOCATIONS: CityLocationDef[] = [
  {
    id: 'high_street',
    fig: 'FIG. 01',
    name: 'High Street & U18 Desk',
    plateCaption: 'FIG. 01 / HIGH STREET',
    summary: 'Buy gear & consumables, pawn unused kit for cash, or visit the U18 Bank & Loans desk.',
    hasShop: true,
  },
  {
    id: 'club_lounge',
    fig: 'FIG. 02',
    name: 'Physio Room & Lounge',
    plateCaption: 'FIG. 02 / PHYSIO ROOM',
    summary: 'Targeted rehab, clear Heavy Legs, zinc tape silence, and quick recovery drills.',
  },
  {
    id: 'canal_records',
    fig: 'FIG. 03',
    name: 'Local Cafe & Record Shop',
    plateCaption: 'FIG. 03 / CANAL CAFE',
    summary: 'Build Buddy trust, ask for a 0% Buddy micro-loan, or bump into Rival gossip over filter coffee.',
  },
  {
    id: 'karaoke_arcade',
    fig: 'FIG. 04',
    name: 'Team Flats & Arcade Strip',
    plateCaption: 'FIG. 04 / FLATS & ARCADE',
    summary: 'Quiet rest clears Sleep-Deprived — or gamble on late-night karaoke chaos for squad cohesion.',
  },
  {
    id: 'car_park',
    fig: 'FIG. 05',
    name: 'Stadium Lot & Press Zone',
    plateCaption: 'FIG. 05 / PRESS LOT',
    summary: 'Scout the next opponent or leak a deadpan quote straight onto the NEWS / WIRE desk.',
  },
];

export const PINBOARD_NOTICES: string[][] = [
  [
    'LOST: Black fleece snood left near Pitch Three hedge.',
    'KETTLE: Reception boiler still out. Use the yellow flask.',
  ],
  [
    'TEA KITTY: £2 due Fridays to Arthur before rondo.',
    'PARKING: Keep clear of bay four or your hatch gets towed.',
  ],
  [
    'BOOTS: Knock mud off studs outside before hitting the tiles.',
    'LAUNDRY: Missing away sock #14 — leave on dryer if found.',
  ],
  [
    'PHYSIO: Tape dispenser stays on the trolley. Stop borrowing it.',
    'BUS: Away coach leaves 07:45 sharp. No waiting for toast.',
  ],
];

const FIRST_NAMES = [
  'Callum', 'Owen', 'Tariq', 'Declan', 'Ben', 'Mateo', 'Haruto', 'Sam',
  'Kieran', 'Rory', 'Lewis', 'Darius', 'Joel', 'Finn', 'Tomas', 'Nikhil',
  'Charlie', 'Archie', 'Emil', 'George', 'Sander', 'Luca', 'Ellis', 'Noah',
];

const SURNAMES = [
  'Barton', 'Osei', 'Callaghan', 'Mercer', 'Harrow', 'Lindholm', 'Kowalski', 'Bellamy',
  'Park', 'Takahashi', 'Solberg', 'Nassar', 'Pritchard', 'Gavin', 'Donnelly', 'Shaw',
  'Bates', 'Keegan', 'Vickers', 'Sutton', 'Fletcher', 'Alder', 'Cromwell', 'Davies',
];

const SCOUT_NOTES = [
  'Quick left winger, hates tracking back.',
  'Always cuts onto the right foot at the edge.',
  'Relentless presser, mild temper after fouls.',
  'Shirt tucked in, zero wasted steps.',
  'Strong in the air, stiff turning in mud.',
  'Calm pivot, loves a first-time diagonal.',
  'Chases every lost cause into the corner flag.',
  'Rarely shouts, reads rebounds a second early.',
];

export interface TeamSheetPlayer {
  number: number;
  pos: string;
  name: string;
  statusTag?: 'STARTING' | 'BENCH' | 'DROPPED' | 'BUDDY' | 'RIVAL';
  scoutNote?: string;
  personality?: 'HARD_LEADER' | 'CHILL_VET' | 'MAVERICK' | 'COMPANY_MAN' | 'QUIET_GRINDER';
  approval?: number;
}

export interface TeamSheetData {
  homeClub: Club;
  awayClub: Club;
  playerSide: 'home' | 'away';
  homeXI: TeamSheetPlayer[];
  homeBench: TeamSheetPlayer[];
  awayXI: TeamSheetPlayer[];
  awayBench: TeamSheetPlayer[];
  playerStamp: 'STARTING' | 'BENCH' | 'DROPPED';
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildClubSquad(club: Club, seedOffset: number): { xi: TeamSheetPlayer[]; bench: TeamSheetPlayer[] } {
  const posList = ['GK', 'RB', 'CB', 'CB', 'LB', 'CM', 'CM', 'RW', 'AM', 'LW', 'ST'];
  const benchPos = ['GK', 'DF', 'MF', 'WG', 'FW'];
  const baseSeed = hashSeed(club.id) + seedOffset;
  const used = new Set<string>();

  const pickName = (idx: number): string => {
    if (idx === 10 && club.topScorer) return club.topScorer;
    for (let attempt = 0; attempt < 20; attempt++) {
      const fn = FIRST_NAMES[(baseSeed + idx * 5 + attempt) % FIRST_NAMES.length];
      const sn = SURNAMES[(baseSeed + idx * 7 + attempt * 3) % SURNAMES.length];
      const full = `${fn[0]}. ${sn}`;
      if (!used.has(full)) {
        used.add(full);
        return full;
      }
    }
    return `J. Trialist ${idx}`;
  };

  const xi: TeamSheetPlayer[] = posList.map((pos, i) => ({
    number: i + 1,
    pos,
    name: pickName(i),
    scoutNote: i === 7 || i === 10 || i === 8 ? SCOUT_NOTES[(baseSeed + i) % SCOUT_NOTES.length] : undefined,
  }));

  const bench: TeamSheetPlayer[] = benchPos.map((pos, i) => ({
    number: 12 + i,
    pos,
    name: pickName(11 + i),
  }));

  return { xi, bench };
}

export function generateTeamSheet(
  homeClub: Club,
  awayClub: Club,
  player: PlayerState,
  selectionStatus: SelectionStatus,
  isPlayerHome: boolean,
): TeamSheetData {
  const home = buildClubSquad(homeClub, 0);
  const away = buildClubSquad(awayClub, 17);

  // If the player has skipped mandatory training multiple times, visibly slip status down the sheet
  const playerStamp: 'STARTING' | 'BENCH' | 'DROPPED' =
    selectionStatus === 'starter' && player.morningSkippedCount >= 2
      ? 'BENCH'
      : selectionStatus === 'starter'
        ? 'STARTING'
        : selectionStatus === 'sub'
          ? 'BENCH'
          : 'DROPPED';

  const mySquad = isPlayerHome ? home : away;
  const oppSquad = isPlayerHome ? away : home;

  const slotIndex =
    player.position === 'GK' ? 0 : player.position === 'ST' ? 10 : player.position === 'MID' ? 8 : 3;
  const playerLabel = player.name;

  if (playerStamp === 'STARTING') {
    mySquad.xi[slotIndex] = {
      number: mySquad.xi[slotIndex].number,
      pos: player.position,
      name: playerLabel,
      statusTag: 'STARTING',
    };
  } else if (playerStamp === 'BENCH') {
    mySquad.bench[3] = {
      number: 15,
      pos: player.position,
      name: playerLabel,
      statusTag: 'BENCH',
    };
  } else {
    mySquad.bench[4] = {
      number: 18,
      pos: player.position,
      name: `${playerLabel} (UNSELECTED)`,
      statusTag: 'DROPPED',
    };
  }

  // Place Buddy on player's team sheet
  if (player.buddy) {
    const buddyStatus = player.buddy.squadStatus ?? 'BENCH';
    if (buddyStatus === 'STARTING') {
      const bIdx = 6;
      mySquad.xi[bIdx] = {
        ...mySquad.xi[bIdx],
        name: player.buddy.name,
        statusTag: 'BUDDY',
      };
    } else if (buddyStatus === 'BENCH') {
      mySquad.bench[2] = {
        ...mySquad.bench[2],
        name: player.buddy.name,
        statusTag: 'BUDDY',
      };
    }
  }

  // Attach v0.2.1 teammate personalities & approval onto key dressing-room slots
  const tmList = player.teammates ?? [];
  const slotMap: Array<{ tmIdx: number; target: 'xi' | 'bench'; idx: number }> = [
    { tmIdx: 0, target: 'xi', idx: 2 }, // HARD_LEADER Captain CB
    { tmIdx: 1, target: 'xi', idx: 6 }, // CHILL_VET Buddy MF
    { tmIdx: 2, target: 'xi', idx: 7 }, // MAVERICK RW
    { tmIdx: 3, target: 'xi', idx: 5 }, // COMPANY_MAN CM
    { tmIdx: 4, target: 'xi', idx: 4 }, // QUIET_GRINDER LB
  ];
  for (const s of slotMap) {
    const tm = tmList[s.tmIdx];
    if (!tm) continue;
    const arr = s.target === 'xi' ? mySquad.xi : mySquad.bench;
    if (arr[s.idx] && arr[s.idx].statusTag !== 'STARTING') {
      arr[s.idx] = {
        ...arr[s.idx],
        name: tm.name,
        personality: tm.personality,
        approval: tm.approval,
        statusTag: tm.isBuddy ? 'BUDDY' : arr[s.idx].statusTag,
      };
    }
  }

  // Place Rival on opponent team sheet if facing their club
  if (player.rival && player.rival.clubId === (isPlayerHome ? awayClub.id : homeClub.id)) {
    oppSquad.xi[10] = {
      number: 9,
      pos: 'ST',
      name: player.rival.name,
      statusTag: 'RIVAL',
      scoutNote: 'Shirt always tucked in. Hunts space behind the fullback.',
    };
  }

  return {
    homeClub,
    awayClub,
    playerSide: isPlayerHome ? 'home' : 'away',
    homeXI: home.xi,
    homeBench: home.bench,
    awayXI: away.xi,
    awayBench: away.bench,
    playerStamp,
  };
}

export function getClubManagerMood(row: LeagueRow | undefined, rank: number): string {
  if (!row || row.played === 0) return 'Measured';
  if (rank <= 2) return 'Quietly pleased';
  if (rank <= 5) return 'Demanding more';
  if (rank <= 8) return 'Checking his watch';
  return 'Furious at the grass';
}

export function generateLeagueWireHeadlines(params: {
  matchweek: number;
  dayLabel: string;
  sortedLeague: LeagueRow[];
  clubs: Club[];
  playerClubId: string;
  rivalName: string;
  rivalClubName: string;
  rivalGoals: number;
  rivalAssists: number;
  rivalAvg: number;
  rng?: () => number;
}): LeagueWireItem[] {
  const rng = params.rng ?? Math.random;
  const getClub = (id: string) => params.clubs.find((c) => c.id === id) ?? params.clubs[0];

  const leader = params.sortedLeague[0] ? getClub(params.sortedLeague[0].clubId) : params.clubs[0];
  const leaderPts = params.sortedLeague[0]?.points ?? 0;
  const bottom = params.sortedLeague[params.sortedLeague.length - 1]
    ? getClub(params.sortedLeague[params.sortedLeague.length - 1].clubId)
    : params.clubs[params.clubs.length - 1];

  const titleLines = [
    `${leader.name} grind out another clean win to sit top on ${leaderPts} pts.`,
    `${leader.name} manager refuses to smile despite holding ${leaderPts} pts at the summit.`,
    `Title talk builds quietly around ${leader.name} (${leaderPts} pts) after narrow win.`,
  ];
  const upsetLines = [
    `${bottom.name} snatch a late point off a deflected corner; away bus departs silently.`,
    `Touchline booking and three corners decide tense scrap for ${bottom.name}.`,
    `Two yellow cards and a muddy goalmouth scramble deny favourites against ${bottom.name}.`,
  ];
  const rivalLines = [
    `${params.rivalName} (${params.rivalClubName}): ${params.rivalGoals}G ${params.rivalAssists}A, ${params.rivalAvg.toFixed(1)} avg. Shirt stayed tucked in.`,
    `Scouts log ${params.rivalName} at ${params.rivalAvg.toFixed(1)} avg across MW${params.matchweek} (${params.rivalGoals}G ${params.rivalAssists}A).`,
  ];

  const pick = (arr: string[]) => arr[Math.floor(rng() * arr.length) % arr.length];

  return [
    {
      id: `wire_mw${params.matchweek}_1_${Math.floor(rng() * 10000)}`,
      dayLabel: params.dayLabel,
      matchweek: params.matchweek,
      tag: 'RESULT',
      headline: pick(titleLines),
    },
    {
      id: `wire_mw${params.matchweek}_2_${Math.floor(rng() * 10000)}`,
      dayLabel: params.dayLabel,
      matchweek: params.matchweek,
      tag: 'UPSET',
      headline: pick(upsetLines),
    },
    {
      id: `wire_mw${params.matchweek}_3_${Math.floor(rng() * 10000)}`,
      dayLabel: params.dayLabel,
      matchweek: params.matchweek,
      tag: 'RIVAL',
      headline: pick(rivalLines),
    },
  ];
}

export function getNextFixtureForClub(fixtures: Fixture[], clubId: string): Fixture | null {
  return fixtures.find((f) => !f.played && (f.homeClubId === clubId || f.awayClubId === clubId)) ?? null;
}

export const MATCH_PRE_RITUAL_GAFFER: Array<{ line: string; bonusStat: 'passing' | 'shooting' | 'pace' | 'stamina' | 'morale'; label: string }> = [
  { line: 'Win your first two headers and keep it simple.', bonusStat: 'stamina', label: '+1 Stamina check' },
  { line: 'Stop admiring the bounce. Play it forward.', bonusStat: 'passing', label: '+1 Passing check' },
  { line: 'Their left-back hates running toward his own goal.', bonusStat: 'pace', label: '+1 Pace check' },
  { line: 'First chance you get, hit it clean across the keeper.', bonusStat: 'shooting', label: '+1 Shooting check' },
  { line: 'Keep your head quiet. The crowd wants panic.', bonusStat: 'morale', label: '+1 Morale check' },
];

export const TUNNEL_SENSORY_DETAILS: string[] = [
  'Metal studs clack down damp concrete steps smelling of wintergreen oil and cold rain.',
  'The radiator beside the tunnel door ticks steadily while distant singing muffles behind glass.',
  'Someone taps the painted plaster frame twice before walking out under flat white floodlights.',
  'A thin draft carries chip-shop vinegar and cut grass straight through the open archway.',
];

export const BUS_RIDE_HOME_SENTENCES: string[] = [
  'Back seat of the team coach hums softly past wet motorway lamps and silent hedges.',
  'Your boots dry on a crumpled match programme while condensation beads slowly across the glass.',
  'Half the squad nods off in hoodies before the bus even clears the stadium roundabout.',
  'Orange streetlamps slide across the vinyl seats as the wipers sweep steadily homeward.',
];
