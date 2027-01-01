import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  AGENTS,
  ALL_CLUBS,
  ALL_EVENTS,
  ALL_ITEMS,
  ARCHETYPES,
  CAREER_TAG_DEFS,
  CLUB_OPTIONS,
  EXPANDED_GAME_EVENTS,
  FAME_SPONSORS,
  GOAL_BONUS_AMOUNT,
  SKILLS,
  TRAITS,
  getBiometricProfile,
  NEWS_FEED_SIZE,
  NEWS_HISTORY_DAYS,
  NEWS_POOL,
  PIPS_PER_LEVEL,
  TABLOID_FIXER_COST,
  archiveTabloidCutting,
  buildRollingMonthStrip,
  createWelcomePagerMessage,
  evaluateCareerLadder,
  evaluateNoticeboardProgress,
  generateNoticeboardMission,
  generatePagerMessage,
  getPinnedDramaSticky,
  getScrapbookHonors,
  getUnreadPagerCount,
  issueDressingRoomFine,
  maybeUnlockTerraceChant,
  playPushYourLuckStep,
  recordFanPodcast,
  replyToPagerMessage,
  resolveDressingRoomFine,
  resolveTunnelMicChoice,
  settlePushYourLuck,
  startPushYourLuckGame,
  visitBackStreetBarber,
  visitKitManBootRoom,
  visitTerracePub,
  applyFameDelta,
  applyHeatDelta,
  applyRushBackEarlyGamble,
  auditActiveSponsor,
  buildCallYourShotVariant,
  buildLegacyCardSummary,
  checkCasinoPaparazziAmbush,
  ensureRunningGrudge,
  executeStanceTraining,
  findRawVariableLeaks,
  formatDisplayLabel,
  formatPipBar,
  generateSundayBackPage,
  getFameTier,
  getHeatRollModifier,
  getHeatZone,
  getRoleTrainingCurriculum,
  getTouchlineCameoConfig,
  hireTabloidFixer,
  mapClubV1IdToLegacy,
  pickStratifiedEvent,
  playCasinoWager,
  resolveCallYourShotImpact,
  resolveDeadlineCounterOffer,
  resolveStreetEncounterChoice,
  rollCityStreetEncounter,
  runRoleLockedTrainingBeat,
  sanitizeUiText,
  signSponsorDeal,
  syncCareerTags,
  OVERDRAFT_FLOOR,
  RECOVERY_LOG_LINE,
  RETIREMENT_AGE,
  SAVE_STORAGE_KEY,
  SCHOLAR_BASE_WAGE,
  SCHOLAR_BUS_KIT,
  SCHOLAR_DIGS_RENT,
  TRAINING_SKIP_FINE,
  addTraitToPlayer,
  advanceWeekAndCheckSeason,
  applyDeltasToPlayer,
  applyOffPitchPopupResult,
  applyTransferOffer,
  buildNewsTokens,
  buildScholarPayslip,
  createNewCareer,
  cycleDailyNews,
  evaluateTraitUnlock,
  formatCompactName,
  generateDailyNews,
  generateDailyNewsFeed,
  generateRandomPlayerName,
  getAttributeModifier,
  getClubById,
  getEffectiveDC,
  getFormBonus,
  getLastName,
  getMoodModifier,
  getMoodTagForEvent,
  getRollProbabilities,
  getSelectionInfo,
  getSquadTier,
  getTotalModifier,
  getTraitBonus,
  loadCareerFromStorage,
  normalizeInjuryState,
  performEveningStayIn,
  performGroceries,
  performMorningTraining,
  performQuickTrain,
  performRestDay,
  performSkipMorningTraining,
  pickEvent,
  pickEventBySubtypes,
  pickEventForLocation,
  purchaseOrEquipItem,
  recordCompletedFixture,
  resolveDiceRoll,
  resolveNewsTokens,
  sortLeagueTable,
} from './engine';
import {
  MAX_LENDER_LOAN,
  UK_U18_EMERGENCY_BUFFER,
  applyMandatoryCharge,
  compoundWeeklyLoans,
  pawnOrSellGear,
  repayLoan,
  requestBuddyLoan,
  requestLenderAdvance,
} from './economy';
import {
  MAX_ACTIVE_STATUSES,
  getInjurySeverity,
  grantStatus,
  hasStatus,
  tickActiveStatuses,
} from './statuses';
import { SAVE_SCHEMA_VERSION, migrateSave, pickFromCooldownBag } from './migration';
import { getActiveTraitModifier, isTitleDeciderMatch } from './systems';
import { getDynamicPostMatchActions } from './postMatch';
import {
  getEffectiveClubOvr,
  getRivalryTier,
  calculateMatchPressure,
  shouldTriggerStepUp,
  resolveStepUpSpeech,
  ORIGIN_TRAITS,
  computeInitialSquadRespect,
  buildClubTeammates,
  askBuddyForLoan,
  WEEKS_PER_SEASON,
} from './engine';
import {
  CUPS_FROZEN_BADGE,
  CONTINENTAL_FROZEN_BADGE,
  generateLeagueRoundRobin,
  generateSeasonFixtures,
  getDerbyInfo,
  getEuropeanCompetition,
  getWeatherPassingDC,
} from './fixtures';

test('clubs.json contains all 20 2026-27 parody EPL clubs and excludes West Ham', () => {
  assert.equal(ALL_CLUBS.length, 20);
  const ids = ALL_CLUBS.map((c) => c.id);
  const names = ALL_CLUBS.map((c) => c.name);
  assert.equal(ids.includes('west_ham'), false);
  assert.equal(names.some((n) => n.toLowerCase().includes('west ham')), false);
  for (const expectedName of [
    'Arsnal',
    'Aston Vanilla',
    'Boredmouth',
    'Breadford',
    'Brightone Seagull',
    'Chelski',
    'Covernery',
    'Crybaby Palace',
    'Evertone',
    'Fullham',
    'Hullabaloo',
    'Ipswitch',
    'Leedz Unite',
    'Livepool',
    'Manchest Shity',
    'Manchest Unite',
    'Newcassel',
    'Notts Jungle',
    'Slumberland',
    'Tottenjam',
  ]) {
    assert.ok(names.includes(expectedName), `Missing club: ${expectedName}`);
  }
});

test('events.json covers all in-pitch, off-pitch, and goofy subtypes', () => {
  const subtypes = new Set(ALL_EVENTS.map((e) => e.subtype));
  for (const expected of ['pre_match', 'match', 'post_match', 'home', 'party', 'explore', 'goofy']) {
    assert.ok(subtypes.has(expected as never), `Missing event subtype: ${expected}`);
  }
  assert.ok(ALL_EVENTS.some((e) => e.id === 'goofy_underwear_heist'));
});

test('domestic cups and continental competitions are frozen for 0.2.1 (38 EPL matches only)', () => {
  assert.equal(WEEKS_PER_SEASON, 38);
  assert.ok(CUPS_FROZEN_BADGE.includes('FROZEN'));
  assert.ok(CONTINENTAL_FROZEN_BADGE.includes('FROZEN'));

  for (const clubId of ['manchest_shity', 'chelsee', 'livepool', 'arsnal', 'hullabaloo']) {
    const club = getClubById(clubId);
    assert.equal(getEuropeanCompetition(club), null);
    const fx = generateSeasonFixtures(club.id, ALL_CLUBS, () => 0.5);
    assert.equal(fx.length, 38);
    assert.ok(fx.every((f) => f.competition === 'EPL'));
  }
});

test('manager approval + stats drive starter, sub, and reserve selection', () => {
  const career = createNewCareer('Rookie', 'ST', 'manchest_shity', () => 0.5);
  const club = getClubById('manchest_shity');

  // Low stats + low approval -> Not Selected
  career.player.approval = 15;
  career.player.stats.pace = 40;
  career.player.stats.shooting = 40;
  career.player.stats.passing = 40;
  career.player.stats.stamina = 40;
  assert.equal(getSelectionInfo(career.player, club).status, 'reserve');

  // Train up approval -> Bench (Sub)
  career.player.approval = 52;
  career.player.stats.pace = 58;
  career.player.stats.shooting = 58;
  assert.equal(getSelectionInfo(career.player, club).status, 'sub');

  // High stats + high approval -> Starting XI
  career.player.approval = 85;
  career.player.stats.pace = 74;
  career.player.stats.shooting = 76;
  career.player.stats.passing = 68;
  career.player.stats.stamina = 70;
  assert.equal(getSelectionInfo(career.player, club).status, 'starter');
});

test('training boosts stats, manager approval, and advances calendar by 1 day', () => {
  const career = createNewCareer('Jamie', 'MID', 'arsnal', () => 0.5);
  const startDay = career.player.dayIndex;
  const startApproval = career.player.approval;
  const startPass = career.player.stats.passing;

  const { save, approvalGain } = performQuickTrain(career, 'passing', () => 0.8);
  assert.equal(save.player.dayIndex, startDay + 1);
  assert.equal(save.player.approval, startApproval + approvalGain);
  assert.ok(save.player.stats.passing > startPass);
});

test('modifier math and all 4 d20 outcome tiers work correctly', () => {
  assert.equal(getAttributeModifier(50), 0);
  assert.equal(getTraitBonus('ST', 'shooting'), 2);
  assert.equal(getFormBonus(70), 2);
  const career = createNewCareer('Jamie', 'MID', ALL_CLUBS[0].id, () => 0.5);
  career.player.stats.passing = 60;
  career.player.stats.form = 50;
  const mod = getTotalModifier(career.player, 'passing');
  assert.equal(mod.totalMod, 4);

  const choice = { ...ALL_EVENTS[0].choices[0], stat: 'passing' as const, dc: 12 };
  assert.equal(resolveDiceRoll(career.player, { ...choice, dc: 2 }, 1).tier, 'critical_fail');
  assert.equal(resolveDiceRoll(career.player, { ...choice, dc: 40 }, 20).tier, 'critical_success');
  assert.equal(resolveDiceRoll(career.player, choice, 13).tier, 'critical_success');
  assert.equal(resolveDiceRoll(career.player, choice, 8).tier, 'success');
  assert.equal(resolveDiceRoll(career.player, choice, 7).tier, 'fail');
});

test('completing final fixture of age 35 season triggers auto-retirement at age 36', () => {
  const career = createNewCareer('Vet', 'ST', 'hullabaloo', () => 0.5);
  career.player.age = RETIREMENT_AGE - 1;
  // Mark all except last fixture as played
  career.fixtures = career.fixtures.map((f, idx, arr) =>
    idx < arr.length - 1 ? { ...f, played: true, homeGoals: 1, awayGoals: 1 } : f,
  );
  const last = career.fixtures[career.fixtures.length - 1];
  const { save, retired } = recordCompletedFixture(career, last, 2, 0, true, 1, 0, 8.2, 5, null, () => 0.5);
  assert.equal(retired, true);
  assert.equal(save.player.age, RETIREMENT_AGE);
  assert.equal(save.seasonHistory.length, 1);
});

test('stat clamping, league sort, and subtype pickers work cleanly', () => {
  const career = createNewCareer('Sam', 'DEF', ALL_CLUBS[1].id, () => 0.5);
  const next = applyDeltasToPlayer(career.player, { stamina: 999, pace: -999, approval: 500 });
  assert.equal(next.stats.stamina, 99);
  assert.equal(next.stats.pace, 1);
  assert.equal(next.approval, 100);

  const sorted = sortLeagueTable([
    { clubId: ALL_CLUBS[0].id, played: 1, won: 0, drawn: 0, lost: 1, gf: 0, ga: 2, points: 0 },
    { clubId: ALL_CLUBS[1].id, played: 1, won: 1, drawn: 0, lost: 0, gf: 2, ga: 0, points: 3 },
  ]);
  assert.equal(sorted[0].clubId, ALL_CLUBS[1].id);
  assert.equal(pickEvent('in_pitch', [], () => 0).category, 'in_pitch');
  assert.equal(pickEventBySubtypes(['goofy'], [], () => 0).subtype, 'goofy');
  assert.ok(advanceWeekAndCheckSeason(career, 1, () => 0.5).save.fixtures.some((f) => f.played));
});

