/**
 * Moteur de règles complet pour Gare & Quai.
 * Gère les modes Solo (2 quais jumelés) et Coopératif (2 à 4 chefs de quai),
 * les objectifs progressifs (jalons), les événements aléatoires (crises & dilemmes),
 * la Correspondance Express (Skedaddle coopératif), les jetons d'Entraide et l'historique Undo.
 */

import {
  TICKET_COLORS,
  REGULAR_TYPES,
  DESTINATIONS,
  DEST_BY_ID,
  SERVICE_BY_ID,
  EVENTS,
  EVENT_BY_ID,
  COLOR_BY_ID,
  TYPE_BY_ID,
  PLATFORM_CAPACITY_DEFAULT,
  HALL_SIZE_DEFAULT,
  EMPTY_PLATFORM_BONUS,
  SKEDADDLE_POINTS,
  SENIORS_PER_TOKEN,
} from './constants.js';

let uidCounter = 1;
function nextUid(prefix = 'c') {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cloneForUndo(state) {
  const { undoStack, ...rest } = state;
  return JSON.parse(JSON.stringify(rest));
}

function pushUndo(state) {
  const snap = cloneForUndo(state);
  state.undoStack = [...(state.undoStack || []).slice(-7), snap];
}

function addLog(state, text, tone = 'info') {
  state.log.unshift({
    id: nextUid('log'),
    turn: state.turn,
    text,
    tone,
  });
  if (state.log.length > 40) state.log.length = 40;
}

function buildPassengerDeck(playerCount, deckAdjust = 0) {
  const copiesPerPair = playerCount <= 2 ? 3 : 4;
  const cards = [];

  for (const color of TICKET_COLORS) {
    for (const type of REGULAR_TYPES) {
      for (let k = 0; k < copiesPerPair; k += 1) {
        cards.push({ id: nextUid('p'), color: color.id, type: type.id });
      }
    }
    const seniorCopies = playerCount >= 4 ? 3 : 2;
    for (let s = 0; s < seniorCopies; s += 1) {
      cards.push({ id: nextUid('p'), color: color.id, type: 'senior' });
    }
  }

  // Ajustement scénarios longs (ajoute un assortiment équilibré)
  if (deckAdjust > 0) {
    const extraColors = shuffle(TICKET_COLORS);
    const extraTypes = shuffle(REGULAR_TYPES);
    for (let i = 0; i < deckAdjust; i += 1) {
      const c = extraColors[i % extraColors.length];
      const t = extraTypes[i % extraTypes.length];
      cards.push({ id: nextUid('p'), color: c.id, type: t.id });
    }
  }

  return shuffle(cards);
}

function drawInitialHall(deck) {
  let attempts = 0;
  while (attempts < 12) {
    const hall = deck.slice(0, HALL_SIZE_DEFAULT);
    const colors = new Set(hall.map((c) => c.color));
    if (colors.size >= 2) {
      deck.splice(0, HALL_SIZE_DEFAULT);
      return hall;
    }
    const reshuffled = shuffle(deck);
    deck.splice(0, deck.length, ...reshuffled);
    attempts += 1;
  }
  return deck.splice(0, HALL_SIZE_DEFAULT);
}

export function createNewGame({ mode = 'solo', serviceId = 'service_1', playersConfig = null }) {
  const service = SERVICE_BY_ID[serviceId] || SERVICE_BY_ID.service_1;

  let players;
  if (mode === 'solo') {
    const soloRoles = playersConfig && playersConfig.length === 2
      ? playersConfig
      : [
          { name: 'Quai Nord', roleId: 'regulateur' },
          { name: 'Quai Sud', roleId: 'chef_bord' },
        ];
    players = soloRoles.map((p, idx) => ({
      id: `p_${idx}`,
      name: p.name || (idx === 0 ? 'Quai Nord' : 'Quai Sud'),
      roleId: p.roleId || 'regulateur',
      cards: [],
      regulatorCharged: p.roleId === 'regulateur',
    }));
  } else {
    const list = playersConfig && playersConfig.length >= 2
      ? playersConfig
      : [
          { name: 'Chef Quai 1', roleId: 'regulateur' },
          { name: 'Chef Quai 2', roleId: 'chef_bord' },
        ];
    players = list.map((p, idx) => ({
      id: `p_${idx}`,
      name: p.name?.trim() || `Chef Quai ${idx + 1}`,
      roleId: p.roleId || 'regulateur',
      cards: [],
      regulatorCharged: p.roleId === 'regulateur',
    }));
  }

  const deck = buildPassengerDeck(players.length, service.deckAdjust);
  const hall = drawInitialHall(deck);

  const stockBoost = players.length >= 4 ? 2 : players.length === 3 ? 1 : 0;
  const destinationStock = {};
  for (const d of DESTINATIONS) {
    destinationStock[d.id] = d.baseStock + stockBoost;
  }

  const state = {
    status: 'playing', // 'playing' | 'won' | 'lost'
    lossReason: null,
    victoryAchieved: false,
    earlyWinDismissed: false,
    mode,
    serviceId: service.id,
    turn: 1,
    activePlayerIndex: 0,
    players,
    deck,
    hall,
    discard: [],
    destinationStock,
    dispatchedTrains: [],
    activeCrises: [],
    usedEventIds: [],
    pendingDilemma: null,
    pendingCrisisNotice: null,
    pendingSkedaddle: null,
    turnsUntilEvent: service.eventInterval,
    score: 0,
    scoreBreakdown: {
      trains: 0,
      seniors: 0,
      skedaddles: 0,
      events: 0,
      milestones: 0,
      emptyBonus: 0,
      angryPenalty: 0,
    },
    angryCount: 0,
    coopTokens: service.startingTokens,
    buffetSeniors: [],
    seniorTokenProgress: 0,
    finalRound: false,
    finalRoundRemainingTurns: 0,
    stats: {
      trainsDispatched: 0,
      trains4Plus: 0,
      trains5Plus: 0,
      expressDispatched: 0,
      crisesResolved: 0,
      skedaddles: 0,
      destinationsUsed: [],
    },
    milestonesDone: [],
    lastToast: null,
    log: [],
    undoStack: [],
  };

  addLog(
    state,
    `Ouverture du Service ${service.number} — ${service.name} (${mode === 'solo' ? 'Mode Solo' : `Coop ${players.length} joueurs`}).`,
    'system'
  );

  // Aléa de départ pour les scénarios avancés (Services 4 & 5)
  if (service.startCrisis) {
    activateCrisisById(state, service.startCrisis, true);
  }

  return state;
}

// --- Helpers d'état actif (modificateurs de crises) ---

export function hasActiveModifier(state, modifier) {
  return state.activeCrises.some((c) => c.activeModifier === modifier);
}

export function getHallTargetSize(state) {
  return hasActiveModifier(state, 'hall_size_4') ? 4 : HALL_SIZE_DEFAULT;
}

export function getPlatformCapacity(state) {
  return hasActiveModifier(state, 'platform_cap_8') ? 8 : PLATFORM_CAPACITY_DEFAULT;
}

export function getLockedColor(state) {
  const c = state.activeCrises.find((cr) => cr.activeModifier === 'lock_color');
  return c ? c.lockedColor : null;
}

export function isSkedaddleBlocked(state) {
  return hasActiveModifier(state, 'no_skedaddle');
}

export function getMinGroupForDestination(state, destId, player) {
  const dest = DEST_BY_ID[destId];
  if (!dest) return 99;
  if (destId === 'alpin' && hasActiveModifier(state, 'alpin_min_3')) {
    return 3;
  }
  if (destId === 'express' && player?.roleId === 'aiguilleur') {
    return 2;
  }
  return dest.minGroup;
}

export function getDispatchPreview(state, destId, playerIndex = state.activePlayerIndex) {
  const dest = DEST_BY_ID[destId];
  const player = state.players[playerIndex];
  if (!dest || !player) return { canDispatch: false, reason: 'Invalide', count: 0, points: 0, cardIds: [] };

  if ((state.destinationStock[destId] || 0) <= 0) {
    return { canDispatch: false, reason: 'Plus de rames disponibles', count: 0, points: 0, cardIds: [] };
  }

  const minGroup = getMinGroupForDestination(state, destId, player);

  if (dest.kind === 'type') {
    const matching = player.cards.filter((c) => c.type === dest.passengerType);
    if (matching.length < minGroup) {
      return {
        canDispatch: false,
        reason: `Besoin de ${minGroup}+ ${TYPE_BY_ID[dest.passengerType].plural}`,
        count: matching.length,
        points: 0,
        cardIds: [],
      };
    }
    const capped = Math.min(matching.length, 7);
    const points = dest.scoring[capped] || dest.scoring[7];
    return {
      canDispatch: true,
      count: matching.length,
      points,
      cardIds: matching.map((c) => c.id),
      minGroup,
    };
  }

  // Express (couleurs distinctes) — pré-sélection intelligente : privilégier les types les moins nombreux
  const typeCounts = {};
  for (const card of player.cards) {
    typeCounts[card.type] = (typeCounts[card.type] || 0) + 1;
  }
  const byColor = new Map();
  for (const card of player.cards) {
    const existing = byColor.get(card.color);
    if (!existing || typeCounts[card.type] < typeCounts[existing.type]) {
      byColor.set(card.color, card);
    }
  }
  const distinctCards = Array.from(byColor.values());
  if (distinctCards.length < minGroup) {
    return {
      canDispatch: false,
      reason: `Besoin de ${minGroup}+ couleurs différentes`,
      count: distinctCards.length,
      points: 0,
      cardIds: [],
    };
  }
  const count = Math.min(distinctCards.length, 5);
  const basePoints = dest.scoring[count] || 0;
  const roleBonus = player.roleId === 'aiguilleur' ? 3 : 0;
  return {
    canDispatch: true,
    count,
    points: basePoints + roleBonus,
    roleBonus,
    cardIds: distinctCards.slice(0, 5).map((c) => c.id),
    minGroup,
  };
}

export function getPickUpPreview(state, colorId, playerIndex = state.activePlayerIndex) {
  const player = state.players[playerIndex];
  if (state.finalRound) {
    return { canPickUp: false, reason: 'Dernier tour : expédiez un train ou passez.' };
  }
  if (getLockedColor(state) === colorId) {
    return { canPickUp: false, reason: 'Couleur bloquée par un Bagage Oublié !' };
  }
  const matching = state.hall.filter((c) => c.color === colorId);
  if (matching.length === 0) {
    return { canPickUp: false, reason: 'Aucun voyageur de cette couleur.' };
  }
  const seniors = matching.filter((c) => c.type === 'senior');
  const regulars = matching.filter((c) => c.type !== 'senior');
  const cap = getPlatformCapacity(state);
  const freeSlots = Math.max(0, cap - player.cards.length);

  if (regulars.length > freeSlots) {
    return {
      canPickUp: false,
      reason: `Quai trop plein (${regulars.length} requis, ${freeSlots} libre${freeSlots > 1 ? 's' : ''})`,
      regularsCount: regulars.length,
      seniorsCount: seniors.length,
    };
  }
  return {
    canPickUp: true,
    regularsCount: regulars.length,
    seniorsCount: seniors.length,
    totalCount: matching.length,
  };
}

// --- Actions principales ---

export function pickUpColor(state, colorId) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action impossible pour le moment.' };
  }
  const preview = getPickUpPreview(state, colorId);
  if (!preview.canPickUp) {
    return { ok: false, message: preview.reason };
  }

  pushUndo(state);
  const player = state.players[state.activePlayerIndex];
  const colorObj = COLOR_BY_ID[colorId];
  const taken = state.hall.filter((c) => c.color === colorId);
  state.hall = state.hall.filter((c) => c.color !== colorId);

  const seniors = taken.filter((c) => c.type === 'senior');
  const regulars = taken.filter((c) => c.type !== 'senior');

  let seniorPts = 0;
  let tokensEarned = 0;
  let resolvedCrisisNames = [];

  for (const sCard of seniors) {
    state.buffetSeniors.push(sCard);
    const pts = player.roleId === 'accueil' ? 2 : 1;
    const prog = player.roleId === 'accueil' ? 2 : 1;
    seniorPts += pts;
    state.score += pts;
    state.scoreBreakdown.seniors += pts;
    state.seniorTokenProgress += prog;
    while (state.seniorTokenProgress >= SENIORS_PER_TOKEN) {
      state.seniorTokenProgress -= SENIORS_PER_TOKEN;
      state.coopTokens += 1;
      tokensEarned += 1;
    }
  }

  if (seniors.length > 0) {
    resolvedCrisisNames = checkCrisisResolution(state, { pickedSenior: true });
  }

  for (const rCard of regulars) {
    player.cards.push(rCard);
  }

  // Recompléter le Hall
  const targetHall = getHallTargetSize(state);
  let deckExhausted = false;
  while (state.hall.length < targetHall) {
    if (state.deck.length === 0) {
      deckExhausted = true;
      break;
    }
    state.hall.push(state.deck.shift());
  }

  const parts = [];
  if (regulars.length > 0) parts.push(`${regulars.length} ${colorObj.name}`);
  if (seniors.length > 0) parts.push(`${seniors.length} Senior${seniors.length > 1 ? 's' : ''} au Buffet (+${seniorPts} pts)`);
  addLog(state, `${player.name} accueille ${parts.join(' et ')}.`, 'action');
  if (tokensEarned > 0) {
    addLog(state, `Buffet animé : +${tokensEarned} Jeton Entraide ⚡ gagné !`, 'good');
  }

  evaluateMilestones(state);

  if (deckExhausted) {
    triggerFinalRound(state, 'La pioche Voyageurs est épuisée ! Dernier départ pour chaque quai.');
  }

  advanceTurnAfterAction(state);

  return {
    ok: true,
    sound: seniors.length > 0 ? 'seniorBell' : 'cardPick',
    message: resolvedCrisisNames.length
      ? `Crise résolue : ${resolvedCrisisNames.join(', ')} !`
      : `Accueilli : ${parts.join(' + ')}`,
  };
}

