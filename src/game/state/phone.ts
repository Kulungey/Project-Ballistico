import type {
  Club,
  MatchTicketStub,
  PagerMessage,
  PagerReplyId,
  PlayerState,
  SaveData,
} from '../types';
import { clampFame } from './fame';
import { clampHeat } from './heat';

export const MAX_PAGER_MESSAGES = 12;

export function createWelcomePagerMessage(player: PlayerState, club: Club | undefined): PagerMessage {
  const clubName = club?.name ?? 'the club';
  const buddyName = player.buddy?.name ?? 'Your Training Mate';
  return {
    id: `pg_welcome_s${player.season}_w${player.week}`,
    sender: 'BUDDY',
    senderName: buddyName,
    subject: 'KIT BAG & NOTICEBOARD',
    body: `Oi ${player.name.split(' ')[0]}, Gaffer pinned a fresh target on the Noticeboard already. Check your studs with the Kit Man if it rains on Tuesday night — ${clubName} pitch turns into a bog.`,
    week: player.week,
    dayIndex: player.dayIndex,
    read: false,
    replies: [
      { id: 'HUMBLE', label: 'HUMBLE', hint: '+3 Buddy Trust · +2 Cohesion' },
      { id: 'CHEEKY', label: 'CHEEKY', hint: '+4 Heat · +3 Fame' },
      { id: 'ICE_COLD', label: 'ICE COLD', hint: '+1 MATCH STUB: Tunnel Focus' },
    ],
  };
}

export type PagerTrigger =
  | 'POST_MATCH_WIN'
  | 'POST_MATCH_LOSS'
  | 'POST_MATCH_STAR'
  | 'CASINO_RUN'
  | 'CURSED_TRIM'
  | 'DERBY_EVE'
  | 'DEADLINE_DAY'
  | 'ROUTINE';