test('recordCompletedFixture adds approvalDelta, postMatchDest deltas, and eventStatDeltas', () => {
  const career = createNewCareer('Alex', 'ST', 'chelsee', () => 0.5);
  career.player.approval = 50;
  const startPace = career.player.stats.pace;
  const startForm = career.player.stats.form;
  const fixture = career.fixtures[0];
  const dest = {
    id: 'team_lounge',
    label: 'Team Lounge',
    subtitle: 'Test',
    deltas: { morale: 2, approval: 3, passing: 1 },
    outcomeText: 'Good banter.',
    log: 'Good banter.',
  };

  const { save } = recordCompletedFixture(
    career,
    fixture,
    3,
    1,
    true,
    2,
    0,
    8.9,
    14,
    dest,
    () => 0.5,
    { pace: 2, form: 5, approval: 1 },
  );

  assert.equal(save.player.approval, 50 + 14 + 3 + 1);
  assert.equal(save.player.stats.pace, startPace + 2);
  assert.equal(save.player.stats.form, startForm + 5);
  assert.equal(save.player.goals, 2);
  assert.equal(save.player.appearances, 1);
});

test('repeated training escalates stamina cost, triggers Fatigued (-2 rolls), and rest clears it', () => {
  const start = createNewCareer('Ben', 'ST', 'chelsee', () => 0.5);
  const startStamina = start.player.stats.stamina;

  const t1 = performQuickTrain(start, 'shooting', () => 0.5);
  assert.equal(t1.staminaCost, -1);
  assert.equal(t1.fatigued, false);
  assert.equal(t1.save.player.trainStreak, 1);

  const t2 = performQuickTrain(t1.save, 'shooting', () => 0.5);
  assert.equal(t2.staminaCost, -2);
  assert.equal(t2.fatigued, false);
  assert.equal(t2.save.player.trainStreak, 2);

  const t3 = performQuickTrain(t2.save, 'shooting', () => 0.5);
  assert.equal(t3.staminaCost, -3);
  assert.equal(t3.fatigued, true);
  assert.equal(t3.save.player.trainStreak, 3);
  assert.equal(t3.save.player.stats.stamina, startStamina - 6);
  assert.ok(t3.save.player.moodTags.some((t) => t.id === 'fatigued'));
  assert.equal(getMoodModifier(t3.save.player, 'shooting'), -2);

  // Rest day clears fatigue, resets streak, and restores +4 stamina
  const rested = performRestDay(t3.save);
  assert.equal(rested.player.trainStreak, 0);
  assert.equal(rested.player.moodTags.some((t) => t.id === 'fatigued'), false);
  assert.equal(rested.player.stats.stamina, t3.save.player.stats.stamina + 4);
  assert.equal(getMoodModifier(rested.player, 'shooting'), 0);
});

test('mood tags apply to dice rolls and off-pitch popup results', () => {
  const career = createNewCareer('Kai', 'MID', 'arsnal', () => 0.5);
  const heist = ALL_EVENTS.find((e) => e.id === 'goofy_underwear_heist')!;
  const tag = getMoodTagForEvent(heist, 'fail');
  assert.ok(tag);
  assert.equal(tag.label, 'Missing Lucky Boxers');

  const updated = applyOffPitchPopupResult(career, heist, 'fail', { morale: -1 }, 'Lost boxers.');
  assert.ok(updated.player.moodTags.some((t) => t.id === 'missing_boxers'));
  const mod = getTotalModifier(updated.player, 'morale');
  assert.equal(mod.moodBonus, -1);

  // Starting morale is 65 (mod +3); delta -1 drops it to 64 (mod +2), plus tag -1 => -2 total
  const baseMod = getTotalModifier(career.player, 'morale');
  const choice = { ...heist.choices[0], stat: 'morale' as const, dc: 12 };
  const rolledWithTag = resolveDiceRoll(updated.player, choice, 10);
  const rolledBase = resolveDiceRoll(career.player, choice, 10);
  assert.equal(rolledWithTag.total, rolledBase.total - 2);
  assert.equal(mod.totalMod, baseMod.totalMod - 2);
});

test('every EPL fixture has a restRuleTag and no frozen cup or European fixtures exist', () => {
  for (const clubId of ['manchest_shity', 'chelsee', 'livepool', 'arsnal', 'hullabaloo', 'notts_jungle']) {
    const fixtures = generateSeasonFixtures(clubId, ALL_CLUBS, () => 0.5);
    assert.equal(fixtures.length, 38);
    assert.equal(fixtures.some((f) => f.competition !== 'EPL'), false);
    for (const f of fixtures) {
      assert.ok(f.restRuleTag && f.restRuleTag.trim().length > 0, `Missing restRuleTag on ${f.id}`);
    }
  }
});

test('match events contain no hardcoded minute claims and JSON data matches Godot copies', () => {
  assert.ok(ALL_EVENTS.length >= 80, `Expected at least 80 events, got ${ALL_EVENTS.length}`);
  const threeChoiceEvents = ALL_EVENTS.filter((e) => e.choices.length === 3);
  assert.ok(threeChoiceEvents.length >= 5, `Expected at least 5 three-choice events, got ${threeChoiceEvents.length}`);

  const matchEvents = ALL_EVENTS.filter((e) => e.subtype === 'match');
  const forbidden = [/sixty-eighth/i, /90th-minute/i, /45th minute/i, /89th minute/i, /12th minute/i];
  for (const ev of matchEvents) {
    for (const re of forbidden) {
      assert.ok(!re.test(ev.title), `Hardcoded minute in title of ${ev.id}: ${ev.title}`);
      assert.ok(!re.test(ev.description), `Hardcoded minute in description of ${ev.id}: ${ev.description}`);
    }
  }

  // events.json remains byte-identical with frozen godot/data/events.json
  assert.equal(
    fs.readFileSync('godot/data/events.json', 'utf8'),
    fs.readFileSync('src/data/events.json', 'utf8'),
    'godot/data/events.json must stay in sync with src/data/events.json',
  );
  // Godot is frozen: src/data/{clubs,news_pool,items}.json must remain supersets of all frozen Godot IDs
  for (const [file, key] of [
    ['clubs.json', 'clubs'],
    ['news_pool.json', 'items'],
    ['items.json', 'items'],
  ] as const) {
    const godotRaw = JSON.parse(fs.readFileSync(`godot/data/${file}`, 'utf8')) as Record<string, Array<{ id: string }>> | Array<{ id: string }>;
    const webRaw = JSON.parse(fs.readFileSync(`src/data/${file}`, 'utf8')) as Record<string, Array<{ id: string }>> | Array<{ id: string }>;
    const godotArr = Array.isArray(godotRaw) ? godotRaw : (godotRaw[key] ?? []);
    const webArr = Array.isArray(webRaw) ? webRaw : (webRaw[key] ?? []);
    const webIds = new Set(webArr.map((x) => x.id));
    for (const gItem of godotArr) {
      assert.ok(webIds.has(gItem.id), `Missing frozen Godot entry ${gItem.id} in src/data/${file}`);
    }
  }

  const godotGm = fs.readFileSync('godot/scripts/GameManager.gd', 'utf8');
  assert.ok(godotGm.includes('event_stat_deltas'), 'GameManager.gd must accept event_stat_deltas in finish_fixture');
  assert.ok(godotGm.includes('train_streak'), 'GameManager.gd must track train_streak');
  assert.ok(godotGm.includes('mood_tags'), 'GameManager.gd must track mood_tags');
  assert.ok(godotGm.includes('rest_rule_tag'), 'GameManager.gd must record rest_rule_tag on fixtures');
  assert.ok(godotGm.includes('traits'), 'GameManager.gd must track traits');
  assert.ok(godotGm.includes('injury_days'), 'GameManager.gd must track injury_days');
  assert.ok(godotGm.includes('yellow_cards'), 'GameManager.gd must track yellow_cards');
  assert.ok(godotGm.includes('suspended_matches'), 'GameManager.gd must track suspended_matches');
  assert.ok(godotGm.includes('normalize_injury_state'), 'GameManager.gd must normalize injury state');
  assert.ok(godotGm.includes('random_player_name'), 'GameManager.gd must include random_player_name');
  assert.ok(godotGm.includes('ITEMS_PATH'), 'GameManager.gd must load items.json');
  assert.ok(godotGm.includes('NEWS_POOL_PATH'), 'GameManager.gd must load news_pool.json');
  assert.ok(godotGm.includes('migrate_save'), 'GameManager.gd must include migrate_save');
  assert.ok(godotGm.includes('active_statuses'), 'GameManager.gd must track active_statuses');
  assert.ok(godotGm.includes('SAVE_SCHEMA_VERSION := 2'), 'GameManager.gd must use schema_version 2');
});

test('getRollProbabilities returns exact integers summing to 100% across modifiers', () => {
  const career = createNewCareer('OddsTester', 'ST', 'chelsee', () => 0.5);
  const sampleChoice = ALL_EVENTS[0].choices[0];

  const cases = [
    { stat: 10, dc: 22 }, // terrible odds
    { stat: 55, dc: 12 }, // balanced odds
    { stat: 95, dc: 5 },  // overwhelming odds
  ];

  for (const c of cases) {
    const p = { ...career.player, stats: { ...career.player.stats, [sampleChoice.stat]: c.stat } };
    const probs = getRollProbabilities(p, { ...sampleChoice, dc: c.dc });
    assert.equal(
      probs.critFailPct + probs.failPct + probs.successPct + probs.critSuccessPct,
      100,
      `Probabilities did not sum to 100 for stat=${c.stat}, dc=${c.dc}`,
    );
    assert.equal(probs.totalSuccessPct, probs.successPct + probs.critSuccessPct);
    assert.ok(probs.critFailPct >= 5, 'Natural 1 must always be at least 5%');
    assert.ok(probs.critSuccessPct >= 5, 'Natural 20 must always be at least 5%');
  }
});

test('traits modify context-aware rolls, rest recovery, and Bottle Job clears on Nat 20', () => {
  const career = createNewCareer('TraitTester', 'ST', 'manchest_shity', () => 0.5);
  const baseShoot = getTotalModifier(career.player, 'shooting', { minute: 80 }).totalMod;

  let p = addTraitToPlayer(career.player, 'cold_blooded').player;
  assert.equal(getTotalModifier(p, 'shooting', { minute: 70 }).totalMod, baseShoot);
  assert.equal(getTotalModifier(p, 'shooting', { minute: 80 }).totalMod, baseShoot + 2);

  const basePace = getTotalModifier(p, 'pace', { eventId: 'match_counter_attack' }).totalMod;
  p = addTraitToPlayer(p, 'gutter_hook_runner').player;
  assert.equal(getTotalModifier(p, 'pace', { eventId: 'match_counter_attack' }).totalMod, basePace + 2);

  p = addTraitToPlayer(p, 'bottle_job').player;
  const uclBefore = getTotalModifier(p, 'shooting', { competition: 'UCL' }).totalMod;
  assert.equal(uclBefore, baseShoot - 2);
  const matchEv = ALL_EVENTS.find((e) => e.subtype === 'match')!;
  const cleared = evaluateTraitUnlock(p, matchEv, 'critical_success', 20, 80);
  assert.equal(cleared.clearedId, 'bottle_job');

  // Glass Hamstring reduces rest stamina recovery by 1
  const normalRest = performRestDay({ ...career, player: { ...career.player, moodTags: [{ id: 'fatigued', label: 'Fatigued', effectText: '-2', rollBonus: -2, daysLeft: 2 }] } });
  const hammyPlayer = addTraitToPlayer(career.player, 'glass_hamstring').player;
  const hammyRest = performRestDay({ ...career, player: { ...hammyPlayer, moodTags: [{ id: 'fatigued', label: 'Fatigued', effectText: '-2', rollBonus: -2, daysLeft: 2 }] } });
  assert.equal(hammyRest.player.stats.stamina, normalRest.player.stats.stamina - 1);
});