export function dispatchTrain(state, destId, explicitCardIds = null) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action impossible pour le moment.' };
  }

  const dest = DEST_BY_ID[destId];
  const player = state.players[state.activePlayerIndex];
  if (!dest || (state.destinationStock[destId] || 0) <= 0) {
    return { ok: false, message: 'Aucune rame disponible sur cette voie.' };
  }

  const minGroup = getMinGroupForDestination(state, destId, player);
  let chosenCards = [];

  if (dest.kind === 'type') {
    chosenCards = player.cards.filter((c) => c.type === dest.passengerType);
    if (chosenCards.length < minGroup) {
      return { ok: false, message: `Il faut au moins ${minGroup} ${TYPE_BY_ID[dest.passengerType].plural}.` };
    }
  } else {
    // Express : couleurs distinctes
    if (Array.isArray(explicitCardIds) && explicitCardIds.length > 0) {
      chosenCards = explicitCardIds
        .map((id) => player.cards.find((c) => c.id === id))
        .filter(Boolean);
      const uniqueColors = new Set(chosenCards.map((c) => c.color));
      if (uniqueColors.size !== chosenCards.length || chosenCards.length < minGroup || chosenCards.length > 5) {
        return { ok: false, message: `Sélectionnez entre ${minGroup} et 5 voyageurs de couleurs différentes.` };
      }
    } else {
      const preview = getDispatchPreview(state, destId);
      if (!preview.canDispatch) return { ok: false, message: preview.reason };
      chosenCards = preview.cardIds.map((id) => player.cards.find((c) => c.id === id)).filter(Boolean);
    }
  }

  pushUndo(state);

  const count = chosenCards.length;
  const maxKey = dest.kind === 'express' ? 5 : 7;
  const basePts = dest.scoring[Math.min(count, maxKey)];
  const roleBonus = dest.kind === 'express' && player.roleId === 'aiguilleur' ? 3 : 0;
  const totalPts = basePts + roleBonus;

  const chosenIdSet = new Set(chosenCards.map((c) => c.id));
  player.cards = player.cards.filter((c) => !chosenIdSet.has(c.id));
  state.discard.push(...chosenCards);

  state.destinationStock[destId] -= 1;
  state.score += totalPts;
  state.scoreBreakdown.trains += totalPts;

  state.dispatchedTrains.unshift({
    id: nextUid('tr'),
    destId,
    count,
    points: totalPts,
    byPlayerName: player.name,
    turn: state.turn,
  });

  // Stats
  state.stats.trainsDispatched += 1;
  if (count >= 4) state.stats.trains4Plus += 1;
  if (count >= 5) state.stats.trains5Plus += 1;
  if (destId === 'express') state.stats.expressDispatched += 1;
  if (!state.stats.destinationsUsed.includes(destId)) {
    state.stats.destinationsUsed.push(destId);
  }

  addLog(
    state,
    `${player.name} expédie ${dest.name} (${count} voyageurs → +${totalPts} pts${roleBonus ? ' dont +3 Aiguilleur' : ''}) !`,
    'good'
  );

  // Vérifier résolution des crises
  const resolved = checkCrisisResolution(state, {
    dispatchedDestId: destId,
    dispatchedCount: count,
  });

  evaluateMilestones(state);

  // Vérifier fin de stock Trains (< 3 rames totales restantes)
  const totalStockLeft = Object.values(state.destinationStock).reduce((a, b) => a + b, 0);
  if (!state.finalRound && totalStockLeft <= 2) {
    triggerFinalRound(state, 'Presque plus de rames en dépôt ! Dernier départ pour chaque quai.');
  }

  // Correspondance Express (Skedaddle coopératif)
  const matchColors = Array.from(new Set(chosenCards.map((c) => c.color)));
  const maxPerAlly = player.roleId === 'chef_bord' ? 2 : 1;

  if (!isSkedaddleBlocked(state)) {
    const eligibleAllies = [];
    state.players.forEach((other, idx) => {
      if (idx === state.activePlayerIndex) return;
      const matching = getEligibleSkedaddleCards(other, dest, matchColors);
      if (matching.length > 0) {
        eligibleAllies.push(idx);
      }
    });

    if (eligibleAllies.length > 0) {
      state.pendingSkedaddle = {
        dispatcherIndex: state.activePlayerIndex,
        destId,
        destName: dest.name,
        matchType: dest.passengerType,
        matchColors,
        maxPerAlly,
        eligibleAllies,
        takenByPlayer: {},
      };
      return {
        ok: true,
        sound: 'trainDispatch',
        message: resolved.length
          ? `Départ ${dest.name} (+${totalPts} pts) & Crise résolue : ${resolved.join(', ')} !`
          : `Départ ${dest.name} (+${totalPts} pts) — Correspondance disponible !`,
      };
    }
  }

  advanceTurnAfterAction(state);

  return {
    ok: true,
    sound: resolved.length ? 'crisisResolved' : 'trainDispatch',
    message: resolved.length
      ? `Départ ${dest.name} (+${totalPts} pts) & Crise résolue : ${resolved.join(', ')} !`
      : `Départ ${dest.name} (+${totalPts} pts) !`,
  };
}