export function generatePagerMessage(
  save: SaveData,
  clubs: Club[],
  trigger: PagerTrigger,
  rng: () => number = Math.random,
): PagerMessage {
  const player = save.player;
  const club = clubs.find((c) => c.id === player.clubId);
  const gafferName = club?.manager ?? 'The Gaffer';
  const buddyName = player.buddy?.name ?? 'Mates';
  const rivalName = player.rival?.name ?? 'Your Rival';
  const firstName = player.name.split(' ')[0] || player.name;
  const id = `pg_${trigger.toLowerCase()}_w${player.week}_d${player.dayIndex}_${Math.floor(rng() * 999)}`;

  if (trigger === 'CURSED_TRIM') {
    return {
      id,
      sender: 'BUDDY',
      senderName: buddyName,
      subject: 'WHO LET SWEENEY NEAR YOU?!',
      body: `Lads have already printed your trim and taped it to the tactics board. ${rivalName} nearly choked on his protein shake. Own it or pay the kitty before warm-up.`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      urgent: true,
      replies: [
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+5 Fame · +4 Heat · Laugh it off' },
        { id: 'HUMBLE', label: 'HUMBLE', hint: '+4 Cohesion · +4 Buddy Trust' },
        { id: 'ICE_COLD', label: 'ICE COLD', hint: '+6 Rival Heat · Lock in' },
      ],
    };
  }

  if (trigger === 'CASINO_RUN') {
    return {
      id,
      sender: 'TABLOID',
      senderName: 'Fleet St. Desk',
      subject: 'GREY HOODIE AT 2 AM?',
      body: `Got a blurry lens outside the Velvet Pitch dice pit, ${firstName}. Give us a two-line quote before print or we run "ACADEMY KID GAMBLES WAGES" on Sunday.`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      urgent: true,
      replies: [
        { id: 'PAY_OR_IGNORE', label: 'NO COMMENT', hint: '-4 Trust · Dodges bigger fine' },
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+8 Fame · +5 Heat · Press circus' },
        { id: 'HUMBLE', label: 'HUMBLE', hint: '+3 Trust · Calms desk down' },
      ],
    };
  }

  if (trigger === 'DERBY_EVE') {
    return {
      id,
      sender: 'RIVAL',
      senderName: rivalName,
      subject: 'DERBY SHIRT IS MINE',
      body: `Heard you've been bragging in the canteen about starting the derby. Don't bottle it when the away end starts singing. See you in the tunnel.`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      urgent: true,
      replies: [
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+8 Rival Heat · +1 MATCH STUB: Derby Fire' },
        { id: 'ICE_COLD', label: 'ICE COLD', hint: '+5 Heat · +3 Trust' },
        { id: 'HUMBLE', label: 'HUMBLE', hint: '+4 Cohesion · Keeps lid on' },
      ],
    };
  }

  if (trigger === 'DEADLINE_DAY') {
    return {
      id,
      sender: 'AGENT',
      senderName: 'Your Agent',
      subject: 'FAX MACHINE JAMMED (SPAIN?)',
      body: `Just leaked a "mysterious La Liga scout" whisper to Sky Sports News while the club fax machine is coughing up paper. Want me to stir the pot for a wage bump?`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      replies: [
        { id: 'CHEEKY', label: 'LEAK IT', hint: '+7 Fame · -4 Trust · +£200 Promo' },
        { id: 'HUMBLE', label: 'KILL RUMOUR', hint: '+5 Trust · +4 Cult Hero' },
        { id: 'ICE_COLD', label: 'ICE COLD', hint: '+4 Heat · Keep leverage' },
      ],
    };
  }

  if (trigger === 'POST_MATCH_STAR') {
    return {
      id,
      sender: 'SUNDAY_MATE',
      senderName: 'Big Kev (Sunday League)',
      subject: 'STILL GOT YOUR OLD BOOTS',
      body: `Watched you on Match of the Day from the pub! "Great touch for a big lad" the pundit said. Don't forget who carried you on those boggy council pitches, ${firstName}!`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      replies: [
        { id: 'HUMBLE', label: 'BUY A ROUND', hint: '-£30 · +8 Cult Hero · +4 Morale' },
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+5 Fame · +4 Heat' },
        { id: 'ICE_COLD', label: 'ICE COLD', hint: '+4 Sharpness · Stay hungry' },
      ],
    };
  }

  if (trigger === 'POST_MATCH_LOSS') {
    return {
      id,
      sender: 'GAFFER',
      senderName: gafferName,
      subject: 'HAIRDRYER REMINDER',
      body: `Water bottle nearly went through the tactics board after that display. Monday 08:30 sharp — nobody leaves until the pressing trap works in the sleet.`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      urgent: true,
      replies: [
        { id: 'HUMBLE', label: 'OWN IT', hint: '+5 Trust · +3 Stamina Form' },
        { id: 'ICE_COLD', label: 'ICE COLD', hint: '+6 Heat · +1 MATCH STUB: Point to Prove' },
        { id: 'CHEEKY', label: 'DEFLECT', hint: '-5 Trust · +5 Fame' },
      ],
    };
  }

  // Kit Man / Hotel Lasagne / Cold Rainy Tuesday culture pool
  const pool: PagerMessage[] = [
    {
      id,
      sender: 'KIT_MAN',
      senderName: 'Ernie (Kit Man)',
      subject: 'DODGY AWAY-HOTEL LASAGNE',
      body: `Word to the wise, ${firstName}: steer clear of the team-hotel lasagne before away trips. Stick to dry toast and check your studs in the Boot Room before the whistle.`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      replies: [
        { id: 'HUMBLE', label: 'THANKS ERNIE', hint: '+4 Cohesion · +1 MATCH STUB: Iron Stomach' },
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+3 Morale · +2 Fame' },
        { id: 'PAY_OR_IGNORE', label: 'IGNORE', hint: 'No changes' },
      ],
    },
    {
      id,
      sender: 'BUDDY',
      senderName: buddyName,
      subject: 'COLD RAINY TUESDAY CHECK',
      body: `Forecast says sideways sleet and a pitch like wet concrete. Half the fancy imports are already moaning about turf burn — fancy showing them how it's done?`,
      week: player.week,
      dayIndex: player.dayIndex,
      read: false,
      replies: [
        { id: 'ICE_COLD', label: 'BRING IT', hint: '+5 Heat · +1 MATCH STUB: Mud Blooded' },
        { id: 'HUMBLE', label: 'GRAFT HARD', hint: '+4 Buddy Trust · +3 Trust' },
        { id: 'CHEEKY', label: 'CHEEKY', hint: '+4 Fame · +3 Morale' },
      ],
    },
  ];
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function pushPagerMessage(player: PlayerState, msg: PagerMessage): PlayerState {
  const existing = player.pagerInbox ?? [];
  return {
    ...player,
    pagerInbox: [msg, ...existing].slice(0, MAX_PAGER_MESSAGES),
  };
}

export function markAllPagerRead(player: PlayerState): PlayerState {
  const existing = player.pagerInbox ?? [];
  if (!existing.some((m) => !m.read)) return player;
  return {
    ...player,
    pagerInbox: existing.map((m) => ({ ...m, read: true })),
  };
}

export function getUnreadPagerCount(player: PlayerState): number {
  return (player.pagerInbox ?? []).filter((m) => !m.read).length;
}

export function replyToPagerMessage(
  player: PlayerState,
  messageId: string,
  replyId: PagerReplyId,
): { player: PlayerState; outcomeText: string } {
  const inbox = player.pagerInbox ?? [];
  const msg = inbox.find((m) => m.id === messageId);
  if (!msg || msg.replied) {
    return { player, outcomeText: 'Already replied.' };
  }

  let next = { ...player };
  let outcomeText = 'Message acknowledged.';
  let bonusStub: MatchTicketStub | null = null;

  if (msg.sender === 'GAFFER') {
    if (replyId === 'HUMBLE') {
      const t = Math.min(100, next.gafferTrust + 5);
      next = { ...next, gafferTrust: t, approval: t, stats: { ...next.stats, form: Math.min(99, next.stats.form + 2) } };
      outcomeText = 'Gaffer grunts approvingly. +5 Trust, +2 Form.';
    } else if (replyId === 'ICE_COLD') {
      next = { ...next, heat: clampHeat((next.heat ?? 0) + 6) };
      bonusStub = {
        id: `stub_pager_${msg.id}`,
        label: 'POINT TO PROVE',
        stat: 'shooting',
        bonus: 1,
        source: 'Pager: Gaffer Challenge',
        tone: 'gold',
      };
      outcomeText = 'Steely silence. +6 Heat & Match Stub: +1 Shooting (Point to Prove).';
    } else {
      const t = Math.max(0, next.gafferTrust - 5);
      next = { ...next, gafferTrust: t, approval: t, fame: clampFame((next.fame ?? 8) + 5) };
      outcomeText = 'Cheeky reply leaked to the staffroom. -5 Trust, +5 Fame.';
    }
  } else if (msg.sender === 'RIVAL') {
    if (replyId === 'CHEEKY') {
      next = { ...next, rivalHeat: Math.min(100, next.rivalHeat + 8), heat: clampHeat((next.heat ?? 0) + 6) };
      bonusStub = {
        id: `stub_pager_${msg.id}`,
        label: 'DERBY FIRE',
        stat: 'pace',
        bonus: 1,
        source: 'Pager: Rival Trash Talk',
        tone: 'gold',
      };
      outcomeText = 'Fired right back. +8 Rival Heat & Match Stub: +1 Pace (Derby Fire).';
    } else if (replyId === 'ICE_COLD') {
      const t = Math.min(100, next.gafferTrust + 3);
      next = { ...next, gafferTrust: t, approval: t, heat: clampHeat((next.heat ?? 0) + 5) };
      outcomeText = 'Left them on read. +5 Heat, +3 Trust.';
    } else {
      next = { ...next, teamCohesion: Math.min(100, next.teamCohesion + 4) };
      outcomeText = 'Kept the lid on it. +4 Team Cohesion.';
    }
  } else if (msg.sender === 'AGENT') {
    if (replyId === 'CHEEKY') {
      const t = Math.max(0, next.gafferTrust - 4);
      next = { ...next, gafferTrust: t, approval: t, fame: clampFame((next.fame ?? 8) + 7), cash: next.cash + 200 };
      outcomeText = 'Spain whisper went live on Teletext. +7 Fame, +£200 promo, -4 Trust.';
    } else if (replyId === 'HUMBLE') {
      const t = Math.min(100, next.gafferTrust + 5);
      next = { ...next, gafferTrust: t, approval: t, cultHeroPoints: (next.cultHeroPoints ?? 0) + 4 };
      outcomeText = 'Killed the rumour yourself. +5 Trust, +4 Cult Hero.';
    } else {
      next = { ...next, heat: clampHeat((next.heat ?? 0) + 4) };
      outcomeText = 'Kept the board guessing. +4 Heat.';
    }
  } else if (msg.sender === 'TABLOID') {
    if (replyId === 'CHEEKY') {
      next = { ...next, fame: clampFame((next.fame ?? 8) + 8), heat: clampHeat((next.heat ?? 0) + 5) };
      outcomeText = 'Front-and-back page mischief. +8 Fame, +5 Heat.';
    } else if (replyId === 'HUMBLE') {
      const t = Math.min(100, next.gafferTrust + 3);
      next = { ...next, gafferTrust: t, approval: t };
      outcomeText = 'Bland club-line quote killed the angle. +3 Trust.';
    } else {
      const t = Math.max(0, next.gafferTrust - 4);
      next = { ...next, gafferTrust: t, approval: t, scandalPending: null };
      outcomeText = 'Hoodie up, walked straight past. Dodged a bigger fine (-4 Trust).';
    }
  } else if (msg.sender === 'SUNDAY_MATE') {
    if (replyId === 'HUMBLE') {
      const cost = next.cash >= 30 ? 30 : 0;
      next = {
        ...next,
        cash: next.cash - cost,
        cultHeroPoints: (next.cultHeroPoints ?? 0) + 8,
        stats: { ...next.stats, morale: Math.min(99, next.stats.morale + 4) },
      };
      outcomeText = `Stuck £${cost} behind the bar for the Sunday lads. +8 Cult Hero, +4 Morale.`;
    } else if (replyId === 'CHEEKY') {
      next = { ...next, fame: clampFame((next.fame ?? 8) + 5), heat: clampHeat((next.heat ?? 0) + 4) };
      outcomeText = 'Banged out a cheeky boast. +5 Fame, +4 Heat.';
    } else {
      next = { ...next, matchSharpness: Math.min(100, next.matchSharpness + 4) };
      outcomeText = 'Kept eyes on the next fixture. +4 Match Sharpness.';
    }
  } else if (msg.sender === 'KIT_MAN') {
    if (replyId === 'HUMBLE') {
      next = { ...next, teamCohesion: Math.min(100, next.teamCohesion + 4) };
      bonusStub = {
        id: `stub_pager_${msg.id}`,
        label: 'IRON STOMACH',
        stat: 'stamina',
        bonus: 1,
        source: 'Pager: Ernie the Kit Man',
        tone: 'neutral',
      };
      outcomeText = 'Ernie slipped you fresh energy gels. +4 Cohesion & Match Stub: +1 Stamina.';
    } else if (replyId === 'CHEEKY') {
      next = {
        ...next,
        fame: clampFame((next.fame ?? 8) + 2),
        stats: { ...next.stats, morale: Math.min(99, next.stats.morale + 3) },
      };
      outcomeText = 'Had a laugh with Ernie. +3 Morale, +2 Fame.';
    } else {
      outcomeText = 'Pocketed the pager.';
    }
  } else {
    // BUDDY
    if (replyId === 'HUMBLE') {
      next = {
        ...next,
        buddyTrust: Math.min(100, next.buddyTrust + 4),
        teamCohesion: Math.min(100, next.teamCohesion + 3),
      };
      outcomeText = 'Good banter with your mate. +4 Buddy Trust, +3 Cohesion.';
    } else if (replyId === 'CHEEKY') {
      next = {
        ...next,
        fame: clampFame((next.fame ?? 8) + 4),
        heat: clampHeat((next.heat ?? 0) + 4),
      };
      outcomeText = 'Stirred the group chat up nicely. +4 Heat, +4 Fame.';
    } else {
      bonusStub = {
        id: `stub_pager_${msg.id}`,
        label: 'TUNNEL FOCUS',
        stat: 'passing',
        bonus: 1,
        source: 'Pager: Locked In',
        tone: 'neutral',
      };
      next = { ...next, heat: clampHeat((next.heat ?? 0) + 5) };
      outcomeText = 'Pure tunnel vision. +5 Heat & Match Stub: +1 Passing (Tunnel Focus).';
    }
  }

  if (bonusStub) {
    const existingStubs = next.matchTicketStubs ?? [];
    next.matchTicketStubs = [bonusStub, ...existingStubs].slice(0, 4);
  }

  next.pagerInbox = inbox.map((m) =>
    m.id === messageId
      ? { ...m, read: true, replied: replyId, replyOutcome: outcomeText }
      : m,
  );

  return { player: next, outcomeText };
}