test('yellow cards accumulate into suspension, block selection, and decrement after matchday', () => {
  const career = createNewCareer('CardTester', 'DEF', 'arsnal', () => 0.5);
  const club = getClubById('arsnal');

  const y1 = applyDeltasToPlayer(career.player, { yellowCards: 1 });
  assert.equal(y1.yellowCards, 1);
  assert.equal(y1.suspendedMatches, 0);

  const y2 = applyDeltasToPlayer(y1, { yellowCards: 1 });
  assert.equal(y2.yellowCards, 0);
  assert.equal(y2.suspendedMatches, 1);
  assert.equal(getSelectionInfo(y2, club).blockedReason, 'suspended');

  const fix = career.fixtures[0];
  const { save } = recordCompletedFixture({ ...career, player: y2 }, fix, 1, 1, false, 0, 0, 6.0, 0, null, () => 0.5);
  assert.equal(save.player.suspendedMatches, 0);

  const inj = applyDeltasToPlayer(save.player, { injuryDays: 4 });
  assert.equal(getSelectionInfo(inj, club).blockedReason, 'injured');
});

test('season end awards trophies, generates summer transfer offers, and applies transfer', () => {
  const career = createNewCareer('Mover', 'ST', 'chelsee', () => 0.5);
  career.player.age = 20;
  career.player.seasonGoals = 8;
  career.player.approval = 50;
  career.fixtures = career.fixtures.map((f, idx, arr) =>
    idx < arr.length - 1 ? { ...f, played: true, homeGoals: 2, awayGoals: 0 } : f,
  );
  const last = career.fixtures[career.fixtures.length - 1];
  const { save, retired, seasonFinished } = recordCompletedFixture(
    career,
    last,
    3,
    0,
    true,
    2,
    0,
    9.0,
    5,
    null,
    () => 0.5,
  );
  assert.equal(retired, false);
  assert.ok(seasonFinished);
  assert.ok(save.player.trophies.some((t) => t.title === 'Golden Boot'));
  assert.ok(save.pendingSeasonSummary);
  assert.ok((save.pendingTransferOffers?.length ?? 0) >= 2);

  const stayOffer = save.pendingTransferOffers!.find((o) => o.kind === 'stay')!;
  const stayed = applyTransferOffer(save, stayOffer, () => 0.5);
  assert.equal(stayed.player.clubId, 'chelsee');
  assert.equal(stayed.player.approval, save.player.approval + 10);
  assert.equal(stayed.pendingTransferOffers?.length, 0);
  assert.equal(stayed.pendingSeasonSummary, null);

  const stepUpOffer = save.pendingTransferOffers!.find((o) => o.kind === 'step_up')!;
  const moved = applyTransferOffer(save, stepUpOffer, () => 0.5);
  assert.equal(moved.player.clubId, stepUpOffer.clubId);
  assert.ok(moved.fixtures.every((f) => !f.played));
});

test('buddy and rival last names never collide with player last name', () => {
  for (let i = 0; i < 20; i++) {
    const r = i / 20;
    const career = createNewCareer('Jamie Vance', 'ST', 'chelsee', () => r);
    const bLast = career.player.buddy!.name.replace(/"[^"]*"/g, ' ').trim().split(/\s+/).pop()!.toLowerCase();
    const rLast = career.player.rival!.name.replace(/"[^"]*"/g, ' ').trim().split(/\s+/).pop()!.toLowerCase();
    assert.notEqual(bLast, 'vance', `Buddy collided on Vance: ${career.player.buddy!.name}`);
    assert.notEqual(rLast, 'vance', `Rival collided on Vance: ${career.player.rival!.name}`);
    assert.notEqual(bLast, rLast, `Buddy and Rival collided: ${bLast}`);
  }
});

test('morning training boosts cohesion/trust while skip fines -30 unless buddy cover-up waives once at 70+', () => {
  const career = createNewCareer('BeatTester', 'MID', 'arsnal', () => 0.6);
  const startTrust = career.player.approval;
  const startCohesion = career.player.teamCohesion;
  const attended = performMorningTraining(career, () => 0.6);
  assert.equal(attended.save.player.morningDone, true);
  assert.ok(attended.save.player.approval > startTrust);
  assert.ok(attended.save.player.teamCohesion > startCohesion);

  // Skip without high buddy affinity -> -£30 fine
  const lowAffinityCareer = {
    ...career,
    player: {
      ...career.player,
      cash: 50,
      buddy: { ...career.player.buddy!, affinityScore: 40 },
    },
  };
  const skipped = performSkipMorningTraining(lowAffinityCareer);
  assert.equal(skipped.fined, TRAINING_SKIP_FINE);
  assert.equal(skipped.coverUpUsed, false);
  assert.equal(skipped.save.player.cash, 50 - TRAINING_SKIP_FINE);
  assert.ok(skipped.save.player.approval < startTrust);
  assert.ok(skipped.save.player.teamCohesion < startCohesion);

  // Skip with buddy affinity >= 70 -> waived once, second skip fines normally
  const highAffinityCareer = {
    ...career,
    player: {
      ...career.player,
      cash: 50,
      buddy: { ...career.player.buddy!, affinityScore: 75 },
    },
  };
  const waived = performSkipMorningTraining(highAffinityCareer);
  assert.equal(waived.fined, 0);
  assert.equal(waived.coverUpUsed, true);
  assert.equal(waived.save.player.cash, 50);

  const secondSkip = performSkipMorningTraining({
    ...waived.save,
    player: { ...waived.save.player, morningDone: false },
  });
  assert.equal(secondSkip.fined, TRAINING_SKIP_FINE);
  assert.equal(secondSkip.coverUpUsed, false);
});

test('scholar payslip deductions, UK U18 £0 card floor / -£25 buffer, and shop/equipped item modifiers work', () => {
  const career = createNewCareer('ShopTester', 'ST', 'chelsee', () => 0.5);
  const fringePlayer = { ...career.player, approval: 30, teamCohesion: 30, stats: { ...career.player.stats, form: 40 } };
  const slip = buildScholarPayslip(fringePlayer, GOAL_BONUS_AMOUNT * 2, 0);
  assert.equal(slip.gross, SCHOLAR_BASE_WAGE);
  assert.equal(slip.digs, SCHOLAR_DIGS_RENT);
  assert.equal(slip.busKit, SCHOLAR_BUS_KIT);
  assert.equal(slip.goalBonus, GOAL_BONUS_AMOUNT * 2);
  assert.equal(slip.net, SCHOLAR_BASE_WAGE - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT + GOAL_BONUS_AMOUNT * 2);

  const rotSlip = buildScholarPayslip(career.player, 0, 30);
  assert.equal(rotSlip.gross, 220);
  assert.equal(rotSlip.net, 220 - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT - 30);

  // UK U18 £0 card floor & -£25 emergency buffer
  assert.equal(OVERDRAFT_FLOOR, -25);
  assert.ok(ALL_ITEMS.length >= 14);
  assert.ok(ALL_ITEMS.some((i) => i.id === 'noise_headphones'));
  assert.ok(ALL_ITEMS.some((i) => i.id === 'stealth_hoodie'));
  assert.ok(ALL_ITEMS.some((i) => i.id === 'vip_backroom_pass'));
  const broke = { ...career, player: { ...career.player, cash: 5 } };
  const blocked = purchaseOrEquipItem(broke, 'vintage_boots');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.save.player.cash, 5);

  // Purchase & equip Vintage Leather Boots -> +1 passing
  const rich = { ...career, player: { ...career.player, cash: 400 } };
  const basePass = getTotalModifier(rich.player, 'passing').totalMod;
  const bought = purchaseOrEquipItem(rich, 'vintage_boots');
  assert.equal(bought.ok, true);
  assert.equal(bought.save.player.equippedItemId, 'vintage_boots');
  assert.equal(getTotalModifier(bought.save.player, 'passing').totalMod, basePass + 1);
  assert.ok(
    getTotalModifier(bought.save.player, 'passing').bonusLineItems.some((b) =>
      b.label.toLowerCase().includes('vintage'),
    ),
  );

  // Eurobeat Cassette -> +1 pace only on away matches
  const basePace = getTotalModifier(bought.save.player, 'pace', { isAway: false }).totalMod;
  const euro = purchaseOrEquipItem(bought.save, 'eurobeat_cassette');
  assert.equal(euro.ok, true);
  assert.equal(getTotalModifier(euro.save.player, 'pace', { isAway: false }).totalMod, basePace);
  assert.equal(getTotalModifier(euro.save.player, 'pace', { isAway: true }).totalMod, basePace + 1);

  // Lucky Striped Boxers -> +1 morale
  const baseMorale = getTotalModifier(euro.save.player, 'morale').totalMod;
  const boxers = purchaseOrEquipItem(euro.save, 'lucky_boxers');
  assert.equal(boxers.ok, true);
  assert.equal(getTotalModifier(boxers.save.player, 'morale').totalMod, baseMorale + 1);
});

test('derby detection, 2x trust swing, weather passing DC, and squad tiers work', () => {
  assert.equal(getDerbyInfo('manchest_unite', 'manchest_shity').isDerby, true);
  assert.equal(getDerbyInfo('manchest_unite', 'brighon').isDerby, false);

  assert.equal(getWeatherPassingDC('DRIZZLE'), 0);
  assert.equal(getWeatherPassingDC('WINDY'), 1);
  assert.equal(getWeatherPassingDC('HEAVY'), 1);
  assert.equal(getWeatherPassingDC('DRY'), 0);

  const career = createNewCareer('DerbyTester', 'MID', 'manchest_unite', () => 0.5);
  const derbyChoice = { ...ALL_EVENTS[0].choices[0], stat: 'passing' as const, dc: 12 };
  assert.equal(getEffectiveDC(derbyChoice, { isDerby: true, weather: 'HEAVY' }), 14);

  // Derby 2x trust swing
  const derbyFix = {
    ...career.fixtures[0],
    homeClubId: 'manchest_unite',
    awayClubId: 'manchest_shity',
    isDerby: true,
    derbyLabel: 'City Derby',
  };
  const baseTrust = career.player.approval;
  const derbyRes = recordCompletedFixture(career, derbyFix, 2, 1, true, 1, 0, 7.8, 5, null, () => 0.5);
  assert.equal(derbyRes.save.player.approval, baseTrust + 10);

  // Squad tier derivation
  assert.equal(getSquadTier({ ...career.player, approval: 30, teamCohesion: 30, stats: { ...career.player.stats, form: 40 } }), 'FRINGE');
  assert.equal(getSquadTier({ ...career.player, approval: 55, teamCohesion: 55, stats: { ...career.player.stats, form: 55 } }), 'ROTATION');
  assert.equal(getSquadTier({ ...career.player, approval: 80, teamCohesion: 80, stats: { ...career.player.stats, form: 75 } }), 'FIRST XI');
});

test('pickEventForLocation filters by location and triggers quiet slice-of-life rule', () => {
  const quiet = pickEventForLocation('canal_records', [], () => 0.05);
  assert.equal(quiet.quiet, true);

  const nonQuiet = pickEventForLocation('karaoke_arcade', [], () => 0.9);
  assert.equal(nonQuiet.location, 'karaoke_arcade');
  assert.ok(!nonQuiet.quiet);
});

test('injuryDays decrements day-by-day, clears injured flag at 0, and logs recovery line', () => {
  const career = createNewCareer('Recovery Test', 'MID', 'arsnal', () => 0.5);
  const injuredPlayer = applyDeltasToPlayer(
    {
      ...career.player,
      moodTags: [{ id: 'injured', label: 'Injured', effectText: 'Out', rollBonus: -1, daysLeft: 2 }],
    },
    { injuryDays: 2 },
  );
  assert.equal(injuredPlayer.injuryDays, 2);
  assert.equal(injuredPlayer.injured, true);

  // Day 1 advance via groceries: 2 -> 1
  const d1 = performGroceries({ ...career, player: injuredPlayer });
  assert.equal(d1.save.player.injuryDays, 1);
  assert.equal(d1.save.player.injured, true);

  // Day 2 advance via stay in: 1 -> 0, clears injured flag & mood tag, logs recovery line
  const d2 = performEveningStayIn(d1.save, false);
  assert.equal(d2.save.player.injuryDays, 0);
  assert.equal(d2.save.player.injured, false);
  assert.equal(d2.save.player.moodTags.some((t) => t.id === 'injured'), false);
  assert.ok(d2.save.log.some((entry) => entry.summary === RECOVERY_LOG_LINE));

  // performRestDay also decrements safely with zero negatives
  const restHealed = performRestDay({
    ...career,
    player: { ...career.player, injuryDays: 1, injured: true },
  });
  assert.equal(restHealed.player.injuryDays, 0);
  assert.equal(restHealed.player.injured, false);
  assert.ok(restHealed.log.some((entry) => entry.summary === RECOVERY_LOG_LINE));
});