export function getEligibleSkedaddleCards(player, dest, matchColors) {
  if (dest.kind === 'type') {
    return player.cards.filter((c) => c.type === dest.passengerType);
  }
  return player.cards.filter((c) => matchColors.includes(c.color));
}

export function performSkedaddle(state, allyPlayerIndex, cardId) {
  const sk = state.pendingSkedaddle;
  if (!sk) return { ok: false, message: 'Aucune correspondance en cours.' };
  const takenCount = sk.takenByPlayer[allyPlayerIndex] || 0;
  if (takenCount >= sk.maxPerAlly) {
    return { ok: false, message: 'Quota de correspondance atteint pour ce quai.' };
  }
  const ally = state.players[allyPlayerIndex];
  const dest = DEST_BY_ID[sk.destId];
  const eligible = getEligibleSkedaddleCards(ally, dest, sk.matchColors);
  const card = eligible.find((c) => c.id === cardId);
  if (!card) return { ok: false, message: 'Ce voyageur ne peut pas embarquer sur ce train.' };

  ally.cards = ally.cards.filter((c) => c.id !== cardId);
  state.discard.push(card);
  sk.takenByPlayer[allyPlayerIndex] = takenCount + 1;

  state.score += SKEDADDLE_POINTS;
  state.scoreBreakdown.skedaddles += SKEDADDLE_POINTS;
  state.stats.skedaddles += 1;

  addLog(state, `Correspondance ! ${ally.name} embarque 1 voyageur au vol (+${SKEDADDLE_POINTS} pts).`, 'good');
  evaluateMilestones(state);

  // Vérifier s'il reste encore au moins un allié pouvant embarquer
  const anyLeft = sk.eligibleAllies.some((idx) => {
    const used = sk.takenByPlayer[idx] || 0;
    if (used >= sk.maxPerAlly) return false;
    return getEligibleSkedaddleCards(state.players[idx], dest, sk.matchColors).length > 0;
  });

  if (!anyLeft) {
    state.pendingSkedaddle = null;
    advanceTurnAfterAction(state);
  }

  return { ok: true, sound: 'skedaddle', message: `Correspondance réussie (+${SKEDADDLE_POINTS} pts) !` };
}

