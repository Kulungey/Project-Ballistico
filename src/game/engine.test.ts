import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  ALL_CLUBS,
  ALL_EVENTS,
  ALL_ITEMS,
  GOAL_BONUS_AMOUNT,
  NEWS_FEED_SIZE,
  NEWS_HISTORY_DAYS,
  NEWS_POOL,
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
import { generateSeasonFixtures, getDerbyInfo, getEuropeanCompetition, getWeatherPassingDC } from './fixtures';

test('clubs.json contains 10 parody clubs with required fields', () => {
  assert.equal(ALL_CLUBS.length, 10);
  const names = ALL_CLUBS.map((c) => c.name);
  assert.ok(names.includes('Redchester Utd'));
  assert.ok(names.includes('Skychester City'));
  assert.ok(names.includes('Mersey Red'));
  assert.ok(names.includes('Northam'));
  assert.ok(names.includes('Westbridge'));
});

test('events.json covers all in-pitch, off-pitch, and goofy subtypes', () => {
  const subtypes = new Set(ALL_EVENTS.map((e) => e.subtype));
  for (const expected of ['pre_match', 'match', 'post_match', 'home', 'party', 'explore', 'goofy']) {
    assert.ok(subtypes.has(expected as never), `Missing event subtype: ${expected}`);
  }
  assert.ok(ALL_EVENTS.some((e) => e.id === 'goofy_underwear_heist'));
});

test('UEFA + EPL fixture rules: UCL plays Wed, UEL plays Thu and obeys No-Saturday EPL rule', () => {
  // Manchest Shity rep 94 -> UCL (Wed)
  const uclClub = getClubById('manchest_shity');
  assert.equal(getEuropeanCompetition(uclClub), 'UCL');
  const uclFixtures = generateSeasonFixtures(uclClub.id, ALL_CLUBS, () => 0.5);
  const uclGames = uclFixtures.filter((f) => f.competition === 'UCL');
  assert.equal(uclGames.length, 6);
  for (const g of uclGames) {
    assert.equal(g.dayOfWeek, 'Wed');
  }

  // Chelsee rep 87 -> UEL (Thu) + MUST NOT play EPL on Saturday same week!
  const uelClub = getClubById('chelsee');
  assert.equal(getEuropeanCompetition(uelClub), 'UEL');
  const uelFixtures = generateSeasonFixtures(uelClub.id, ALL_CLUBS, () => 0.5);
  const uelGames = uelFixtures.filter((f) => f.competition === 'UEL');
  assert.equal(uelGames.length, 6);
  for (const g of uelGames) {
    assert.equal(g.dayOfWeek, 'Thu');
    const sameWeekEpl = uelFixtures.find((f) => f.competition === 'EPL' && f.matchweek === g.matchweek);
    assert.ok(sameWeekEpl);
    assert.ok(sameWeekEpl.dayOfWeek === 'Sun' || sameWeekEpl.dayOfWeek === 'Mon');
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
  const career = createNewCareer('Vet', 'ST', 'west_ham', () => 0.5);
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

test('every EPL fixture stays at least 2 days away from any European fixture and has a restRuleTag', () => {
  for (const clubId of ['manchest_shity', 'chelsee', 'livepool', 'arsnal', 'west_ham']) {
    const fixtures = generateSeasonFixtures(clubId, ALL_CLUBS, () => 0.5);
    const euroFixtures = fixtures.filter((f) => f.competition === 'UCL' || f.competition === 'UEL');
    const eplFixtures = fixtures.filter((f) => f.competition === 'EPL');

    for (const f of fixtures) {
      assert.ok(f.restRuleTag && f.restRuleTag.trim().length > 0, `Missing restRuleTag on ${f.id}`);
    }

    for (const epl of eplFixtures) {
      for (const euro of euroFixtures) {
        const diff = Math.abs(epl.dayIndex - euro.dayIndex);
        assert.ok(
          diff >= 2,
          `${clubId}: EPL ${epl.id} (day ${epl.dayIndex}, ${epl.dayOfWeek}) too close to ${euro.competition} ${euro.id} (day ${euro.dayIndex}, ${euro.dayOfWeek})`,
        );
      }
    }
  }
});

test('match events contain no hardcoded minute claims and JSON data matches Godot copies', () => {
  assert.equal(ALL_EVENTS.length, 72);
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

  for (const file of ['clubs.json', 'events.json', 'items.json']) {
    const webJson = fs.readFileSync(`src/data/${file}`, 'utf8');
    const godotJson = fs.readFileSync(`godot/data/${file}`, 'utf8');
    assert.equal(godotJson, webJson, `godot/data/${file} must stay in sync with src/data/${file}`);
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

test('scholar payslip deductions, -50 overdraft floor, and shop/equipped item modifiers work', () => {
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

  // Overdraft floor stops spending beyond -£50
  assert.equal(ALL_ITEMS.length, 8);
  const broke = { ...career, player: { ...career.player, cash: OVERDRAFT_FLOOR + 5 } };
  const blocked = purchaseOrEquipItem(broke, 'vintage_boots');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.save.player.cash, OVERDRAFT_FLOOR + 5);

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