test('Suspicious Physio Tape clears injury cleanly at 1 or 2 days with zero negative days', () => {
  const career = createNewCareer('Tape Tester', 'ST', 'chelsee', () => 0.5);

  for (const startDays of [1, 2]) {
    const start = {
      ...career,
      player: {
        ...career.player,
        cash: 200,
        injuryDays: startDays,
        injured: true,
        moodTags: [{ id: 'injured', label: 'Injured', effectText: 'Out', rollBonus: -1, daysLeft: startDays }],
      },
    };
    const res = purchaseOrEquipItem(start, 'suspicious_physio_tape');
    assert.equal(res.ok, true);
    assert.equal(res.save.player.injuryDays, 0);
    assert.equal(res.save.player.injured, false);
    assert.equal(res.save.player.moodTags.some((t) => t.id === 'injured'), false);
    assert.ok(res.message.includes(RECOVERY_LOG_LINE));
  }
});

test('loading a stuck legacy save (injured: true, injuryDays: 0 or NaN) auto-heals cleanly', () => {
  const mockStore = new Map<string, string>();
  const origStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => void mockStore.set(k, v),
    removeItem: (k: string) => void mockStore.delete(k),
    clear: () => mockStore.clear(),
  };

  try {
    const base = createNewCareer('Legacy Save', 'DEF', 'arsnal', () => 0.5);
    const stuck = {
      ...base,
      player: {
        ...base.player,
        injured: true,
        injuryDays: 0,
        moodTags: [{ id: 'injured', label: 'INJURED', effectText: 'Stuck', rollBonus: -1, daysLeft: 9 }],
      },
    };
    mockStore.set(SAVE_STORAGE_KEY, JSON.stringify(stuck));
    const loaded = loadCareerFromStorage();
    assert.ok(loaded);
    assert.equal(loaded!.player.injuryDays, 0);
    assert.equal(loaded!.player.injured, false);
    assert.equal(loaded!.player.moodTags.some((t) => t.id === 'injured'), false);

    // Defensive check on NaN / negative values
    const nanCheck = normalizeInjuryState({ ...base.player, injuryDays: Number.NaN, injured: true });
    assert.equal(nanCheck.player.injuryDays, 0);
    assert.equal(nanCheck.player.injured, false);
    assert.equal(nanCheck.cleared, true);
  } finally {
    if (origStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = origStorage;
    }
  }
});

test('randomized career generation produces varied names with zero Player/Buddy/Rival surname collisions', () => {
  const seenNames = new Set<string>();
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 40; i++) {
    const career = createNewCareer('', 'ST', 'chelsee', rng);
    seenNames.add(career.player.name);
    const pLast = getLastName(career.player.name);
    const bLast = getLastName(career.player.buddy!.name);
    const rLast = getLastName(career.player.rival!.name);
    assert.notEqual(pLast, '');
    assert.notEqual(pLast, bLast, `Player/Buddy surname collision on ${pLast}`);
    assert.notEqual(pLast, rLast, `Player/Rival surname collision on ${pLast}`);
    assert.notEqual(bLast, rLast, `Buddy/Rival surname collision on ${bLast}`);
    assert.notEqual(career.player.name, 'Jamie Vance');
  }

  assert.ok(seenNames.size >= 10, `Expected varied random names, got ${seenNames.size}`);
  assert.equal(formatCompactName('Thomas Bennett'), 'T. Bennett');
  assert.equal(generateRandomPlayerName(() => 0.1, ['Bennett']).toLowerCase().endsWith('bennett'), false);
});

test('living news wire has 40+ unique headlines and resolves all tokens with zero leftover braces', () => {
  assert.ok(NEWS_POOL.length >= 40, `Expected 40+ news items, got ${NEWS_POOL.length}`);
  const ids = new Set(NEWS_POOL.map((n) => n.id));
  assert.equal(ids.size, NEWS_POOL.length, 'News pool IDs must be unique');

  const categories = new Set(NEWS_POOL.map((n) => n.category));
  for (const cat of ['TABLE', 'EUROPE', 'RECORD', 'LOCAL', 'ODDITY'] as const) {
    assert.ok(categories.has(cat), `Missing news category: ${cat}`);
  }

  const career = createNewCareer('Thomas Bennett', 'MID', 'arsnal', () => 0.42);
  // Seed a distinct leader, second, and bottom club in league table
  const mutatedLeague = career.league.map((row, idx) => {
    if (idx === 0) return { ...row, points: 30, gf: 20, ga: 5 };
    if (idx === 1) return { ...row, points: 24, gf: 15, ga: 7 };
    if (idx === career.league.length - 1) return { ...row, points: 2, gf: 3, ga: 22 };
    return { ...row, points: 12, gf: 10, ga: 10 };
  });
  const liveSave = { ...career, league: mutatedLeague };
  const tokens = buildNewsTokens(liveSave, ALL_CLUBS);

  assert.equal(tokens.LEADER, ALL_CLUBS[0].name);
  assert.equal(tokens.SECOND_CLUB, ALL_CLUBS[1].name);
  assert.equal(tokens.BOTTOM_CLUB, ALL_CLUBS[ALL_CLUBS.length - 1].name);
  assert.equal(tokens.PLAYER_SHORT, 'T. Bennett');
  assert.ok(tokens.NEXT_OPP.length > 0);
  assert.ok(tokens.RIVAL_NAME.length > 0);
  assert.ok(tokens.RIVAL_CLUB.length > 0);

  for (const item of NEWS_POOL) {
    const resolved = resolveNewsTokens(item.template, tokens);
    assert.ok(resolved.length > 10, `Resolved headline too short for ${item.id}`);
    assert.equal(resolved.includes('{'), false, `Leftover '{' in ${item.id}: ${resolved}`);
    assert.equal(resolved.includes('}'), false, `Leftover '}' in ${item.id}: ${resolved}`);
  }
});

test('living news wire non-repeat buffer blocks repeats across 14 days and cycles 3-headline feeds cleanly', () => {
  let state = createNewCareer('News Tester', 'ST', 'chelsee', () => 0.25);
  assert.ok(state.dailyNews);
  assert.equal(state.dailyNewsFeed?.length, NEWS_FEED_SIZE);
  assert.equal(state.recentNews?.length, NEWS_FEED_SIZE);

  // Cycling headline feed on the same day must return 3 fresh IDs with zero overlap
  const beforeIds = new Set(state.dailyNewsFeed!.map((item) => item.id));
  const cycled = cycleDailyNews(state, () => 0.1);
  assert.equal(cycled.dailyNewsFeed?.length, NEWS_FEED_SIZE);
  for (const item of cycled.dailyNewsFeed!) {
    assert.equal(beforeIds.has(item.id), false, `Cycled feed repeated ${item.id}`);
  }

  // Test 14-day single-headline progression with forced deterministic rng
  let dayState: typeof state = { ...state, recentNews: [], dailyNewsFeed: [], dailyNews: null };
  const seenByDay = new Map<number, string>();
  for (let d = 0; d < NEWS_HISTORY_DAYS; d++) {
    dayState = { ...dayState, player: { ...dayState.player, dayIndex: d } };
    const { entry, recentNews } = generateDailyNews(dayState, ALL_CLUBS, { rng: () => 0 });
    for (const [prevDay, prevId] of seenByDay.entries()) {
      if (d - prevDay < NEWS_HISTORY_DAYS) {
        assert.notEqual(
          entry.id,
          prevId,
          `Headline ${entry.id} repeated on day ${d} (previously day ${prevDay})`,
        );
      }
    }
    seenByDay.set(d, entry.id);
    dayState = { ...dayState, dailyNews: entry, recentNews };
  }

  // 3-item feed also maintains distinct categories and no duplicate IDs inside a batch
  const batch = generateDailyNewsFeed(
    { ...state, recentNews: [] },
    ALL_CLUBS,
    NEWS_FEED_SIZE,
    { rng: () => 0.3 },
  );
  assert.equal(batch.entries.length, NEWS_FEED_SIZE);
  assert.equal(new Set(batch.entries.map((e) => e.id)).size, NEWS_FEED_SIZE);
  assert.equal(new Set(batch.entries.map((e) => e.category)).size, NEWS_FEED_SIZE);
});

test('v0.2 UK U18 economy: emergency buffer, financial distress, buddy/lender loans, compounding, and pawn', () => {
  const base = createNewCareer('Econ Tester', 'MID', 'arsnal', () => 0.5).player;

  // Mandatory charge breaching -£25 caps cash and triggers financial distress
  const hit = applyMandatoryCharge({ ...base, cash: 5 }, 50);
  assert.equal(hit.player.cash, UK_U18_EMERGENCY_BUFFER);
  assert.equal(hit.enteredDistress, true);
  assert.equal(hit.player.financialDistress, true);
  assert.ok(hasStatus(hit.player, 'financial_distress'));

  // Buddy loan pass (nat 20) & fail (nat 1)
  const buddyOk = requestBuddyLoan({ ...base, cash: 10 }, 40, 20);
  assert.equal(buddyOk.ok, true);
  assert.equal(buddyOk.player.cash, 50);
  assert.equal(buddyOk.player.debt, 40);

  const buddyFail = requestBuddyLoan({ ...base, cash: 10 }, 40, 1);
  assert.equal(buddyFail.ok, false);
  assert.ok(hasStatus(buddyFail.player, 'tight_pockets'));

  // Lender advance capped at £100 principal and compounds weekly
  const capped = requestLenderAdvance(base, MAX_LENDER_LOAN + 50, 0.2);
  assert.equal(capped.ok, false);

  const adv = requestLenderAdvance({ ...base, cash: 0 }, 60, 0.2);
  assert.equal(adv.ok, true);
  assert.equal(adv.player.cash, 60);
  const compounded = compoundWeeklyLoans(adv.player, adv.player.dayIndex + 7);
  assert.ok(compounded.interestCharged > 0);
  assert.ok(compounded.player.loans[0].balance > 60);

  // Overdue repayment clears debt and distress
  const loanId = adv.player.loans[0].id;
  const repaid = repayLoan({ ...adv.player, cash: 200 }, loanId);
  assert.equal(repaid.ok, true);
  assert.equal(repaid.player.debt, 0);

  // Pawn resale restores cash and lifts distress
  const boots = ALL_ITEMS.find((i) => i.id === 'vintage_boots')!;
  const pawned = pawnOrSellGear({ ...hit.player, inventory: [boots.id], equippedItemId: boots.id }, boots);
  assert.equal(pawned.ok, true);
  assert.equal(pawned.player.equippedItemId, null);
  assert.ok(pawned.player.cash > hit.player.cash);
});

test('v0.2 activeStatuses[] grant, refresh, expire, and respect MAX_ACTIVE_STATUSES cap', () => {
  let p = createNewCareer('Status Tester', 'ST', 'chelsee', () => 0.5).player;
  const ids = [
    'fired_up',
    'in_the_zone',
    'well_rested',
    'media_darling',
    'lucky_boots',
    'hot_streak',
    'sleep_deprived',
  ] as const;

  for (const id of ids) {
    p = grantStatus(p, id, 2);
  }
  assert.equal(p.activeStatuses.length, MAX_ACTIVE_STATUSES);

  // Refreshing an existing status must not duplicate it
  p = grantStatus(p, 'sleep_deprived', 4);
  assert.equal(p.activeStatuses.filter((s) => s.id === 'sleep_deprived').length, 1);

  const ticked = tickActiveStatuses(p, 2);
  assert.equal(ticked.expired.length >= 1, true);
  assert.ok(ticked.player.activeStatuses.some((s) => s.id === 'sleep_deprived'));
});