export function finishSkedaddle(state) {
  if (!state.pendingSkedaddle) return { ok: false, message: 'Aucune correspondance.' };
  state.pendingSkedaddle = null;
  advanceTurnAfterAction(state);
  return { ok: true, message: 'Correspondances terminées.' };
}

export function evacuatePassengers(state, cardIds) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action impossible pour le moment.' };
  }
  if (state.finalRound) {
    return { ok: false, message: 'Inutile d’évacuer au dernier tour : passez simplement.' };
  }
  if (!Array.isArray(cardIds) || cardIds.length < 1 || cardIds.length > 3) {
    return { ok: false, message: 'Sélectionnez entre 1 et 3 voyageurs à évacuer.' };
  }

  pushUndo(state);
  const player = state.players[state.activePlayerIndex];
  const idSet = new Set(cardIds);
  const removed = player.cards.filter((c) => idSet.has(c.id));
  if (removed.length === 0) return { ok: false, message: 'Voyageurs introuvables.' };

  player.cards = player.cards.filter((c) => !idSet.has(c.id));
  state.discard.push(...removed);

  applyAngry(state, removed.length);
  addLog(
    state,
    `${player.name} évacue ${removed.length} voyageur${removed.length > 1 ? 's' : ''} (+${removed.length} Mécontent${removed.length > 1 ? 's' : ''}, -${removed.length} pt).`,
    'warn'
  );

  if (state.status === 'playing') {
    advanceTurnAfterAction(state);
  }

  return { ok: true, sound: 'angryWarn', message: `${removed.length} voyageur(s) évacué(s).` };
}