test('v0.2 attribute gates, injury severity tiers, schema v2 migration, post-match tags, and cooldown bags', () => {
  const gatedEvents = ALL_EVENTS.filter((e) => e.choices.some((c) => Boolean(c.minStat)));
  assert.ok(gatedEvents.length >= 15, `Expected >=15 minStat-gated events, got ${gatedEvents.length}`);

  assert.equal(getInjurySeverity(0), 'NONE');
  assert.equal(getInjurySeverity(2), 'KNOCK');
  assert.equal(getInjurySeverity(4), 'STRAIN');
  assert.equal(getInjurySeverity(7), 'SERIOUS');

  const legacy = createNewCareer('Legacy V1', 'DEF', 'arsnal', () => 0.5);
  const rawLegacy = { ...legacy, schemaVersion: 1, player: { ...legacy.player, injured: true, injuryDays: 0 } };
  const migrated = migrateSave(rawLegacy, ALL_CLUBS, legacy.league);
  assert.equal(migrated.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(migrated.player.injured, false);
  assert.equal(migrated.player.injurySeverity, 'NONE');
  assert.ok(Array.isArray(migrated.followUpQueue));
  assert.ok(Array.isArray(migrated.player.loans));

  const redActions = getDynamicPostMatchActions({
    won: false,
    drew: false,
    goalDiff: -1,
    rating: 4.5,
    isDerby: false,
    gotRed: true,
    isInjured: false,
    playerGoals: 0,
    hasDebtStress: false,
    hasTabloidHeat: false,
    rivalMatch: false,
  });
  assert.equal(redActions.length, 4);
  assert.ok(redActions.some((a) => a.tag === '[RED]'));

  const winActions = getDynamicPostMatchActions({
    won: true,
    drew: false,
    goalDiff: 3,
    rating: 8.6,
    isDerby: true,
    gotRed: false,
    isInjured: false,
    playerGoals: 2,
    hasDebtStress: false,
    hasTabloidHeat: false,
    rivalMatch: true,
  });
  assert.ok(winActions.some((a) => a.tag === '[BLOWOUT]'));
  assert.ok(winActions.some((a) => a.tag === '[GRUDGE]'));

  const pool = [{ id: 'a' }, { id: 'b' }];
  const first = pickFromCooldownBag(pool, {}, 0, 5, () => 0);
  const second = pickFromCooldownBag(pool, first.nextCooldowns, 1, 5, () => 0);
  assert.notEqual(first.item.id, second.item.id);
});

test('v0.2.1 Berger round-robin generates 380 full / 190 half fixtures with zero duplicates or self-matches', () => {
  const half = generateLeagueRoundRobin(ALL_CLUBS, () => 0.5, { halfOnly: true });
  const full = generateLeagueRoundRobin(ALL_CLUBS, () => 0.5, { halfOnly: false });
  assert.equal(half.length, 190);
  assert.equal(full.length, 380);

  const halfPairs = new Set<string>();
  for (const fx of half) {
    assert.notEqual(fx.homeClubId, fx.awayClubId, `Self-match on ${fx.id}`);
    const key = [fx.homeClubId, fx.awayClubId].sort().join('::');
    assert.equal(halfPairs.has(key), false, `Duplicate pairing in first half: ${key}`);
    halfPairs.add(key);
  }
  assert.equal(halfPairs.size, 190);

  const directed = new Set<string>();
  for (const fx of full) {
    assert.notEqual(fx.homeClubId, fx.awayClubId);
    const key = `${fx.homeClubId}->${fx.awayClubId}`;
    assert.equal(directed.has(key), false, `Duplicate directed fixture: ${key}`);
    directed.add(key);
  }
  assert.equal(directed.size, 380);
});

test('v0.2.1 club rivalries are 100% symmetric across bitter and moderate tiers', () => {
  for (const a of ALL_CLUBS) {
    for (const b of ALL_CLUBS) {
      if (a.id === b.id) continue;
      assert.equal(
        getRivalryTier(a.id, b.id, ALL_CLUBS),
        getRivalryTier(b.id, a.id, ALL_CLUBS),
        `Asymmetric rivalry between ${a.code} and ${b.code}`,
      );
    }
  }
  assert.equal(getRivalryTier('arsnal', 'totnum', ALL_CLUBS), 'BITTER');
  assert.equal(getRivalryTier('manchest_unite', 'livepool', ALL_CLUBS), 'BITTER');
  assert.equal(getRivalryTier('newcastl', 'slumberland', ALL_CLUBS), 'BITTER');
  assert.equal(getRivalryTier('arsnal', 'hullabaloo', ALL_CLUBS), 'NEUTRAL');
});

test('v0.2.1 [MELTDOWN], matchPressure, and STEP UP rally speech mechanics work cleanly', () => {
  const giant = { ...getClubById('manchest_shity'), attack: 99, defense: 99 };
  const mid = { ...getClubById('breadford'), attack: 74, defense: 74 };

  const meltdownGiant = getEffectiveClubOvr(giant, { clubId: giant.id, morale: 10, momentum: -3 });
  const hotMid = getEffectiveClubOvr(mid, { clubId: mid.id, morale: 92, momentum: 3 });
  assert.equal(meltdownGiant.isMeltdown, true);
  assert.ok(
    meltdownGiant.effectiveOvr < hotMid.effectiveOvr,
    `Expected meltdown giant (${meltdownGiant.effectiveOvr}) < hot mid-table (${hotMid.effectiveOvr})`,
  );

  const neutralP = calculateMatchPressure({
    rivalryTier: 'NEUTRAL',
    oppEffectiveOvr: 75,
    playerEffectiveOvr: 75,
    teamMorale: 50,
  });
  const modP = calculateMatchPressure({
    rivalryTier: 'MODERATE',
    oppEffectiveOvr: 75,
    playerEffectiveOvr: 75,
    teamMorale: 50,
  });
  const bitterP = calculateMatchPressure({
    rivalryTier: 'BITTER',
    oppEffectiveOvr: 75,
    playerEffectiveOvr: 75,
    teamMorale: 50,
  });
  assert.equal(modP.pressure, neutralP.pressure + 1);
  assert.equal(bitterP.pressure, neutralP.pressure + 2);

  // STEP UP 1/3 gate
  assert.equal(
    shouldTriggerStepUp({ oppEffectiveOvr: 90, playerEffectiveOvr: 70, teamMorale: 50, rivalryTier: 'NEUTRAL', rng: () => 0.1 }),
    true,
  );
  assert.equal(
    shouldTriggerStepUp({ oppEffectiveOvr: 90, playerEffectiveOvr: 70, teamMorale: 50, rivalryTier: 'NEUTRAL', rng: () => 0.5 }),
    false,
  );

  const baseCareer = createNewCareer('Captain Kid', 'MID', 'hullabaloo', () => 0.5, 'old_head');
  const crit = resolveStepUpSpeech(baseCareer.player, 'Hullabaloo', 20);
  assert.equal(crit.statusGrant, 'giant_killer');
  assert.equal(crit.bonusStatus, 'fired_up');
  assert.equal(crit.moraleDelta, 15);

  const ok = resolveStepUpSpeech({ ...baseCareer.player, stats: { ...baseCareer.player.stats, morale: 50 } }, 'Hullabaloo', 11);
  assert.equal(ok.statusGrant, 'rallied');
  assert.equal(ok.originBonus, 2);

  const fail = resolveStepUpSpeech(baseCareer.player, 'Hullabaloo', 1);
  assert.equal(fail.statusGrant, 'flat_speech');
  assert.equal(fail.moraleDelta, -5);
});

test('v0.2.1 all 5 Origin Traits, U19 age bias, Grafter immunity, Maverick loan bonus, and schema v2 backfill', () => {
  assert.equal(Object.keys(ORIGIN_TRAITS).length, 5);

  const base = createNewCareer('Origin Base', 'MID', 'arsnal', () => 0.5);
  const golden = createNewCareer('Golden', 'MID', 'arsnal', () => 0.5, 'academy_golden_boy');
  assert.equal(golden.player.approval, base.player.approval + 10);
  assert.equal(golden.player.stats.passing, base.player.stats.passing + 2);
  const goldenHard = golden.player.teammates!.find((t) => t.personality === 'HARD_LEADER')!;
  const baseHard = base.player.teammates!.find((t) => t.personality === 'HARD_LEADER')!;
  assert.ok(goldenHard.approval < baseHard.approval);

  const oldHead = createNewCareer('Old Head', 'MID', 'arsnal', () => 0.5, 'old_head');
  assert.equal(computeInitialSquadRespect(18, undefined), 42);
  assert.equal(computeInitialSquadRespect(18, 'old_head'), 52);
  assert.equal(oldHead.player.squadRespect, 52);
  assert.equal(oldHead.player.stats.pace, base.player.stats.pace - 1);

  const street = createNewCareer('Street', 'MID', 'arsnal', () => 0.5, 'street_cage_baller');
  assert.equal(street.player.stats.pace, base.player.stats.pace + 2);
  assert.equal(street.player.stats.shooting, base.player.stats.shooting + 2);

  // Grafter skips first heavy_legs of the week
  const grafter = createNewCareer('Grafter', 'MID', 'arsnal', () => 0.5, 'grafter');
  const g1 = performMorningTraining({ ...grafter, player: { ...grafter.player, trainStreak: 2 } }, () => 0.5);
  assert.equal(hasStatus(g1.save.player, 'heavy_legs'), false);
  assert.equal(g1.save.player.heavyLegsImmuneUsedWeek, grafter.player.week);
  const g2 = performMorningTraining({ ...g1.save, player: { ...g1.save.player, morningDone: false, trainStreak: 2 } }, () => 0.5);
  assert.equal(hasStatus(g2.save.player, 'heavy_legs'), true);

  // Silver-Tongued Maverick gets +2 bonus on buddy loans
  const mav = createNewCareer('Mav', 'MID', 'arsnal', () => 0.5, 'silver_tongued_maverick');
  const loanRes = askBuddyForLoan(mav, 40, 12);
  assert.equal(loanRes.ok, true);

  // Teammates cover all 5 personalities
  const personalities = new Set(buildClubTeammates('Kenji Sato', 18, 'grafter').map((t) => t.personality));
  assert.equal(personalities.size, 5);

  // migrateSave keeps schemaVersion 2 and backfills v0.2.1 defaults
  const rawV2Old = {
    ...base,
    clubStates: undefined,
    player: { ...base.player, squadRespect: undefined, teammates: undefined, originTraitId: undefined },
  };
  const healed = migrateSave(rawV2Old, ALL_CLUBS, base.league);
  assert.equal(healed.schemaVersion, 2);
  assert.ok(healed.clubStates && Object.keys(healed.clubStates).length === 20);
  assert.equal(typeof healed.player.squadRespect, 'number');
  assert.equal(healed.player.teammates?.length, 5);
});

test('v1.0.2 legacy engine: rank-gated isTitleDecider, straight red keeps yellows, and two-way traits', () => {
  // isTitleDecider gated on matchweek >= 16 && rank <= 4
  assert.equal(isTitleDeciderMatch('EPL', 20, 16), false);
  assert.equal(isTitleDeciderMatch('EPL', 20, 4), true);
  assert.equal(isTitleDeciderMatch('EPL', 10, 1), false);

  // Straight red preserves unrelated accumulated yellowCards
  const career = createNewCareer('CardKeep', 'DEF', 'arsnal', () => 0.5);
  const withYellow = applyDeltasToPlayer(career.player, { yellowCards: 1 });
  assert.equal(withYellow.yellowCards, 1);
  const fix = career.fixtures[0];
  const { save: afterStraightRed } = recordCompletedFixture(
    { ...career, player: withYellow },
    fix,
    0,
    1,
    false,
    0,
    0,
    5.0,
    0,
    null,
    () => 0.5,
    {},
    { gotRed: true },
  );
  assert.equal(afterStraightRed.player.yellowCards, 1);
  assert.equal(afterStraightRed.player.suspendedMatches, 1);

  // Two-way trait counterbalances
  let p = addTraitToPlayer(career.player, 'bottle_job').player;
  assert.equal(getActiveTraitModifier(p, 'shooting', { competition: 'UCL' }), -2);
  assert.equal(getActiveTraitModifier(p, 'passing', { competition: 'UCL' }), 1);
  assert.equal(getActiveTraitModifier(p, 'shooting', { competition: 'EPL', isTitleDecider: false }), 2);
  assert.equal(getActiveTraitModifier(p, 'form', { competition: 'EPL', isTitleDecider: false }), 1);

  p = addTraitToPlayer(career.player, 'cold_blooded').player;
  assert.equal(getActiveTraitModifier(p, 'shooting', { minute: 80 }), 2);
  assert.equal(getActiveTraitModifier(p, 'passing', { minute: 15 }), -1);
  assert.equal(getActiveTraitModifier(p, 'passing', { minute: 80 }), -1);

  p = addTraitToPlayer(career.player, 'glass_hamstring').player;
  assert.equal(getActiveTraitModifier(p, 'pace', { isComebackMatch: true }), 2);
  assert.equal(getActiveTraitModifier(p, 'passing', {}), 1);

  p = addTraitToPlayer(career.player, 'gutter_hook_runner').player;
  assert.equal(getActiveTraitModifier(p, 'pace', { isCounter: true }), 2);
  assert.equal(getActiveTraitModifier(p, 'passing', { isCounter: true }), -1);
  assert.equal(getActiveTraitModifier(p, 'shooting', { isLowBlock: true }), -1);

  p = addTraitToPlayer(career.player, 'menacing_aura').player;
  assert.equal(getActiveTraitModifier(p, 'morale', { isRefCheck: true }), 0); // +1 morale, -1 ref check
  assert.equal(getActiveTraitModifier(p, 'pace', { isYellowCheck: true }), -1);

  p = addTraitToPlayer(career.player, 'fusion_virtuoso').player;
  assert.equal(getActiveTraitModifier(p, 'passing', {}), 1);
  assert.equal(getActiveTraitModifier(p, 'shooting', { isDirectShot: true }), -1);

  p = addTraitToPlayer(career.player, 'karaoke_captain').player;
  assert.equal(getActiveTraitModifier(p, 'stamina', { isEarlyKickoff: true }), -1);

  p = addTraitToPlayer(career.player, 'garage_rock_cool').player;
  assert.equal(getActiveTraitModifier(p, 'pace', { isTrailing: true, isCoachInstruction: true }), -1);
});

test('unified bridge: displayLabels ban raw variable leaks across labels, expanded events, and news templates', () => {
  assert.equal(formatDisplayLabel('stats_ro'), 'Player Attributes');
  assert.equal(formatDisplayLabel('stat_pace'), 'Pace');
  assert.equal(formatDisplayLabel('staff_favor'), 'Manager Trust');
  assert.equal(formatDisplayLabel('match_sharpness'), 'Match Sharpness');
  assert.equal(formatDisplayLabel('locker_room_morale'), 'Squad Morale');
  assert.equal(formatDisplayLabel('injury_severity'), 'Injury Status');
  assert.equal(formatDisplayLabel('npc_rival_id'), 'Rival');

  // findRawVariableLeaks catches raw developer names
  assert.deepEqual(findRawVariableLeaks('Check stats_ro and staff_favor now'), ['stats_ro', 'staff_favor']);
  assert.equal(sanitizeUiText('Check stats_ro and staff_favor now'), 'Check Player Attributes and Manager Trust now');

  // Zero raw variable leaks in all 36 expanded events titles/descriptions/choice labels
  for (const ev of EXPANDED_GAME_EVENTS) {
    assert.deepEqual(findRawVariableLeaks(ev.title), [], `Leak in event title: ${ev.title}`);
    assert.deepEqual(findRawVariableLeaks(ev.description), [], `Leak in event desc: ${ev.description}`);
    for (const ch of ev.choices) {
      assert.deepEqual(findRawVariableLeaks(ch.label), [], `Leak in choice label: ${ch.label}`);
    }
  }
  assert.ok(EXPANDED_GAME_EVENTS.length >= 20, 'Expected expanded events pool loaded');

  // Zero raw snake_case leaks in NEWS_POOL templates (excluding {TOKEN} placeholders)
  for (const item of NEWS_POOL) {
    const stripped = item.template.replace(/\{[A-Z_]+\}/g, '');
    assert.deepEqual(findRawVariableLeaks(stripped), [], `Leak in news template ${item.id}: ${item.template}`);
  }
});

test('web-first core: all 20 clubs map cleanly and cross-system modifiers stack on Match Day D20s', () => {
  assert.equal(CLUB_OPTIONS.length, 20);
  const legacyIds = new Set(ALL_CLUBS.map((c) => c.id));
  for (const club of CLUB_OPTIONS) {
    assert.ok(legacyIds.has(club.id), `Invalid club ${club.id}`);
    assert.equal(mapClubV1IdToLegacy(club.id), club.id);
  }
  assert.equal(mapClubV1IdToLegacy('man_unite'), 'manchest_unite');

  const base = createNewCareer('Tower Kid', 'ST', 'arsnal', () => 0.5);
  let p = grantStatus(
    {
      ...base.player,
      heightCm: 194,
      weightKg: 86, // BMI 22.9 -> TARGET TOWER
      v1TraitIds: ['TR_CLUTCH'],
      v1AgentId: 'AGENT_CLOUT_CHASER',
      equippedItemId: 'vintage_boots',
      buddy: base.player.buddy ? { ...base.player.buddy, affinityScore: 80 } : null,
      hotStreak: 2,
      matchPrepTag: { label: 'Tempo Set', stat: 'passing', bonus: 2, createdDay: 0 },
    },
    'casino_hangover',
    1,
  );

  const matchMod = getTotalModifier(p, 'passing', {
    isMatch: true,
    isLinkUp: true,
    isDerby: true,
    playingThroughPain: true,
  });
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('MIDWEEK DRILL') && l.value === 2));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('HOT STREAK') && l.value === 1));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('VINTAGE BOOTS') && l.value === 1));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('BUDDY LINK') && l.value === 1));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('90TH-MIN MERCHANT') && l.value === 2));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('CASINO HANGOVER') && l.value === -2));
  assert.ok(matchMod.bonusLineItems.some((l) => l.label.includes('PLAYING HURT') && l.value === -2));

  // Verify injury persists across day rollover without clearing prematurely
  const injured = { ...base.player, injuryDays: 3 };
  const afterOneDay = normalizeInjuryState(injured, -1);
  assert.equal(afterOneDay.player.injuryDays, 2);
  assert.equal(afterOneDay.cleared, false);

  // Verify bench vs starter gating
  const club = getClubById(base.player.clubId);
  assert.equal(getSelectionInfo({ ...base.player, approval: 15, injuryDays: 0 }, club).status, 'reserve');
  assert.equal(getSelectionInfo({ ...base.player, approval: 85, injuryDays: 0 }, club).status, 'starter');

  // Verify Legacy Card summary
  const card = buildLegacyCardSummary({ ...base.player, goals: 40, assists: 20, appearances: 50, archetypeId: 'ST_POACHER' });
  assert.equal(card.grade, 'CULT HERO');
  assert.equal(card.archetypeLabel, 'Box Poacher');
  const legendCard = buildLegacyCardSummary({
    ...base.player,
    goals: 40,
    assists: 20,
    appearances: 50,
    trophies: [{ season: 1, id: 'epl', title: 'Premier League', detail: 'Season 1 Winner' }],
    archetypeId: 'ST_POACHER',
  });
  assert.equal(legendCard.grade, 'LEGEND');
});