export function passFinalTurn(state) {
  if (state.status !== 'playing' || !state.finalRound) {
    return { ok: false, message: 'Vous ne pouvez passer que lors du dernier départ.' };
  }
  pushUndo(state);
  const player = state.players[state.activePlayerIndex];
  addLog(state, `${player.name} termine son service.`, 'info');
  advanceTurnAfterAction(state);
  return { ok: true, message: 'Fin de service pour ce quai.' };
}

// --- Actions d'Entraide & Rôle (sans consommer le tour) ---

export function useTransferPassenger(state, fromIdx, cardId, toIdx) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action indisponible pendant une résolution.' };
  }
  if (state.coopTokens < 1) {
    return { ok: false, message: 'Aucun Jeton Entraide disponible.' };
  }
  if (fromIdx === toIdx) return { ok: false, message: 'Choisissez deux quais différents.' };
  const fromPlayer = state.players[fromIdx];
  const toPlayer = state.players[toIdx];
  if (!fromPlayer || !toPlayer) return { ok: false, message: 'Quai invalide.' };
  if (toPlayer.cards.length >= getPlatformCapacity(state)) {
    return { ok: false, message: `${toPlayer.name} est déjà plein !` };
  }
  const card = fromPlayer.cards.find((c) => c.id === cardId);
  if (!card) return { ok: false, message: 'Voyageur introuvable.' };

  pushUndo(state);
  state.coopTokens -= 1;
  fromPlayer.cards = fromPlayer.cards.filter((c) => c.id !== cardId);
  toPlayer.cards.push(card);

  addLog(
    state,
    `Entraide ⚡ : transfert d’un ${TYPE_BY_ID[card.type].name} (${COLOR_BY_ID[card.color].name}) de ${fromPlayer.name} vers ${toPlayer.name}.`,
    'good'
  );
  return { ok: true, sound: 'skedaddle', message: `Voyageur transféré vers ${toPlayer.name} !` };
}

export function useRefreshHall(state, cardIds, useRegulator = false) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action indisponible.' };
  }
  const activePlayer = state.players[state.activePlayerIndex];
  const maxCards = useRegulator ? 2 : 3;

  if (useRegulator) {
    if (activePlayer.roleId !== 'regulateur' || !activePlayer.regulatorCharged) {
      return { ok: false, message: 'Pouvoir Régulateur non disponible.' };
    }
  } else if (state.coopTokens < 1) {
    return { ok: false, message: 'Aucun Jeton Entraide disponible.' };
  }

  if (!Array.isArray(cardIds) || cardIds.length < 1 || cardIds.length > maxCards) {
    return { ok: false, message: `Choisissez 1 à ${maxCards} cartes du Hall.` };
  }

  pushUndo(state);
  if (useRegulator) {
    activePlayer.regulatorCharged = false;
  } else {
    state.coopTokens -= 1;
  }

  const idSet = new Set(cardIds);
  const removed = state.hall.filter((c) => idSet.has(c.id));
  state.hall = state.hall.filter((c) => !idSet.has(c.id));
  state.discard.push(...removed);

  const targetHall = getHallTargetSize(state);
  let deckExhausted = false;
  while (state.hall.length < targetHall) {
    if (state.deck.length === 0) {
      deckExhausted = true;
      break;
    }
    state.hall.push(state.deck.shift());
  }

  addLog(
    state,
    useRegulator
      ? `Régulation (${activePlayer.name}) : ${removed.length} carte(s) du Hall renouvelées gratuitement !`
      : `Entraide ⚡ : ${removed.length} carte(s) du Hall renouvelées.`,
    'good'
  );

  if (deckExhausted && !state.finalRound) {
    triggerFinalRound(state, 'Pioche épuisée ! Dernier départ pour chaque quai.');
  }

  return { ok: true, sound: 'cardPick', message: `${removed.length} carte(s) du Hall renouvelées.` };
}

export function useCalmAngry(state) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action indisponible.' };
  }
  if (state.coopTokens < 1) return { ok: false, message: 'Aucun Jeton Entraide.' };
  if (state.angryCount <= 0) return { ok: false, message: 'Aucun voyageur mécontent à apaiser.' };

  pushUndo(state);
  state.coopTokens -= 1;
  state.angryCount -= 1;
  state.score += 1;
  state.scoreBreakdown.angryPenalty += 1;

  addLog(state, 'Entraide ⚡ : 1 Voyageur Mécontent apaisé (+1 pt récupéré).', 'good');
  evaluateMilestones(state);
  return { ok: true, sound: 'crisisResolved', message: 'Voyageur mécontent apaisé !' };
}

export function useTokenResolveCrisis(state, crisisUid) {
  if (state.status !== 'playing' || state.pendingDilemma || state.pendingSkedaddle) {
    return { ok: false, message: 'Action indisponible.' };
  }
  const crisis = state.activeCrises.find((c) => c.uid === crisisUid);
  if (!crisis || !crisis.canResolveByToken) {
    return { ok: false, message: 'Cette crise ne peut pas être résolue par Entraide.' };
  }
  if (state.coopTokens < crisis.canResolveByToken) {
    return { ok: false, message: `Besoin de ${crisis.canResolveByToken} Jeton(s) Entraide.` };
  }

  pushUndo(state);
  state.coopTokens -= crisis.canResolveByToken;
  resolveCrisisObject(state, crisis);
  evaluateMilestones(state);
  return { ok: true, sound: 'crisisResolved', message: `Crise résolue : ${crisis.title} !` };
}

// --- Résolution d'un Dilemme (Événement à choix) ---

export function resolveDilemma(state, choiceId) {
  const ev = state.pendingDilemma;
  if (!ev) return { ok: false, message: 'Aucun événement en attente.' };
  const choice = ev.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, message: 'Choix invalide.' };
  if (choice.requiresToken && state.coopTokens < choice.requiresToken) {
    return { ok: false, message: 'Pas assez de Jetons Entraide.' };
  }

  if (choice.requiresToken) {
    state.coopTokens -= choice.requiresToken;
  }

  let msg = '';
  switch (choiceId) {
    case 'refresh_hall': {
      state.discard.push(...state.hall);
      state.hall = [];
      const target = getHallTargetSize(state);
      while (state.hall.length < target && state.deck.length > 0) {
        state.hall.push(state.deck.shift());
      }
      msg = 'Tout le Hall a été renouvelé !';
      break;
    }
    case 'gain_token': {
      state.coopTokens += 1;
      msg = '+1 Jeton Entraide ⚡ ajouté !';
      break;
    }
    case 'add_stock': {
      const sorted = [...DESTINATIONS].sort(
        (a, b) => (state.destinationStock[a.id] || 0) - (state.destinationStock[b.id] || 0)
      );
      sorted.slice(0, 2).forEach((d) => {
        state.destinationStock[d.id] += 1;
      });
      msg = `+1 rame ajoutée sur ${sorted[0].name} et ${sorted[1].name} !`;
      break;
    }
    case 'calm_or_points': {
      if (state.angryCount > 0) {
        state.angryCount -= 1;
        state.score += 1;
        state.scoreBreakdown.angryPenalty += 1;
        msg = '1 Voyageur Mécontent apaisé !';
      } else {
        state.score += 3;
        state.scoreBreakdown.events += 3;
        msg = 'Gare calme : +3 pts de Prestige !';
      }
      break;
    }
    case 'expand_hall': {
      let added = 0;
      for (let i = 0; i < 2; i += 1) {
        if (state.deck.length > 0) {
          state.hall.push(state.deck.shift());
          added += 1;
        }
      }
      state.score += 2;
      state.scoreBreakdown.events += 2;
      msg = `Hall élargi (+${added} voyageurs) et +2 pts !`;
      break;
    }
    case 'calm_with_token': {
      state.score += 5;
      state.scoreBreakdown.events += 5;
      msg = 'Foule guidée avec brio : +5 pts !';
      break;
    }
    case 'calm_two': {
      const calmed = Math.min(2, state.angryCount);
      state.angryCount -= calmed;
      state.score += calmed;
      state.scoreBreakdown.angryPenalty += calmed;
      msg = calmed > 0 ? `${calmed} Mécontent(s) apaisé(s) !` : 'La gare était déjà calme !';
      break;
    }
    case 'token_and_points': {
      state.coopTokens += 1;
      state.score += 2;
      state.scoreBreakdown.events += 2;
      msg = '+1 Entraide ⚡ et +2 pts !';
      break;
    }
    case 'buffet_prestige': {
      state.score += 4;
      state.scoreBreakdown.events += 4;
      msg = 'Goûter réussi : +4 pts !';
      break;
    }
    case 'buffet_support': {
      state.coopTokens += 1;
      state.discard.push(...state.hall);
      state.hall = [];
      const target = getHallTargetSize(state);
      while (state.hall.length < target && state.deck.length > 0) {
        state.hall.push(state.deck.shift());
      }
      msg = '+1 Entraide ⚡ et Hall renouvelé !';
      break;
    }
    case 'fix_with_token': {
      state.score += 2;
      state.scoreBreakdown.events += 2;
      msg = 'Bornes réparées en un éclair (+2 pts) !';
      break;
    }
    case 'accept_delay': {
      applyAngry(state, 1);
      msg = 'Retard aux guichets (+1 Mécontent).';
      break;
    }
    default:
      break;
  }

  state.pendingDilemma = null;
  addLog(state, `Événement « ${ev.title} » : ${msg}`, choiceId === 'accept_delay' ? 'warn' : 'good');
  evaluateMilestones(state);
  return { ok: true, sound: choiceId === 'accept_delay' ? 'angryWarn' : 'crisisResolved', message: msg };
}

export function dismissCrisisNotice(state) {
  state.pendingCrisisNotice = null;
}

export function undoLastAction(state) {
  if (!state.undoStack || state.undoStack.length === 0) {
    return { ok: false, state, message: 'Rien à annuler.' };
  }
  const previous = state.undoStack.pop();
  previous.undoStack = state.undoStack;
  return { ok: true, state: previous, message: 'Dernière action annulée.' };
}

export function claimEarlyVictory(state) {
  if (!state.victoryAchieved || state.status !== 'playing') {
    return { ok: false, message: 'Les objectifs ne sont pas encore tous remplis.' };
  }
  finalizeGame(state, true);
  return { ok: true, sound: 'victory', message: 'Service validé avec succès !' };
}

export function dismissEarlyVictoryBanner(state) {
  state.earlyWinDismissed = true;
}

// --- Internes : Crises, Jalons, Fin de Tour, Fin de Partie ---

function applyAngry(state, amount) {
  state.angryCount += amount;
  state.score -= amount;
  state.scoreBreakdown.angryPenalty -= amount;
  const service = SERVICE_BY_ID[state.serviceId];
  if (state.angryCount > service.maxAngry) {
    state.status = 'lost';
    state.lossReason = `Trop de voyageurs mécontents (${state.angryCount}/${service.maxAngry}) : la gare est paralysée !`;
    addLog(state, state.lossReason, 'danger');
  }
}