test('web-first core: 3-stance pip training rolls over to integer stats, tracks Hot Streak, coasting, and Match Tags', () => {
  const base = createNewCareer('Poacher', 'ST', 'arsnal', () => 0.5);
  const startShoot = base.player.stats.shooting;
  const poacher = { ...base.player, archetypeId: 'ST_POACHER', pipProgress: { shooting: PIPS_PER_LEVEL - 1 } };
  const curriculum = getRoleTrainingCurriculum(poacher);
  assert.equal(curriculum.primaryStat, 'shooting');
  assert.equal(formatPipBar(3, 5), '■■■□□');

  // Safe Rep rolls over 5 pips into +1 integer stat
  const safe1 = executeStanceTraining(poacher, 'safe_rep', { rng: () => 0.5 });
  assert.equal(safe1.player.stats.shooting, startShoot + 1);
  assert.equal(safe1.player.pipProgress?.shooting, 0);
  assert.equal(safe1.stamp, 'STEADY');

  // Coasting penalty on 2nd consecutive Safe Rep
  const safe2 = executeStanceTraining(safe1.player, 'safe_rep', { rng: () => 0.5 });
  assert.ok(safe2.sharpnessDelta < 0);

  // Focus Drill success grants Match Tag + builds Hot Streak
  const focus1 = executeStanceTraining(poacher, 'focus_drill', { rng: () => 0.5, forcedRoll: 15 });
  assert.equal(focus1.stamp, 'NAILED');
  assert.ok(focus1.player.matchPrepTag && focus1.player.matchPrepTag.bonus >= 1);
  assert.equal(focus1.player.hotStreak, 1);

  // Second consecutive sharp session (Edge Duel crit) activates Hot Streak + Rival news headline
  const edge = executeStanceTraining(focus1.player, 'edge_duel', { rng: () => 0.5, forcedRoll: 20 });
  assert.equal(edge.stamp, 'NAILED');
  assert.ok((edge.player.hotStreak ?? 0) >= 2);
  assert.equal(hasStatus(edge.player, 'hot_streak'), true);
  assert.ok(Boolean(edge.newsHeadline));

  // Nat 1 on Edge Duel causes real 2-day injury strain
  const nat1 = executeStanceTraining(poacher, 'edge_duel', { rng: () => 0.1, forcedRoll: 1 });
  assert.equal(nat1.stamp, 'STRAINED');
  assert.equal(nat1.injuryAddedDays, 2);
  assert.equal(hasStatus(nat1.player, 'heavy_legs'), true);
});

test('web-first core: casino wagering respects U18 £0 floor, mutates cash, triggers -2 hangover & news headline', () => {
  const base = createNewCareer('High Roller', 'MID', 'arsnal', () => 0.5);
  const broke = { ...base.player, cash: 5 };
  const rejected = playCasinoWager(broke, 25, 'coin_flip', () => 0.5, 18);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.player.cash, 5);

  const flush = { ...base.player, cash: 60 };
  const win = playCasinoWager(flush, 20, 'coin_flip', () => 0.99, 18);
  assert.equal(win.ok, true);
  assert.equal(win.won, true);
  assert.ok(win.player.cash > flush.cash);

  const bust = playCasinoWager(flush, 40, 'accumulator', () => 0.01, 1);
  assert.equal(bust.ok, true);
  assert.equal(bust.won, false);
  assert.equal(bust.player.cash, 20);
  assert.equal(hasStatus(bust.player, 'casino_hangover'), true);
  assert.ok(Boolean(bust.headline));
});

test('master overhaul: Heat/Tilt pendulum transitions, roll modifiers, and Career Tags work cleanly', () => {
  const base = createNewCareer('Heat Kid', 'ST', 'manchest_unite', () => 0.5).player;
  assert.equal(getHeatZone(base.heat ?? 0), 'STEADY');

  const hot = applyHeatDelta(base, 72);
  assert.equal(getHeatZone(hot.player.heat ?? 0), 'BALLISTICO');
  assert.equal(hot.enteredBallistico, true);
  const ballMod = getHeatRollModifier(hot.player, { isMatch: true });
  assert.equal(ballMod.bonus, 1);

  const tilted = applyHeatDelta(base, -65);
  assert.equal(getHeatZone(tilted.player.heat ?? 0), 'ON_TILT');
  assert.equal(tilted.enteredTilt, true);
  const tiltPass = getHeatRollModifier(tilted.player, { isMatch: true });
  assert.equal(tiltPass.bonus, -1);

  const tagged = syncCareerTags({ ...hot.player, casinoTrips: 3, sharpSessionsTotal: 3 });
  assert.ok(tagged.careerTags?.includes('casino_rat'));
  assert.ok(tagged.careerTags?.includes('training_beast'));
  assert.ok(CAREER_TAG_DEFS.casino_rat.label.length > 0);
});