function checkCrisisResolution(state, context) {
  const resolvedTitles = [];
  const toResolve = [];

  for (const crisis of state.activeCrises) {
    const cond = crisis.resolveCondition;
    if (!cond) continue;
    let matched = false;
    if (cond.type === 'destination' && context.dispatchedDestId === cond.destinationId) {
      matched = true;
    } else if (cond.type === 'min_group' && (context.dispatchedCount || 0) >= cond.minCount) {
      matched = true;
    } else if (
      cond.type === 'dest_min_group' &&
      context.dispatchedDestId === cond.destinationId &&
      (context.dispatchedCount || 0) >= cond.minCount
    ) {
      matched = true;
    } else if (
      cond.type === 'alpin_or_express' &&
      (context.dispatchedDestId === 'express' ||
        (context.dispatchedDestId === 'alpin' && (context.dispatchedCount || 0) >= 3))
    ) {
      matched = true;
    } else if (
      cond.type === 'min_group_or_senior' &&
      (context.pickedSenior || (context.dispatchedCount || 0) >= cond.minCount)
    ) {
      matched = true;
    }
    if (matched) toResolve.push(crisis);
  }

  for (const cr of toResolve) {
    resolveCrisisObject(state, cr);
    resolvedTitles.push(cr.title);
  }

  return resolvedTitles;
}

function resolveCrisisObject(state, crisis) {
  state.activeCrises = state.activeCrises.filter((c) => c.uid !== crisis.uid);
  state.stats.crisesResolved += 1;
  if (crisis.rewardScore) {
    state.score += crisis.rewardScore;
    state.scoreBreakdown.events += crisis.rewardScore;
  }
  if (crisis.rewardTokens) {
    state.coopTokens += crisis.rewardTokens;
  }
  addLog(
    state,
    `Aléa résolu : « ${crisis.title} » (+${crisis.rewardScore} pts${crisis.rewardTokens ? `, +${crisis.rewardTokens} Entraide ⚡` : ''}) !`,
    'good'
  );

  // Si c'était signal_fault, recompléter le Hall à 5
  const target = getHallTargetSize(state);
  while (state.hall.length < target && state.deck.length > 0) {
    state.hall.push(state.deck.shift());
  }
}

function activateCrisisById(state, eventId, silent = false) {
  const tpl = EVENT_BY_ID[eventId];
  if (!tpl || tpl.kind !== 'crisis') return;

  const instance = {
    ...tpl,
    uid: nextUid('cr'),
    remainingTurns: tpl.turns,
  };

  if (tpl.activeModifier === 'lock_color') {
    const hallColors = Array.from(new Set(state.hall.map((c) => c.color)));
    const pool = hallColors.length > 0 ? hallColors : TICKET_COLORS.map((c) => c.id);
    instance.lockedColor = pool[Math.floor(Math.random() * pool.length)];
  }

  if (tpl.onTrigger === 'inject_student') {
    const randColor = TICKET_COLORS[Math.floor(Math.random() * TICKET_COLORS.length)].id;
    state.hall.push({ id: nextUid('p'), color: randColor, type: 'student' });
  }

  state.activeCrises.push(instance);
  state.usedEventIds.push(tpl.id);
  addLog(state, `Aléa en gare : « ${tpl.title} » (${tpl.turns} tours pour résoudre).`, 'warn');

  if (!silent) {
    state.pendingCrisisNotice = instance;
  }
}

function drawRandomEvent(state) {
  const service = SERVICE_BY_ID[state.serviceId];
  const allowCrisis = state.activeCrises.length < 2;
  const activeIds = new Set(state.activeCrises.map((c) => c.id));

  let candidates = EVENTS.filter(
    (e) =>
      e.pools.includes(service.eventPool) &&
      !activeIds.has(e.id) &&
      (allowCrisis || e.kind === 'dilemma')
  );

  // Éviter de rejouer les 4 derniers événements si possible
  const recent = new Set(state.usedEventIds.slice(-4));
  const fresh = candidates.filter((e) => !recent.has(e.id));
  if (fresh.length > 0) candidates = fresh;

  if (candidates.length === 0) return;

  // Légère préférence (60%) pour une crise si aucune crise n'est active
  const crises = candidates.filter((e) => e.kind === 'crisis');
  const dilemmas = candidates.filter((e) => e.kind === 'dilemma');
  let chosen;
  if (state.activeCrises.length === 0 && crises.length > 0 && Math.random() < 0.62) {
    chosen = crises[Math.floor(Math.random() * crises.length)];
  } else if (dilemmas.length > 0 && (!allowCrisis || Math.random() < 0.48)) {
    chosen = dilemmas[Math.floor(Math.random() * dilemmas.length)];
  } else {
    chosen = candidates[Math.floor(Math.random() * candidates.length)];
  }

  if (chosen.kind === 'crisis') {
    activateCrisisById(state, chosen.id, false);
  } else {
    state.usedEventIds.push(chosen.id);
    state.pendingDilemma = chosen;
    addLog(state, `Événement : « ${chosen.title} » — choix d’équipe requis.`, 'system');
  }
}

export function getMilestoneProgress(state, milestone) {
  let current = 0;
  switch (milestone.metric) {
    case 'trainsDispatched':
      current = state.stats.trainsDispatched;
      break;
    case 'trains4Plus':
      current = state.stats.trains4Plus;
      break;
    case 'trains5Plus':
      current = state.stats.trains5Plus;
      break;
    case 'expressDispatched':
      current = state.stats.expressDispatched;
      break;
    case 'crisesResolved':
      current = state.stats.crisesResolved;
      break;
    case 'skedaddles':
      current = state.stats.skedaddles;
      break;
    case 'uniqueDestinations':
      current = state.stats.destinationsUsed.length;
      break;
    case 'holidayDestinations':
      current =
        (state.stats.destinationsUsed.includes('littoral') ? 1 : 0) +
        (state.stats.destinationsUsed.includes('alpin') ? 1 : 0);
      break;
    case 'score':
      current = Math.max(0, state.score);
      break;
    default:
      current = 0;
  }
  const metricMet = current >= milestone.target;
  const scoreMet = milestone.requireScore ? state.score >= milestone.requireScore : true;
  return {
    current: Math.min(current, milestone.target),
    target: milestone.target,
    done: state.milestonesDone.includes(milestone.id) || (metricMet && scoreMet),
    metricMet,
    scoreMet,
  };
}