test('master overhaul: Fame tiers, Street Encounters, Casino Ambush shields, £500 Fixer, and Dirty Sponsor breach', () => {
  const base = createNewCareer('Fame Kid', 'MID', 'arsnal', () => 0.5).player;
  assert.equal(getFameTier(base.fame ?? 0), 'UNKNOWN');
  assert.equal(rollCityStreetEncounter(base, 'high_street', () => 0.01), null);

  const famous = applyFameDelta(base, 65);
  assert.equal(getFameTier(famous.fame ?? 0), 'NATIONAL_CIRCUS');
  const encounter = rollCityStreetEncounter(famous, 'high_street', () => 0.05);
  assert.ok(encounter && encounter.isAmbush);
  const heroRes = resolveStreetEncounterChoice(famous, encounter!, 'play_hero', () => 0.5);
  assert.equal(heroRes.passed, true);
  assert.ok(heroRes.stubAdded && heroRes.stubAdded.bonus > 0);
  assert.deepEqual(findRawVariableLeaks(heroRes.summary), []);

  // Casino paparazzi ambush fires at high fame, blocked by VIP Pass
  const ambushed = checkCasinoPaparazziAmbush(famous, () => 0.01);
  assert.equal(ambushed.ambushed, true);
  assert.ok(ambushed.player.scandalPending);
  assert.equal(hasStatus(ambushed.player, 'paparazzi_circus'), true);

  const vipProtected = checkCasinoPaparazziAmbush(
    { ...famous, inventory: ['vip_backroom_pass'] },
    () => 0.01,
  );
  assert.equal(vipProtected.ambushed, false);

  // £500 Tabloid Fixer wipes scandal & paparazzi status
  const tooPoor = hireTabloidFixer({ ...ambushed.player, cash: 100 });
  assert.equal(tooPoor.ok, false);
  const fixed = hireTabloidFixer({ ...ambushed.player, cash: TABLOID_FIXER_COST + 50 });
  assert.equal(fixed.ok, true);
  assert.equal(fixed.player.scandalPending, null);
  assert.equal(hasStatus(fixed.player, 'paparazzi_circus'), false);

  // Dirty Sponsor signs at high fame & breaches when scandal is pending
  const dirtyDeal = FAME_SPONSORS.find((d) => d.dirty)!;
  const signed = signSponsorDeal(famous, dirtyDeal.id);
  assert.equal(signed.ok, true);
  assert.equal(signed.player.activeSponsor?.id, dirtyDeal.id);
  const audited = auditActiveSponsor({
    ...signed.player,
    scandalPending: { headline: 'CAUGHT AT 2AM', dayIndex: 3, fineRisk: 100 },
  });
  assert.equal(audited.breached, true);
  assert.equal(audited.player.activeSponsor, null);
});

test('master overhaul: Match Ticket stubs stack into Match Day D20, Call Your Shot, Rush Back, Sunday Back Page, Grudges & Deadline Counter', () => {
  const career = createNewCareer('Ballistico Kid', 'ST', 'chelsee', () => 0.5);
  const trained = runRoleLockedTrainingBeat(career.player, 'edge_duel', { forcedRoll: 20, rng: () => 0.5 });
  assert.ok(trained.stubAdded && trained.stubAdded.bonus === 2);
  assert.ok((trained.player.matchTicketStubs ?? []).length >= 1);

  const baseMod = getTotalModifier(career.player, 'shooting', { isMatch: true }).totalMod;
  const stubMod = getTotalModifier(trained.player, 'shooting', { isMatch: true });
  assert.ok(stubMod.totalMod >= baseMod + 2);
  assert.ok(stubMod.bonusLineItems.some((item) => item.label.includes('TICKET')));

  // Call Your Shot variant & resolution
  const matchEvent = ALL_EVENTS.find((e) => e.subtype === 'match')!;
  const variant = buildCallYourShotVariant(matchEvent.choices[0], trained.player);
  assert.ok(variant.ballisticoChoice.dc >= 15 && variant.ballisticoChoice.dc <= 17);
  const critDice = resolveDiceRoll(trained.player, variant.ballisticoChoice, 20, { isMatch: true, isBallisticoShot: true });
  const impact = resolveCallYourShotImpact({
    player: trained.player,
    dice: critDice,
    outcome: variant.ballisticoChoice.outcomes[critDice.tier],
    isBallistico: true,
    isDerby: true,
  });
  assert.equal(impact.stampTone, 'gold');
  assert.ok(impact.heatDelta >= 25);

  // Touchline Cameo & Rush Back Early gamble
  const cameo = getTouchlineCameoConfig('sub', 0);
  assert.equal(cameo.isCameo, true);
  assert.equal(cameo.entryMinute, 75);
  const rushed = applyRushBackEarlyGamble({ ...trained.player, injuryDays: 2 }, true);
  assert.equal(hasStatus(rushed.player, 'glass_ankles'), true);
  assert.ok(rushed.player.careerTags?.includes('glass_ankles'));

  // Sunday Back Page & fixture rollover clears Match Ticket stubs
  const backPage = generateSundayBackPage({
    player: trained.player,
    homeCode: 'CHE',
    awayCode: 'ARS',
    homeGoals: 2,
    awayGoals: 1,
    won: true,
    drew: false,
    isDerby: true,
    playerGoals: 2,
    playerAssists: 0,
    playerRating: 8.8,
    playerPlayed: true,
    gotRed: false,
    ballisticoCallsLanded: 1,
    ballisticoCallsBottled: 0,
    stubsUsed: trained.player.matchTicketStubs ?? [],
    fameDelta: 10,
    heatDelta: 24,
    opponentName: 'Arsnal',
  });
  assert.equal(backPage.tone, 'gold');
  assert.deepEqual(findRawVariableLeaks(backPage.headline), []);
  assert.deepEqual(findRawVariableLeaks(backPage.prepVerdict), []);

  const completed = recordCompletedFixture(
    { ...career, player: trained.player },
    career.fixtures[0],
    2,
    1,
    true,
    2,
    0,
    8.8,
    5,
    null,
    () => 0.5,
    {},
    { heatDelta: 24, fameDelta: 10, sundayBackPage: backPage },
  );
  assert.equal((completed.save.player.matchTicketStubs ?? []).length, 0);
  assert.equal(completed.save.lastSundayBackPage?.headline, backPage.headline);

  // Stratified events trigger Running Grudge when due
  const grudgeSave = {
    ...career,
    player: {
      ...career.player,
      dayIndex: 10,
      activeGrudges: ensureRunningGrudge(career.player).map((g) => ({ ...g, nextTriggerDay: 5 })),
    },
  };
  const picked = pickStratifiedEvent(grudgeSave, EXPANDED_GAME_EVENTS, () => 0.99);
  assert.equal(picked.stratum, 'RUNNING_GRUDGE');
  assert.ok(picked.grudgeId);

  // Deadline Day counter-offer D20
  const baseOffer = {
    id: 'test_offer',
    kind: 'step_up' as const,
    clubId: 'manchest_shity',
    title: 'Manchest Shity',
    pitch: 'Big wages.',
    approvalDelta: 0,
    moraleDelta: 2,
    tag: 'STEP UP',
    wageOffer: 300,
  };
  const critCounter = resolveDeadlineCounterOffer(trained.player, baseOffer, 20);
  assert.equal(critCounter.tier, 'CRIT');
  assert.equal(critCounter.offer.wageOffer, 440);
  const flopCounter = resolveDeadlineCounterOffer(trained.player, baseOffer, 1);
  assert.equal(flopCounter.tier, 'COLLAPSED');
  assert.equal(flopCounter.offer.wageOffer, 245);

  // Old save migration initializes overhaul fields cleanly
  const oldSave = {
    ...career,
    player: {
      ...career.player,
      heat: undefined,
      fame: undefined,
      matchTicketStubs: undefined,
      activeGrudges: undefined,
    },
  };
  const migrated = migrateSave(oldSave, ALL_CLUBS, career.league);
  assert.equal(typeof migrated.player.heat, 'number');
  assert.equal(typeof migrated.player.fame, 'number');
  assert.ok(Array.isArray(migrated.player.matchTicketStubs));
  assert.ok(Array.isArray(migrated.player.activeGrudges));
});

test('v1.0.3 cleanup overhaul: GK role, 10 double-edged traits, 4 agents, 20 unified clubs, and live biometrics', () => {
  // Goalkeeper creation + GK archetypes/skills/training
  const gkCareer = createNewCareer('Ben Foster-Ish', 'GK', 'arsnal', () => 0.5);
  assert.equal(gkCareer.player.position, 'GK');
  const gkArchetypes = ARCHETYPES.filter((a) => a.pos === 'GK');
  assert.equal(gkArchetypes.length, 3);
  const gkSkills = SKILLS.filter((s) => s.pos === 'GK');
  assert.ok(gkSkills.length >= 4);
  const gkCurr = getRoleTrainingCurriculum({ ...gkCareer.player, archetypeId: 'GK_SHOTSTOPPER' });
  assert.equal(gkCurr.archetypeName, 'Cat-Reflex Stopper');

  // All 10 traits are genuinely double-edged & Glass Hamstring grants burst +2 on pace match rolls
  assert.equal(TRAITS.length, 10);
  for (const tr of TRAITS) {
    assert.ok(tr.buff.trim().length > 4, `Trait ${tr.id} missing buff`);
    assert.ok(tr.risk.trim().length > 4, `Trait ${tr.id} missing risk`);
    assert.deepEqual(findRawVariableLeaks(tr.buff), [], `Raw leak in ${tr.id} buff`);
    assert.deepEqual(findRawVariableLeaks(tr.risk), [], `Raw leak in ${tr.id} risk`);
  }
  const baseSt = createNewCareer('Sprinter', 'ST', 'chelsee', () => 0.5).player;
  const basePace = getTotalModifier(baseSt, 'pace', { isMatch: true }).totalMod;
  const hammyPace = getTotalModifier(
    { ...baseSt, v1TraitIds: ['TR_GLASS_HAMSTRING'] },
    'pace',
    { isMatch: true },
  ).totalMod;
  assert.equal(hammyPace, basePace + 2);

  // All 4 agents including Family Rep
  assert.equal(AGENTS.length, 4);
  assert.ok(AGENTS.some((a) => a.id === 'AGENT_FAMILY_REP'));

  // Unified clubs.json has 20 clubs with weeklyWage & tier
  assert.equal(CLUB_OPTIONS.length, 20);
  for (const c of CLUB_OPTIONS) {
    assert.ok(c.weeklyWage >= 140, `Club ${c.id} missing weeklyWage`);
    assert.ok(c.tier.trim().length > 0, `Club ${c.id} invalid tier`);
  }

  // Biometrics span 162-203 cm / 56-102 kg with real trade-offs
  const agile = getBiometricProfile(166, 61);
  const tower = getBiometricProfile(198, 92);
  assert.equal(agile.buildLabel, 'Pocket Rocket');
  assert.equal(tower.buildLabel, 'Towering Target');
  assert.ok((agile.statDeltas.pace ?? 0) > (tower.statDeltas.pace ?? 0));
  assert.ok(tower.aerialMod > agile.aerialMod);
});