function evaluateMilestones(state) {
  const service = SERVICE_BY_ID[state.serviceId];
  let newlyDone = 0;

  for (const m of service.milestones) {
    if (state.milestonesDone.includes(m.id)) continue;
    const prog = getMilestoneProgress(state, m);
    if (prog.metricMet && prog.scoreMet) {
      state.milestonesDone.push(m.id);
      newlyDone += 1;

      if (m.reward?.tokens) {
        state.coopTokens += m.reward.tokens;
      }
      if (m.reward?.score) {
        state.score += m.reward.score;
        state.scoreBreakdown.milestones += m.reward.score;
      }
      if (m.reward?.calmAngry && state.angryCount > 0) {
        const calmed = Math.min(m.reward.calmAngry, state.angryCount);
        state.angryCount -= calmed;
        state.score += calmed;
        state.scoreBreakdown.angryPenalty += calmed;
      }

      // Recharge le pouvoir des Régulateurs à chaque jalon validé !
      state.players.forEach((p) => {
        if (p.roleId === 'regulateur') p.regulatorCharged = true;
      });

      addLog(state, `Jalon validé : « ${m.title} » (${m.rewardText}) !`, 'milestone');
    }
  }

  // Réévaluer une seconde fois si un bonus de score vient de valider le dernier jalon
  if (newlyDone > 0) {
    for (const m of service.milestones) {
      if (state.milestonesDone.includes(m.id)) continue;
      const prog = getMilestoneProgress(state, m);
      if (prog.metricMet && prog.scoreMet) {
        state.milestonesDone.push(m.id);
      }
    }
  }

  const allMilestonesDone = service.milestones.every((m) => state.milestonesDone.includes(m.id));
  if (allMilestonesDone && state.score >= service.targetScore && state.angryCount <= service.maxAngry) {
    state.victoryAchieved = true;
  }
}

function triggerFinalRound(state, reason) {
  if (state.finalRound) return;
  state.finalRound = true;
  state.finalRoundRemainingTurns = state.players.length;
  addLog(state, reason, 'system');
}

function advanceTurnAfterAction(state) {
  if (state.status !== 'playing') return;

  if (state.finalRound) {
    state.finalRoundRemainingTurns -= 1;
    if (state.finalRoundRemainingTurns <= 0) {
      finalizeGame(state, false);
      return;
    }
    state.activePlayerIndex = (state.activePlayerIndex + 1) % state.players.length;
    state.turn += 1;
    return;
  }

  // Décrémenter les crises actives
  const expired = [];
  for (const cr of state.activeCrises) {
    cr.remainingTurns -= 1;
    if (cr.remainingTurns <= 0) expired.push(cr);
  }
  for (const cr of expired) {
    state.activeCrises = state.activeCrises.filter((c) => c.uid !== cr.uid);
    addLog(
      state,
      `Aléa expiré : « ${cr.title} » (+${cr.failAngry} Mécontent${cr.failAngry > 1 ? 's' : ''}) !`,
      'danger'
    );
    applyAngry(state, cr.failAngry);
    if (state.status !== 'playing') return;
  }

  // Passer au joueur / quai suivant
  state.activePlayerIndex = (state.activePlayerIndex + 1) % state.players.length;
  state.turn += 1;

  // Déclenchement des Aléas périodiques
  const service = SERVICE_BY_ID[state.serviceId];
  state.turnsUntilEvent -= 1;
  if (state.turnsUntilEvent <= 0) {
    state.turnsUntilEvent = service.eventInterval;
    drawRandomEvent(state);
  }
}

function finalizeGame(state, isEarlyWin) {
  // Bonus Quai Vide (+4 pts par quai entièrement vide !)
  let emptyCount = 0;
  for (const p of state.players) {
    if (p.cards.length === 0) emptyCount += 1;
  }
  const bonus = emptyCount * EMPTY_PLATFORM_BONUS;
  if (bonus > 0) {
    state.score += bonus;
    state.scoreBreakdown.emptyBonus += bonus;
    addLog(
      state,
      `Bonus Quai Vide : ${emptyCount} quai${emptyCount > 1 ? 's' : ''} vidé${emptyCount > 1 ? 's' : ''} (+${bonus} pts) !`,
      'good'
    );
  }

  evaluateMilestones(state);

  const service = SERVICE_BY_ID[state.serviceId];
  const allMilestonesDone = service.milestones.every((m) => state.milestonesDone.includes(m.id));
  const won = isEarlyWin || (allMilestonesDone && state.score >= service.targetScore && state.angryCount <= service.maxAngry);

  if (won) {
    state.status = 'won';
    state.earnedStars = state.score >= service.star3Score ? 3 : state.score >= service.star2Score ? 2 : 1;
    addLog(state, `VICTOIRE ! Score final : ${state.score} pts (${state.earnedStars}★).`, 'milestone');
  } else {
    state.status = 'lost';
    if (state.score < service.targetScore) {
      state.lossReason = `Fin de service : ${state.score} pts atteints sur les ${service.targetScore} pts requis.`;
    } else if (!allMilestonesDone) {
      state.lossReason = 'Fin de service : tous les jalons progressifs n’ont pas été validés à temps.';
    } else {
      state.lossReason = 'Fin de service : trop de voyageurs mécontents.';
    }
    addLog(state, state.lossReason, 'danger');
  }
}