test('v1.0.4 compass: 5-week rolling strip, Gaffer noticeboard auto-rotation, 5-rung ladder, and drama sticky', () => {
  const career = createNewCareer('Jamie Tartt-Ish', 'ST', 'arsnal', () => 0.5);

  const strip = buildRollingMonthStrip(career, ALL_CLUBS);
  assert.equal(strip.length, 5);
  assert.equal(strip.filter((s) => s.status === 'NOW').length, 1);

  const initialMission = career.player.noticeboardMission ?? generateNoticeboardMission(career, ALL_CLUBS, () => 0.1);
  assert.equal(initialMission.status, 'ACTIVE');
  const goalMission = {
    ...initialMission,
    id: 'nb_test_goals',
    metric: 'GOALS' as const,
    target: 2,
    progress: 1,
    deadlineWeek: career.player.week + 2,
  };
  const completedEval = evaluateNoticeboardProgress(
    { ...career, player: { ...career.player, noticeboardMission: goalMission } },
    ALL_CLUBS,
    { goalsScored: 1 },
    () => 0.4,
  );
  assert.equal(completedEval.rotated, true);
  assert.ok(completedEval.updateNote?.includes('CLEARED'));
  assert.ok(completedEval.player.cash > career.player.cash);
  assert.ok(completedEval.player.noticeboardMission && completedEval.player.noticeboardMission.id !== goalMission.id);

  const expiringMission = {
    ...goalMission,
    id: 'nb_test_fail',
    progress: 0,
    deadlineWeek: career.player.week - 1,
  };
  const failedEval = evaluateNoticeboardProgress(
    { ...career, player: { ...career.player, noticeboardMission: expiringMission } },
    ALL_CLUBS,
    { goalsScored: 0 },
    () => 0.6,
  );
  assert.equal(failedEval.rotated, true);
  assert.ok(failedEval.updateNote?.includes('MISSED'));
  assert.ok(failedEval.player.gafferTrust < career.player.gafferTrust);

  const rung1 = evaluateCareerLadder({ ...career.player, appearances: 0, gafferTrust: 40, approval: 40 });
  assert.equal(rung1.rung, 1);
  assert.equal(rung1.nextRequirements.length, 2);

  const cultPlayer = {
    ...career.player,
    gafferTrust: 78,
    approval: 78,
    fame: 42,
    appearances: 10,
    goals: 7,
    assists: 3,
    cultHeroPoints: 35,
  };
  const rung4 = evaluateCareerLadder(cultPlayer);
  assert.equal(rung4.rung, 4);
  assert.equal(rung4.unlockedChant, true);

  const superstarPlayer = {
    ...cultPlayer,
    appearances: 16,
    ratedApps: 16,
    ratingSum: 120,
    fame: 72,
    goals: 14,
  };
  const rung5 = evaluateCareerLadder(superstarPlayer);
  assert.equal(rung5.rung, 5);
  assert.equal(rung5.nextTitle, null);

  const finePlayer = issueDressingRoomFine(career.player, 'Phone rang in video session', 100, 1);
  const sticky = getPinnedDramaSticky({ ...career, player: finePlayer }, ALL_CLUBS);
  assert.ok(sticky !== null);
  assert.ok(sticky!.label.length > 0);
  assert.ok(sticky!.text.includes('£100') || sticky!.text.toLowerCase().includes('fine'));
});

test('v1.0.4 living city culture: Barber (clean & Nat 1 cursed trim), Pub (fame split), Boot Room studs, Podcast, and 3-round Casino', () => {
  const career = createNewCareer('Culture Kid', 'MID', 'chelsee', () => 0.5);
  const club = getClubById(career.player.clubId);
  const richPlayer = { ...career.player, age: 19, cash: 500 };

  const freshCut = visitBackStreetBarber(richPlayer, 'SAFE_TRIM', () => 0.75);
  assert.equal(freshCut.ok, true);
  assert.equal(freshCut.isCursedTrim, undefined);
  assert.ok(freshCut.player.matchTicketStubs?.some((s) => s.label === 'CAMERA APPEAL'));

  const cursedCut = visitBackStreetBarber(richPlayer, 'SAFE_TRIM', () => 0.0);
  assert.equal(cursedCut.ok, true);
  assert.equal(cursedCut.isCursedTrim, true);
  assert.ok((cursedCut.player.activeFines ?? []).some((f) => f.amount === 100));

  const lowFamePub = visitTerracePub({ ...richPlayer, fame: 18 }, club, () => 0.5);
  assert.equal(lowFamePub.ok, true);
  assert.ok(lowFamePub.player.matchTicketStubs?.some((s) => s.label === 'SCOUTED WEAKNESS'));
  const highFamePub = visitTerracePub({ ...richPlayer, fame: 65 }, club, () => 0.1);
  assert.equal(highFamePub.ok, true);
  assert.ok(highFamePub.player.scandalPending !== null);

  const longStudsRes = visitKitManBootRoom(richPlayer, club, 'LONG_STUDS');
  assert.equal(longStudsRes.ok, true);
  assert.equal(longStudsRes.player.studSetup, 'LONG_STUDS');
  const wetStandard = getTotalModifier({ ...richPlayer, studSetup: 'STANDARD' }, 'passing', { isMatch: true, weather: 'HEAVY' });
  const wetLong = getTotalModifier(longStudsRes.player, 'passing', { isMatch: true, weather: 'HEAVY' });
  assert.ok(wetLong.totalMod > wetStandard.totalMod, 'LONG_STUDS should offset heavy-rain passing penalty');

  const bladesRes = visitKitManBootRoom(richPlayer, club, 'BLADES');
  const dryStandard = getTotalModifier({ ...richPlayer, studSetup: 'STANDARD' }, 'pace', { isMatch: true, weather: 'DRY' });
  const dryBlades = getTotalModifier(bladesRes.player, 'pace', { isMatch: true, weather: 'DRY' });
  assert.equal(dryBlades.totalMod, dryStandard.totalMod + 1);

  const pod = recordFanPodcast(richPlayer, 'ROAST_RIVAL', () => 0.8);
  assert.equal(pod.ok, true);
  assert.ok((pod.player.fame ?? 0) > (richPlayer.fame ?? 0));

  const started = startPushYourLuckGame(richPlayer, 100);
  assert.equal(started.ok, true);
  assert.ok(started.game !== null);
  const r1 = playPushYourLuckStep(started.game!, 'HIGH', () => 0.85);
  assert.equal(r1.wonRound, true);
  assert.equal(r1.game.status, 'ACTIVE');
  assert.equal(r1.game.pot, 200);
  const settledWin = settlePushYourLuck(started.player, r1.game, () => 0.99);
  assert.equal(settledWin.caughtByPaps, false);
  assert.equal(settledWin.player.cash, richPlayer.cash + 100);

  const busted = playPushYourLuckStep(started.game!, 'HIGH', () => 0.0);
  assert.equal(busted.wonRound, false);
  assert.equal(busted.game.status, 'BUSTED');
  const settledBust = settlePushYourLuck(started.player, busted.game, () => 0.99);
  assert.equal(settledBust.player.cash, richPlayer.cash - 100);
});

test('v1.0.4 pager, scrapbook, terrace chant, dressing-room fines, tunnel mic, and zero-neon hygiene', () => {
  const career = createNewCareer('Scrapbook Star', 'ST', 'livepool', () => 0.5);
  const club = getClubById(career.player.clubId);

  const welcome = createWelcomePagerMessage(career.player, club);
  let p = { ...career.player, pagerInbox: [welcome] };
  assert.equal(getUnreadPagerCount(p), 1);
  const replied = replyToPagerMessage(p, welcome.id, 'HUMBLE');
  assert.equal(getUnreadPagerCount(replied.player), 0);
  assert.ok(replied.outcomeText.length > 5);

  const reactive = generatePagerMessage(career, ALL_CLUBS, 'POST_MATCH_STAR', () => 0.2);
  assert.ok(reactive.body.length > 10);

  let cuttingPlayer = replied.player;
  for (let w = 1; w <= 15; w++) {
    cuttingPlayer = archiveTabloidCutting(
      cuttingPlayer,
      {
        headline: `HEADLINE ${w}`,
        subhead: 'Subhead',
        kicker: 'BACK PAGE',
        scoreline: '2-1',
        rating: 8.1,
        prepVerdict: 'Sharp',
        managerQuote: 'Top shift.',
        rivalQuote: 'Fluke.',
        tone: 'gold',
        stubsUsed: [],
        fameDelta: 4,
        heatDelta: 5,
      },
      1,
      w,
    );
  }
  assert.equal(cuttingPlayer.scrapbookCuttings?.length, 12);

  const chantUnlock = maybeUnlockTerraceChant(
    { ...cuttingPlayer, gafferTrust: 80, approval: 80, fame: 48, appearances: 10, goals: 8, cultHeroPoints: 40 },
    club,
    { ladderRung: 4 },
  );
  assert.equal(chantUnlock.unlockedNow, true);
  assert.equal(chantUnlock.player.terraceChant?.lines.length, 4);

  const withFine = issueDressingRoomFine({ ...cuttingPlayer, cash: 250 }, 'Late to team bus', 75, 4);
  const fineId = withFine.activeFines![0].id;
  const paid = resolveDressingRoomFine(withFine, fineId, 'PAY');
  assert.equal(paid.player.cash, 175);
  assert.equal(paid.player.activeFines![0].status, 'PAID');
  const refused = resolveDressingRoomFine(withFine, fineId, 'REFUSE');
  assert.equal(refused.player.activeFines![0].status, 'REFUSED');
  assert.ok(refused.player.teamCohesion < withFine.teamCohesion);

  const honors = getScrapbookHonors({ ...career, player: chantUnlock.player });
  assert.equal(honors.hasChant, true);
  assert.equal(honors.cuttingsCount, 12);

  const micCheeky = resolveTunnelMicChoice({
    tone: 'CHEEKY',
    opponentName: 'Manchest Unite',
    won: true,
    drew: false,
    playerGoals: 2,
    isDerby: true,
  });
  assert.ok(micCheeky.fameDelta > 0);
  assert.ok(micCheeky.quote.length > 10);

  const legacyRaw = {
    ...career,
    player: {
      ...career.player,
      studSetup: undefined,
      pagerInbox: undefined,
      scrapbookCuttings: undefined,
      activeFines: undefined,
      cultHeroPoints: undefined,
    },
  };
  const migrated = migrateSave(legacyRaw, ALL_CLUBS, career.league);
  assert.equal(migrated.player.studSetup, 'STANDARD');
  assert.ok(Array.isArray(migrated.player.pagerInbox));
  assert.ok(Array.isArray(migrated.player.scrapbookCuttings));
  assert.ok(Array.isArray(migrated.player.activeFines));

  const filesToCheck = [
    'src/index.css',
    'src/components/hub/CompassStrip.tsx',
    'src/components/hub/PagerDrawer.tsx',
    'src/components/ScrapbookModal.tsx',
    'src/components/city/CultureSpotsPanel.tsx',
    'src/components/city/PushYourLuckCasino.tsx',
    'src/components/match/TunnelScreen.tsx',
    'src/components/match/TeletextTicker.tsx',
    'src/components/match/TunnelMic.tsx',
  ];
  const forbiddenNeon = /#d4ff|#ffb800|lime-|yellow-400/i;
  for (const rel of filesToCheck) {
    const content = fs.readFileSync(rel, 'utf8');
    assert.equal(forbiddenNeon.test(content), false, `Forbidden neon accent detected in ${rel}`);
  }
});

test('CRT Bloom option defaults true, persists independently, and CSS enforces Bloom OFF flat ink', async () => {
  const { DEFAULT_OPTIONS, loadOptionsFromStorage, saveOptionsToStorage } = await import('./engine');
  assert.equal(DEFAULT_OPTIONS.crtBloom, true);

  const mem = new Map<string, string>();
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
  };
  try {
    assert.equal(loadOptionsFromStorage().crtBloom, true);
    saveOptionsToStorage({ ...DEFAULT_OPTIONS, crtMode: 'late-night', crtBloom: false });
    const loadedOff = loadOptionsFromStorage();
    assert.equal(loadedOff.crtMode, 'late-night');
    assert.equal(loadedOff.crtBloom, false);

    // Legacy saved options lacking crtBloom default cleanly to true
    mem.set('project_ballistico_options_v1', JSON.stringify({ matchSpeed: 2, crtMode: 'light' }));
    assert.equal(loadOptionsFromStorage().crtBloom, true);
  } finally {
    if (origLS === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
    else (globalThis as { localStorage?: Storage }).localStorage = origLS;
  }

  const css = fs.readFileSync('src/index.css', 'utf8');
  assert.match(css, /\[data-crt="late-night"\]\[data-crt-bloom="on"\] \.crt-surface/);
  assert.match(css, /\[data-crt="late-night"\]\[data-crt-bloom="on"\] \.crt-bloom-chalk svg/);
  assert.match(css, /\[data-crt-bloom="off"\] \.crt-screen-bloom/);
  assert.match(css, /\[data-crt-bloom="off"\] \.crt-bloom-chalk svg/);
  assert.equal(/ball-doodle-/.test(css), false, 'Unused ball-doodle CSS should be purged');
});
