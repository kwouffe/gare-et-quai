/**
 * Interface interactive de Gare & Quai.
 * Gère le lobby (Solo / Coop + 5 Services), le plateau tactile, les survols
 * synchronisés (couleurs du Hall / types sur Quai), les modes d'entraide,
 * la Correspondance Express, le sélecteur Intercités, les Aléas et le Livret de Règles.
 */

import {
  COLOR_BY_ID,
  TYPE_BY_ID,
  DESTINATIONS,
  DEST_BY_ID,
  ROLES,
  ROLE_BY_ID,
  SERVICES,
  SERVICE_BY_ID,
  SENIORS_PER_TOKEN,
} from './constants.js';
import { getPassengerSVG, getDestinationSVG, getEventIconSVG } from './svg-art.js';
import { sfx } from './sound.js';
import {
  loadProgress,
  saveServiceResult,
  saveActiveGame,
  loadActiveGame,
  clearActiveGame,
  loadSettings,
  saveSettings,
} from './storage.js';
import {
  createNewGame,
  getHallTargetSize,
  getPlatformCapacity,
  getLockedColor,
  getMinGroupForDestination,
  getDispatchPreview,
  getPickUpPreview,
  getEligibleSkedaddleCards,
  getMilestoneProgress,
  pickUpColor,
  dispatchTrain,
  performSkedaddle,
  finishSkedaddle,
  evacuatePassengers,
  passFinalTurn,
  useTransferPassenger,
  useRefreshHall,
  useCalmAngry,
  useTokenResolveCrisis,
  resolveDilemma,
  dismissCrisisNotice,
  undoLastAction,
  claimEarlyVictory,
  dismissEarlyVictoryBanner,
} from './engine.js';

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastContainer = document.getElementById('toast-container');

// État UI local
const settings = loadSettings();
sfx.setEnabled(settings.sound);

const ui = {
  screen: 'lobby', // 'lobby' | 'game'
  lobbyMode: 'solo', // 'solo' | 'coop'
  lobbyPlayerCount: 2,
  lobbyServiceId: 'service_1',
  lobbySoloRoles: [
    { name: 'Quai Nord', roleId: 'regulateur' },
    { name: 'Quai Sud', roleId: 'chef_bord' },
  ],
  lobbyCoopPlayers: [
    { name: 'Alice', roleId: 'regulateur' },
    { name: 'Bastien', roleId: 'chef_bord' },
    { name: 'Chloé', roleId: 'accueil' },
    { name: 'Damien', roleId: 'aiguilleur' },
  ],
  game: null,
  resultSavedForGame: false,
  // Modes d'interaction sur le plateau
  toolMode: null, // null | 'evacuate' | 'refresh_hall' | 'regulator_refresh' | 'transfer_pick' | 'transfer_target'
  selectedIds: [],
  transferDraft: null, // { fromIdx, cardId }
  // Modales ouvertes
  expressModal: null, // { selectedIds: [] }
  rulesOpen: false,
  rulesTab: 'quick', // 'quick' | 'roles' | 'physical'
};

function showToast(text) {
  if (!text) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 250ms ease';
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

function playFeedback(res) {
  if (!res) return;
  if (res.sound && typeof sfx[res.sound] === 'function') {
    sfx[res.sound]();
  }
  if (res.message) {
    showToast(res.message);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resetToolMode() {
  ui.toolMode = null;
  ui.selectedIds = [];
  ui.transferDraft = null;
}

function syncPersistence() {
  if (!ui.game) return;
  if (ui.game.status === 'playing') {
    saveActiveGame(ui.game);
  } else {
    clearActiveGame();
    if (ui.game.status === 'won' && !ui.resultSavedForGame) {
      ui.resultSavedForGame = true;
      saveServiceResult(ui.game.serviceId, {
        stars: ui.game.earnedStars || 1,
        score: ui.game.score,
        mode: ui.game.mode,
      });
      sfx.victory();
    }
  }
}

// ==========================================================================
// RENDU PRINCIPAL
// ==========================================================================

function render() {
  syncPersistence();
  if (ui.screen === 'lobby' || !ui.game) {
    renderLobby();
  } else {
    renderGame();
  }
  renderModals();
}

// ==========================================================================
// LOBBY / CONFIGURATION DE PARTIE
// ==========================================================================

function renderLobby() {
  const progress = loadProgress();
  const savedGame = loadActiveGame();
  const activePlayersList =
    ui.lobbyMode === 'solo'
      ? ui.lobbySoloRoles
      : ui.lobbyCoopPlayers.slice(0, ui.lobbyPlayerCount);

  appEl.innerHTML = `
    <main class="lobby-shell">
      <header class="lobby-hero">
        <div>
          <div class="hero-eyebrow">Jeu de cartes coopératif &amp; solo · Inspiré de Bus &amp; Stop</div>
          <h1 class="hero-title">Gare &amp; Quai</h1>
          <p class="hero-subtitle">
            Accueillez les voyageurs par <strong>couleur de billet</strong>, formez de grands groupes par
            <strong>destination</strong>, synchronisez vos <strong>Correspondances Express</strong> entre quais et
            résolvez ensemble les aléas ferroviaires sur 5 Services progressifs.
          </p>
        </div>
        <div class="hero-actions">
          ${
            savedGame
              ? `<button id="btn-resume-game" class="btn btn-brass">▶ Reprendre la partie en cours</button>`
              : ''
          }
          <a href="./print.html" class="btn btn-brass" style="text-decoration:none;">🖨️ Imprimer les cartes (Print &amp; Play)</a>
          <button id="btn-open-rules" class="btn btn-ghost">📖 Livret de règles &amp; version cartes</button>
          <button id="btn-toggle-sound-lobby" class="btn btn-ghost">
            ${settings.sound ? '🔊 Son activé' : '🔇 Son coupé'}
          </button>
        </div>
      </header>

      <div class="lobby-grid">
        <section class="panel-card" aria-label="Configuration de l'équipe">
          <h2 class="panel-title">1. Mode &amp; Chefs de Quai</h2>

          <div class="mode-tabs" role="tablist">
            <button
              id="tab-mode-solo"
              class="mode-tab ${ui.lobbyMode === 'solo' ? 'active' : ''}"
              role="tab"
              aria-selected="${ui.lobbyMode === 'solo'}"
            >
              <span class="mode-tab-title">Solo</span>
              <span class="mode-tab-sub">2 quais jumelés</span>
            </button>
            <button
              id="tab-mode-coop"
              class="mode-tab ${ui.lobbyMode === 'coop' ? 'active' : ''}"
              role="tab"
              aria-selected="${ui.lobbyMode === 'coop'}"
            >
              <span class="mode-tab-title">Coopératif</span>
              <span class="mode-tab-sub">2 à 4 joueurs</span>
            </button>
          </div>

          ${
            ui.lobbyMode === 'coop'
              ? `
            <div class="player-count-row">
              <span>Nombre de Chefs de Quai</span>
              <div class="count-pills">
                ${[2, 3, 4]
                  .map(
                    (n) => `
                  <button class="count-pill ${ui.lobbyPlayerCount === n ? 'active' : ''}" data-pcount="${n}">
                    ${n} joueurs
                  </button>`
                  )
                  .join('')}
              </div>
            </div>`
              : `<p class="role-hint" style="margin:0 0 0.75rem;">
                  En Solo, vous dirigez en alternance le <strong>Quai Nord</strong> et le <strong>Quai Sud</strong> — idéal pour déclencher vos propres Correspondances et Transferts !
                </p>`
          }

          <div class="players-editor">
            ${activePlayersList
              .map((p, idx) => {
                const role = ROLE_BY_ID[p.roleId] || ROLES[0];
                return `
                <div class="player-config-row">
                  <div class="player-config-top">
                    <input
                      type="text"
                      class="input-field"
                      data-player-name="${idx}"
                      value="${escapeHtml(p.name)}"
                      maxlength="18"
                      aria-label="Nom du quai ${idx + 1}"
                    />
                    <select class="select-field" data-player-role="${idx}" aria-label="Rôle du quai ${idx + 1}">
                      ${ROLES.map(
                        (r) => `<option value="${r.id}" ${r.id === p.roleId ? 'selected' : ''}>${r.name}</option>`
                      ).join('')}
                    </select>
                  </div>
                  <div class="role-hint"><strong>${role.name} :</strong> ${role.shortDesc}</div>
                </div>`;
              })
              .join('')}
          </div>
        </section>

        <section class="panel-card" aria-label="Choix du service">
          <h2 class="panel-title">
            <span>2. Choisir un Service (Objectifs progressifs)</span>
          </h2>

          <div class="services-list">
            ${SERVICES.map((srv) => {
              const rec = progress[srv.id];
              const isSelected = ui.lobbyServiceId === srv.id;
              return `
                <button class="service-card ${isSelected ? 'selected' : ''}" data-select-service="${srv.id}">
                  <div class="service-header">
                    <div>
                      <div class="service-num">Service 0${srv.number} · ${srv.difficulty}</div>
                      <div class="service-name">${srv.name}</div>
                    </div>
                    <div class="service-stars" title="Difficulté ${srv.stars}/5">
                      ${'★'.repeat(srv.stars)}${'☆'.repeat(5 - srv.stars)}
                    </div>
                  </div>
                  <p class="service-summary">${srv.summary}</p>
                  <div class="service-specs">
                    <span class="spec-chip">🎯 ${srv.targetScore} pts</span>
                    <span class="spec-chip">😤 Max ${srv.maxAngry}</span>
                    <span class="spec-chip">⚡ ×${srv.startingTokens}</span>
                    <span class="spec-chip">🎲 Aléa / ${srv.eventInterval} tours</span>
                  </div>
                  <ol class="service-milestones-preview">
                    ${srv.milestones.map((m) => `<li>${m.description}</li>`).join('')}
                  </ol>
                  ${
                    rec
                      ? `<div class="service-record-badge">
                          <span>Validé : ${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}</span>
                          <span>Record : ${rec.bestScore} pts</span>
                        </div>`
                      : ''
                  }
                </button>`;
            }).join('')}
          </div>

          <div class="launch-bar">
            <span class="section-sub">
              Service sélectionné : <strong>${SERVICE_BY_ID[ui.lobbyServiceId].name}</strong>
            </span>
            <button id="btn-start-game" class="btn btn-primary">
              🚆 Ouvrir la Gare &amp; Démarrer
            </button>
          </div>
        </section>
      </div>
    </main>
  `;

  bindLobbyEvents(savedGame);
}

function bindLobbyEvents(savedGame) {
  document.getElementById('btn-open-rules')?.addEventListener('click', () => {
    ui.rulesOpen = true;
    renderModals();
  });

  document.getElementById('btn-toggle-sound-lobby')?.addEventListener('click', () => {
    settings.sound = !settings.sound;
    sfx.setEnabled(settings.sound);
    saveSettings(settings);
    render();
  });

  document.getElementById('btn-resume-game')?.addEventListener('click', () => {
    if (savedGame) {
      ui.game = savedGame;
      ui.resultSavedForGame = false;
      ui.screen = 'game';
      resetToolMode();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      showToast('Partie restaurée !');
    }
  });

  document.getElementById('tab-mode-solo')?.addEventListener('click', () => {
    ui.lobbyMode = 'solo';
    render();
  });

  document.getElementById('tab-mode-coop')?.addEventListener('click', () => {
    ui.lobbyMode = 'coop';
    render();
  });

  document.querySelectorAll('[data-pcount]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.lobbyPlayerCount = Number(btn.dataset.pcount);
      render();
    });
  });

  document.querySelectorAll('[data-player-name]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      const idx = Number(inp.dataset.playerName);
      const list = ui.lobbyMode === 'solo' ? ui.lobbySoloRoles : ui.lobbyCoopPlayers;
      list[idx].name = e.target.value;
    });
  });

  document.querySelectorAll('[data-player-role]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const idx = Number(sel.dataset.playerRole);
      const list = ui.lobbyMode === 'solo' ? ui.lobbySoloRoles : ui.lobbyCoopPlayers;
      list[idx].roleId = e.target.value;
      render();
    });
  });

  document.querySelectorAll('[data-select-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.lobbyServiceId = btn.dataset.selectService;
      render();
    });
  });

  document.getElementById('btn-start-game')?.addEventListener('click', () => {
    const playersConfig =
      ui.lobbyMode === 'solo'
        ? ui.lobbySoloRoles.map((p) => ({ ...p }))
        : ui.lobbyCoopPlayers.slice(0, ui.lobbyPlayerCount).map((p) => ({ ...p }));
    ui.game = createNewGame({
      mode: ui.lobbyMode,
      serviceId: ui.lobbyServiceId,
      playersConfig,
    });
    ui.resultSavedForGame = false;
    ui.screen = 'game';
    resetToolMode();
    sfx.trainDispatch();
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

// ==========================================================================
// PLATEAU DE JEU PRINCIPAL
// ==========================================================================

function renderPassengerCardHTML(card, { compact = false, extraClasses = '', dataAttrs = '', locked = false } = {}) {
  const color = COLOR_BY_ID[card.color];
  const type = TYPE_BY_ID[card.type];
  return `
    <button
      type="button"
      class="ticket-card ${compact ? 'compact' : ''} ${locked ? 'locked-card' : ''} ${extraClasses}"
      data-color="${card.color}"
      data-type="${card.type}"
      data-card-id="${card.id}"
      ${dataAttrs}
      title="${type.name} — Billet ${color.name}"
    >
      <div class="ticket-band">
        <span>${color.symbol} ${compact ? color.short : color.name}</span>
      </div>
      <div class="ticket-body">
        ${getPassengerSVG(card.type, color.ink, '#FAF7F0')}
        <div class="ticket-type-label">${type.name}</div>
        ${type.isSenior ? `<span class="senior-ribbon">BUFFET +1</span>` : ''}
      </div>
      ${
        locked
          ? `<div class="locked-overlay"><span class="locked-tag">🔒 BLOQUÉ</span></div>`
          : ''
      }
    </button>
  `;
}

function renderGame() {
  const g = ui.game;
  const service = SERVICE_BY_ID[g.serviceId];
  const activePlayer = g.players[g.activePlayerIndex];
  const platformCap = getPlatformCapacity(g);
  const lockedColor = getLockedColor(g);
  const hallTarget = getHallTargetSize(g);

  // Bannière contextuelle
  const banners = [];
  if (g.victoryAchieved && !g.earlyWinDismissed && g.status === 'playing') {
    banners.push(`
      <div class="context-banner victory-ready">
        <span>🏆 Tous les jalons et les ${service.targetScore} pts sont atteints ! Vous pouvez valider la victoire maintenant ou continuer pour viser les 3 étoiles (${service.star3Score} pts).</span>
        <div style="display:flex;gap:0.45rem;">
          <button id="btn-claim-win" class="btn btn-ok btn-sm">Valider la Victoire !</button>
          <button id="btn-keep-playing" class="btn btn-sm">Continuer (Score Record)</button>
        </div>
      </div>
    `);
  }
  if (g.finalRound && g.status === 'playing') {
    banners.push(`
      <div class="context-banner final-round">
        <span>🔔 DERNIER DÉPART (${g.finalRoundRemainingTurns} tour${g.finalRoundRemainingTurns > 1 ? 's' : ''} restant${g.finalRoundRemainingTurns > 1 ? 's' : ''}) : chaque quai peut encore expédier 1 train ou passer. Bonus +4 pts par quai vide !</span>
        <button id="btn-pass-final" class="btn btn-sm">Passer ce quai</button>
      </div>
    `);
  }
  if (ui.toolMode) {
    banners.push(renderToolBanner(g));
  }

  appEl.innerHTML = `
    <header class="station-topbar">
      <div class="topbar-brand">
        <span class="brand-mark">Gare &amp; Quai</span>
        <span class="service-pill">S0${service.number} · ${service.name}</span>
      </div>

      <div class="topbar-gauges">
        <div class="flap-gauge">
          <span class="flap-label">Score / Cible</span>
          <span class="flap-value gold">${g.score} / ${service.targetScore}</span>
        </div>
        <div class="flap-gauge">
          <span class="flap-label">Mécontents</span>
          <span class="flap-value ${g.angryCount >= service.maxAngry - 1 ? 'danger' : ''}">
            ${g.angryCount}/${service.maxAngry}
            <span class="angry-pips">
              ${Array.from({ length: service.maxAngry })
                .map((_, i) => `<span class="angry-pip ${i < g.angryCount ? 'filled' : ''}"></span>`)
                .join('')}
            </span>
          </span>
        </div>
        <div class="flap-gauge">
          <span class="flap-label">Entraide</span>
          <span class="flap-value gold">⚡ ×${g.coopTokens}</span>
        </div>
        <div class="flap-gauge">
          <span class="flap-label">Pioche</span>
          <span class="flap-value">${g.deck.length} cartes</span>
        </div>
        <div class="flap-gauge">
          <span class="flap-label">Prochain Aléa</span>
          <span class="flap-value ${g.turnsUntilEvent <= 1 ? 'soon' : ''}">
            ${g.finalRound ? 'Final' : `Dans ${g.turnsUntilEvent} t.`}
          </span>
        </div>
      </div>

      <div class="topbar-actions">
        <button id="btn-undo" class="btn btn-ghost btn-sm" ${!g.undoStack || g.undoStack.length === 0 ? 'disabled' : ''} title="Annuler la dernière action">
          ↩ Annuler
        </button>
        <button id="btn-rules-ingame" class="btn btn-ghost btn-sm">📖 Règles</button>
        <button id="btn-sound-ingame" class="btn btn-ghost btn-sm" title="Son">
          ${settings.sound ? '🔊' : '🔇'}
        </button>
        <button id="btn-back-lobby" class="btn btn-ghost btn-sm">Menu</button>
      </div>
    </header>

    ${banners.length ? `<div class="banner-strip">${banners.join('')}</div>` : ''}

    <div class="game-layout">
      <div class="board-main">
        <!-- 1. VOIES DE DÉPART (DESTINATIONS) -->
        <section class="board-section" aria-label="Voies de départ des trains">
          <div class="section-head">
            <h2 class="section-title">🚆 Voies de Départ (Expédier depuis ${escapeHtml(activePlayer.name)})</h2>
            <span class="section-sub">Expédiez de grands groupes pour multiplier les points &amp; déclencher les Correspondances</span>
          </div>

          <div class="destinations-row">
            ${DESTINATIONS.map((dest) => {
              const stock = g.destinationStock[dest.id] || 0;
              const preview = getDispatchPreview(g, dest.id);
              const minGroup = getMinGroupForDestination(g, dest.id, activePlayer);
              const canClick = preview.canDispatch && g.status === 'playing' && !ui.toolMode && !g.pendingSkedaddle;
              const ladderEntries = Object.entries(dest.scoring).filter(
                ([k]) => Number(k) >= (dest.kind === 'express' && activePlayer.roleId !== 'aiguilleur' ? 3 : 2)
              );

              return `
                <button
                  type="button"
                  class="dest-card ${canClick ? 'playable' : ''} ${stock <= 0 ? 'depleted' : ''}"
                  data-dispatch-dest="${dest.id}"
                  data-dest-type="${dest.passengerType || 'express'}"
                  ${!canClick ? 'disabled' : ''}
                >
                  <div class="dest-top">
                    <span class="dest-line-tag" style="background:${dest.accent}">${dest.lineCode}</span>
                    <span class="dest-stock">${stock} rame${stock > 1 ? 's' : ''}</span>
                  </div>
                  <div class="dest-illus-wrap">${getDestinationSVG(dest.id)}</div>
                  <div class="dest-name">${dest.name}</div>
                  <div class="dest-req">
                    ${
                      dest.kind === 'type'
                        ? `${minGroup}+ ${TYPE_BY_ID[dest.passengerType].plural}`
                        : `${minGroup}–5 couleurs diff.`
                    }
                  </div>
                  <div class="dest-ladder">
                    ${ladderEntries
                      .map(([cnt, pts]) => {
                        const n = Number(cnt);
                        const isHit =
                          preview.canDispatch &&
                          (n === preview.count || (dest.kind === 'type' && n === 7 && preview.count >= 7));
                        return `<span class="ladder-step ${isHit ? 'active-tier' : ''}">${cnt}→${pts}</span>`;
                      })
                      .join('')}
                  </div>
                  <div class="dest-cta ${canClick ? '' : 'muted'}">
                    ${
                      canClick
                        ? `Départ ${preview.count} → +${preview.points} pts`
                        : stock <= 0
                        ? 'Voie fermée'
                        : `${preview.count}/${minGroup}`
                    }
                  </div>
                </button>`;
            }).join('')}
          </div>
        </section>

        <!-- 2. HALL DE LA GARE (MARCHÉ PARTAGÉ) -->
        <section class="board-section" aria-label="Hall de la gare">
          <div class="section-head">
            <h2 class="section-title">
              🎫 Hall de la Gare (${g.hall.length}/${hallTarget})
            </h2>
            <span class="section-sub">
              ${
                ui.toolMode === 'refresh_hall' || ui.toolMode === 'regulator_refresh'
                  ? 'Cliquez les cartes du Hall à remplacer puis confirmez.'
                  : 'Cliquez une couleur pour accueillir TOUS les voyageurs de cette couleur.'
              }
            </span>
          </div>

          <div class="hall-wrapper">
            <div>
              <div class="hall-cards" id="hall-cards-row">
                ${
                  g.hall.length === 0
                    ? `<div class="calm-placeholder" style="width:100%">Le Hall est vide — dernier départ en cours.</div>`
                    : g.hall
                        .map((card) => {
                          const isLocked = lockedColor === card.color;
                          const isRefreshMode =
                            ui.toolMode === 'refresh_hall' || ui.toolMode === 'regulator_refresh';
                          const isSelected = isRefreshMode && ui.selectedIds.includes(card.id);
                          const pickPrev = getPickUpPreview(g, card.color);
                          const extra = [
                            !isRefreshMode && !ui.toolMode && pickPrev.canPickUp ? 'selectable' : '',
                            !isRefreshMode && !ui.toolMode && !pickPrev.canPickUp ? 'unaffordable' : '',
                            isRefreshMode ? 'selectable' : '',
                            isSelected ? 'selected-card' : '',
                          ]
                            .filter(Boolean)
                            .join(' ');
                          return renderPassengerCardHTML(card, {
                            compact: false,
                            extraClasses: extra,
                            dataAttrs: `data-hall-card="1"`,
                            locked: isLocked && !isRefreshMode,
                          });
                        })
                        .join('')
                }
              </div>
              <div id="hall-preview-bar" class="hall-preview-bar">
                Survolez un billet du Hall pour voir combien de voyageurs monteront sur <strong>${escapeHtml(activePlayer.name)}</strong>.
              </div>
            </div>

            <aside class="buffet-box" aria-label="Buffet des Seniors">
              <div>
                <div class="buffet-title">☕ Buffet de la Gare</div>
                <div class="buffet-count">${g.buffetSeniors.length} Senior${g.buffetSeniors.length > 1 ? 's' : ''}</div>
              </div>
              <div>
                <div class="buffet-bar" title="Progression vers +1 Jeton Entraide">
                  ${Array.from({ length: SENIORS_PER_TOKEN })
                    .map(
                      (_, i) => `<span class="buffet-dot ${i < g.seniorTokenProgress ? 'filled' : ''}"></span>`
                    )
                    .join('')}
                </div>
                <div class="buffet-hint" style="margin-top:0.35rem;">
                  Prochain ⚡ Entraide : ${g.seniorTokenProgress}/${SENIORS_PER_TOKEN} · Les Seniors ne prennent pas de place sur le quai !
                </div>
              </div>
            </aside>
          </div>
        </section>

        <!-- 3. QUAIS DES CHEFS DE QUAI -->
        <section aria-label="Quais d'embarquement">
          <div class="platforms-grid">
            ${g.players.map((p, idx) => renderPlatformCard(g, p, idx, platformCap)).join('')}
          </div>
        </section>
      </div>

      <!-- COLONNE DROITE : FEUILLE DE SERVICE -->
      <aside class="sidebar-stack">
        <!-- Objectifs Progressifs -->
        <section class="side-panel">
          <h2 class="side-title">
            <span>🎯 Objectifs Progressifs</span>
            <span class="section-sub">${g.milestonesDone.length}/${service.milestones.length}</span>
          </h2>
          <div class="milestones-list">
            ${service.milestones
              .map((m, idx) => {
                const prog = getMilestoneProgress(g, m);
                const pct = Math.round((prog.current / prog.target) * 100);
                return `
                  <div class="milestone-item ${prog.done ? 'done' : ''}">
                    <div class="milestone-head">
                      <span>${prog.done ? '✅' : `${idx + 1}.`} ${m.title}</span>
                      <span style="font-family:var(--font-mono);font-size:0.74rem;">${prog.current}/${prog.target}</span>
                    </div>
                    <div class="milestone-desc">${m.description}</div>
                    <div class="progress-track"><div class="progress-fill" style="width:${prog.done ? 100 : pct}%"></div></div>
                    <div class="milestone-reward">${prog.done ? 'Récompense obtenue' : `Récompense : ${m.rewardText}`}</div>
                  </div>`;
              })
              .join('')}
          </div>
        </section>

        <!-- Aléas Actifs -->
        <section class="side-panel">
          <h2 class="side-title">
            <span>⚠️ Aléas en Gare</span>
            <span class="section-sub">${g.activeCrises.length} actif${g.activeCrises.length > 1 ? 's' : ''}</span>
          </h2>
          <div class="crises-list">
            ${
              g.activeCrises.length === 0
                ? `<div class="calm-placeholder">Voies dégagées — aucun incident actif.</div>`
                : g.activeCrises
                    .map(
                      (cr) => `
                  <div class="crisis-card ${cr.remainingTurns <= 1 ? 'urgent' : ''}">
                    <div class="crisis-head">
                      <div class="crisis-title-wrap">
                        ${getEventIconSVG(cr.icon)}
                        <span>${cr.title}</span>
                      </div>
                      <span class="crisis-timer">⏱ ${cr.remainingTurns} t.</span>
                    </div>
                    <div class="crisis-text">${cr.effectText}${
                        cr.lockedColor ? ` (Billets <strong>${COLOR_BY_ID[cr.lockedColor].name}</strong>)` : ''
                      }</div>
                    <div class="crisis-resolve">✓ ${cr.resolveText}</div>
                    ${
                      cr.canResolveByToken > 0
                        ? `<button
                            class="btn btn-xs btn-brass"
                            data-resolve-crisis="${cr.uid}"
                            ${g.coopTokens < cr.canResolveByToken || g.pendingSkedaddle ? 'disabled' : ''}
                          >
                            ⚡ Résoudre maintenant (-${cr.canResolveByToken} Entraide)
                          </button>`
                        : ''
                    }
                  </div>`
                    )
                    .join('')
            }
          </div>
        </section>

        <!-- Boîte à outils Entraide Coop -->
        <section class="side-panel">
          <h2 class="side-title">
            <span>🤝 Actions d’Entraide</span>
            <span class="section-sub">⚡ ×${g.coopTokens}</span>
          </h2>
          <div class="coop-tools">
            <button
              id="btn-tool-transfer"
              class="btn btn-sm coop-tool-btn ${ui.toolMode?.startsWith('transfer') ? 'btn-active-mode' : ''}"
              ${g.coopTokens < 1 || g.status !== 'playing' || g.pendingSkedaddle ? 'disabled' : ''}
            >
              <div>
                <strong>Transfert de Quai</strong>
                <span class="coop-tool-desc">Déplacer 1 voyageur vers un autre quai</span>
              </div>
              <span>-1 ⚡</span>
            </button>
            <button
              id="btn-tool-refresh"
              class="btn btn-sm coop-tool-btn ${ui.toolMode === 'refresh_hall' ? 'btn-active-mode' : ''}"
              ${g.coopTokens < 1 || g.finalRound || g.status !== 'playing' || g.pendingSkedaddle ? 'disabled' : ''}
            >
              <div>
                <strong>Renouveler le Hall</strong>
                <span class="coop-tool-desc">Remplacer jusqu’à 3 billets du Hall</span>
              </div>
              <span>-1 ⚡</span>
            </button>
            <button
              id="btn-tool-calm"
              class="btn btn-sm coop-tool-btn"
              ${g.coopTokens < 1 || g.angryCount <= 0 || g.status !== 'playing' || g.pendingSkedaddle ? 'disabled' : ''}
            >
              <div>
                <strong>Apaiser 1 Mécontent</strong>
                <span class="coop-tool-desc">-1 Mécontent et +1 pt récupéré</span>
              </div>
              <span>-1 ⚡</span>
            </button>
          </div>
        </section>

        <!-- Journal de Gare -->
        <section class="side-panel">
          <h2 class="side-title"><span>📋 Journal de Gare</span></h2>
          <div class="log-list">
            ${g.log
              .slice(0, 12)
              .map(
                (entry) => `
                <div class="log-entry ${entry.tone}">
                  <span class="log-turn">T${entry.turn}</span>${escapeHtml(entry.text)}
                </div>`
              )
              .join('')}
          </div>
        </section>
      </aside>
    </div>

    ${g.pendingSkedaddle ? renderSkedaddleDrawer(g) : ''}
  `;

  bindGameEvents();
}

function renderToolBanner(g) {
  if (ui.toolMode === 'evacuate') {
    return `
      <div class="context-banner tool-mode">
        <span>🚪 Mode Évacuation : cliquez 1 à 3 voyageurs sur <strong>${escapeHtml(g.players[g.activePlayerIndex].name)}</strong> (${ui.selectedIds.length}/3 sélectionnés — +1 Mécontent par carte).</span>
        <div style="display:flex;gap:0.45rem;">
          <button id="btn-confirm-tool" class="btn btn-danger btn-sm" ${ui.selectedIds.length === 0 ? 'disabled' : ''}>
            Évacuer (${ui.selectedIds.length})
          </button>
          <button id="btn-cancel-tool" class="btn btn-sm">Annuler</button>
        </div>
      </div>`;
  }
  if (ui.toolMode === 'refresh_hall' || ui.toolMode === 'regulator_refresh') {
    const max = ui.toolMode === 'regulator_refresh' ? 2 : 3;
    const label = ui.toolMode === 'regulator_refresh' ? 'Régulation gratuite' : 'Entraide (-1 ⚡)';
    return `
      <div class="context-banner tool-mode">
        <span>🔄 ${label} : cliquez 1 à ${max} cartes du Hall à remplacer (${ui.selectedIds.length}/${max}).</span>
        <div style="display:flex;gap:0.45rem;">
          <button id="btn-confirm-tool" class="btn btn-brass btn-sm" ${ui.selectedIds.length === 0 ? 'disabled' : ''}>
            Remplacer (${ui.selectedIds.length})
          </button>
          <button id="btn-cancel-tool" class="btn btn-sm">Annuler</button>
        </div>
      </div>`;
  }
  if (ui.toolMode === 'transfer_pick') {
    return `
      <div class="context-banner tool-mode">
        <span>🔀 Transfert de Quai (-1 ⚡) : cliquez d’abord le voyageur à déplacer sur n’importe quel quai.</span>
        <button id="btn-cancel-tool" class="btn btn-sm">Annuler</button>
      </div>`;
  }
  if (ui.toolMode === 'transfer_target') {
    return `
      <div class="context-banner tool-mode">
        <span>🔀 Transfert de Quai : cliquez maintenant le <strong>quai de destination</strong> encadré en vert.</span>
        <button id="btn-cancel-tool" class="btn btn-sm">Annuler</button>
      </div>`;
  }
  return '';
}

function renderPlatformCard(g, player, idx, platformCap) {
  const isActive = idx === g.activePlayerIndex && g.status === 'playing';
  const role = ROLE_BY_ID[player.roleId];
  const isTransferTarget =
    ui.toolMode === 'transfer_target' &&
    ui.transferDraft &&
    ui.transferDraft.fromIdx !== idx &&
    player.cards.length < platformCap;

  // Comptage par type pour résumé rapide
  const counts = {};
  for (const c of player.cards) {
    counts[c.type] = (counts[c.type] || 0) + 1;
  }

  const capClass =
    player.cards.length >= platformCap ? 'full' : player.cards.length >= platformCap - 2 ? 'near-full' : '';

  const slotsHTML = [];
  for (let s = 0; s < 10; s += 1) {
    const card = player.cards[s];
    if (card) {
      const canSelectEvac = ui.toolMode === 'evacuate' && isActive;
      const canSelectTransfer = ui.toolMode === 'transfer_pick';
      const isSelected =
        (canSelectEvac && ui.selectedIds.includes(card.id)) ||
        (ui.toolMode === 'transfer_target' && ui.transferDraft?.cardId === card.id);
      const extra = [
        canSelectEvac || canSelectTransfer ? 'selectable' : '',
        isSelected ? 'selected-card' : '',
      ]
        .filter(Boolean)
        .join(' ');
      slotsHTML.push(
        renderPassengerCardHTML(card, {
          compact: true,
          extraClasses: extra,
          dataAttrs: `data-platform-card="1" data-owner-idx="${idx}"`,
        })
      );
    } else {
      const cappedOut = s >= platformCap;
      slotsHTML.push(
        `<div class="slot-empty ${cappedOut ? 'capped-out' : ''}">${cappedOut ? '✕' : s + 1}</div>`
      );
    }
  }

  return `
    <article
      class="platform-card ${isActive ? 'active-platform' : ''} ${isTransferTarget ? 'transfer-target' : ''}"
      data-platform-idx="${idx}"
    >
      <div class="platform-header">
        <div class="platform-title-wrap">
          <div class="platform-name-line">
            <span class="platform-name">${escapeHtml(player.name)}</span>
            ${isActive ? `<span class="turn-badge">Tour actif</span>` : ''}
          </div>
          <span class="role-chip" title="${escapeHtml(role.fullDesc)}">
            ${role.name} · ${role.shortDesc}
          </span>
        </div>
        <span class="platform-cap ${capClass}">${player.cards.length}/${platformCap}</span>
      </div>

      <div class="platform-slots">${slotsHTML.join('')}</div>

      <div class="platform-footer">
        <div class="type-summary-pills">
          ${Object.entries(counts)
            .map(([tId, cnt]) => {
              const t = TYPE_BY_ID[tId];
              return `<span class="mini-stat-pill ${cnt >= 2 ? 'ready' : ''}">${t.name} ×${cnt}</span>`;
            })
            .join('') || `<span class="section-sub">Quai vide (+4 pts en fin de service)</span>`}
        </div>

        ${
          isActive && !g.pendingSkedaddle
            ? `<div class="platform-actions">
                ${
                  player.roleId === 'regulateur' && player.regulatorCharged && !g.finalRound
                    ? `<button
                        id="btn-regulator-power"
                        class="btn btn-xs btn-brass ${ui.toolMode === 'regulator_refresh' ? 'btn-active-mode' : ''}"
                        title="Remplacer gratuitement 2 cartes du Hall"
                      >
                        🔄 Régulation (Gratuit)
                      </button>`
                    : ''
                }
                ${
                  !g.finalRound && player.cards.length > 0
                    ? `<button
                        id="btn-evacuate-mode"
                        class="btn btn-xs ${ui.toolMode === 'evacuate' ? 'btn-danger' : ''}"
                        title="Évacuer 1 à 3 voyageurs (+1 Mécontent chacun)"
                      >
                        🚪 Évacuer
                      </button>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>
    </article>
  `;
}

function renderSkedaddleDrawer(g) {
  const sk = g.pendingSkedaddle;
  const dest = DEST_BY_ID[sk.destId];
  return `
    <div class="skedaddle-drawer" role="region" aria-label="Correspondance Express">
      <div class="skedaddle-head">
        <div>
          <strong style="color:var(--brass-bright);font-family:var(--font-display);font-size:1.05rem;">
            ⚡ Correspondance Express — Train ${dest.name} !
          </strong>
          <div style="font-size:0.8rem;opacity:0.85;">
            Chaque autre quai peut faire embarquer jusqu’à <strong>${sk.maxPerAlly}</strong> voyageur${sk.maxPerAlly > 1 ? 's' : ''} compatible${sk.maxPerAlly > 1 ? 's' : ''} (+2 pts chacun et libère 1 place !).
          </div>
        </div>
        <button id="btn-finish-skedaddle" class="btn btn-brass btn-sm">Terminer les correspondances →</button>
      </div>

      <div class="skedaddle-allies">
        ${sk.eligibleAllies
          .map((allyIdx) => {
            const ally = g.players[allyIdx];
            const used = sk.takenByPlayer[allyIdx] || 0;
            const remaining = sk.maxPerAlly - used;
            const cards = getEligibleSkedaddleCards(ally, dest, sk.matchColors);
            return `
              <div class="skedaddle-ally-box">
                <div class="skedaddle-ally-name">
                  <span>${escapeHtml(ally.name)}</span>
                  <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--brass-bright);">
                    ${remaining > 0 ? `${remaining} possible${remaining > 1 ? 's' : ''}` : 'Fait ✓'}
                  </span>
                </div>
                <div class="skedaddle-cards">
                  ${
                    remaining <= 0 || cards.length === 0
                      ? `<span style="font-size:0.76rem;opacity:0.7;">Aucun autre embarquement</span>`
                      : cards
                          .map((c) =>
                            renderPassengerCardHTML(c, {
                              compact: true,
                              extraClasses: 'selectable skedaddle-card-btn',
                              dataAttrs: `data-skedaddle-ally="${allyIdx}" data-skedaddle-card="${c.id}"`,
                            })
                          )
                          .join('')
                  }
                </div>
              </div>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

function bindGameEvents() {
  const g = ui.game;

  // Boutons barre supérieure
  document.getElementById('btn-undo')?.addEventListener('click', () => {
    const res = undoLastAction(g);
    if (res.ok) {
      ui.game = res.state;
      resetToolMode();
      render();
      showToast(res.message);
    }
  });

  document.getElementById('btn-rules-ingame')?.addEventListener('click', () => {
    ui.rulesOpen = true;
    renderModals();
  });

  document.getElementById('btn-sound-ingame')?.addEventListener('click', () => {
    settings.sound = !settings.sound;
    sfx.setEnabled(settings.sound);
    saveSettings(settings);
    render();
  });

  document.getElementById('btn-back-lobby')?.addEventListener('click', () => {
    resetToolMode();
    ui.screen = 'lobby';
    render();
  });

  // Bannières Victoire / Final Round
  document.getElementById('btn-claim-win')?.addEventListener('click', () => {
    const res = claimEarlyVictory(g);
    playFeedback(res);
    render();
  });

  document.getElementById('btn-keep-playing')?.addEventListener('click', () => {
    dismissEarlyVictoryBanner(g);
    render();
  });

  document.getElementById('btn-pass-final')?.addEventListener('click', () => {
    const res = passFinalTurn(g);
    playFeedback(res);
    render();
  });

  // Bannières de mode Outil (Confirmer / Annuler)
  document.getElementById('btn-cancel-tool')?.addEventListener('click', () => {
    resetToolMode();
    render();
  });

  document.getElementById('btn-confirm-tool')?.addEventListener('click', () => {
    if (ui.toolMode === 'evacuate') {
      const res = evacuatePassengers(g, ui.selectedIds);
      resetToolMode();
      playFeedback(res);
      render();
    } else if (ui.toolMode === 'refresh_hall' || ui.toolMode === 'regulator_refresh') {
      const res = useRefreshHall(g, ui.selectedIds, ui.toolMode === 'regulator_refresh');
      resetToolMode();
      playFeedback(res);
      render();
    }
  });

  // Destinations (Expédier un train + survol mettant en valeur les voyageurs correspondants)
  document.querySelectorAll('[data-dispatch-dest]').forEach((btn) => {
    const destId = btn.dataset.dispatchDest;
    const destType = btn.dataset.destType;

    btn.addEventListener('mouseenter', () => {
      if (btn.disabled) return;
      const activePlat = document.querySelector(`.platform-card[data-platform-idx="${g.activePlayerIndex}"]`);
      if (!activePlat) return;
      if (destType !== 'express') {
        activePlat.querySelectorAll(`.ticket-card[data-type="${destType}"]`).forEach((c) => {
          c.classList.add('dispatch-match');
        });
      } else {
        const preview = getDispatchPreview(g, 'express');
        preview.cardIds.forEach((cid) => {
          activePlat.querySelector(`.ticket-card[data-card-id="${cid}"]`)?.classList.add('dispatch-match');
        });
      }
    });

    btn.addEventListener('mouseleave', () => {
      document.querySelectorAll('.ticket-card.dispatch-match').forEach((c) => c.classList.remove('dispatch-match'));
    });

    btn.addEventListener('click', () => {
      if (destId === 'express') {
        const activePlayer = g.players[g.activePlayerIndex];
        // S'il y a plusieurs cartes d'une même couleur, ouvrir le sélecteur Express ; sinon expédier directement !
        const colorCounts = {};
        activePlayer.cards.forEach((c) => {
          colorCounts[c.color] = (colorCounts[c.color] || 0) + 1;
        });
        const hasChoice = Object.values(colorCounts).some((cnt) => cnt > 1);
        if (hasChoice) {
          const prev = getDispatchPreview(g, 'express');
          ui.expressModal = { selectedIds: [...prev.cardIds] };
          renderModals();
          return;
        }
      }
      const res = dispatchTrain(g, destId);
      playFeedback(res);
      render();
    });
  });

  // Hall de la Gare : survol groupé par couleur + clic Accueillir ou Sélection Refresh
  const previewBar = document.getElementById('hall-preview-bar');
  const hallCards = document.querySelectorAll('[data-hall-card="1"]');
  const isRefreshMode = ui.toolMode === 'refresh_hall' || ui.toolMode === 'regulator_refresh';

  hallCards.forEach((cardBtn) => {
    const colorId = cardBtn.dataset.color;
    const cardId = cardBtn.dataset.cardId;

    cardBtn.addEventListener('mouseenter', () => {
      if (isRefreshMode || ui.toolMode) return;
      hallCards.forEach((other) => {
        if (other.dataset.color === colorId) other.classList.add('color-hover-match');
      });
      if (previewBar) {
        const p = getPickUpPreview(g, colorId);
        const col = COLOR_BY_ID[colorId];
        if (p.canPickUp) {
          const detail = [];
          if (p.regularsCount > 0) detail.push(`${p.regularsCount} sur le quai`);
          if (p.seniorsCount > 0) detail.push(`${p.seniorsCount} Senior(s) au Buffet`);
          previewBar.innerHTML = `<span class="preview-pill ok">${col.symbol} Accueillir ${col.name} : ${detail.join(' + ')}</span>`;
        } else {
          previewBar.innerHTML = `<span class="preview-pill err">${col.symbol} ${col.name} : ${p.reason}</span>`;
        }
      }
    });

    cardBtn.addEventListener('mouseleave', () => {
      hallCards.forEach((other) => other.classList.remove('color-hover-match'));
      if (previewBar && !ui.toolMode) {
        previewBar.innerHTML = `Survolez un billet du Hall pour voir combien de voyageurs monteront sur <strong>${escapeHtml(g.players[g.activePlayerIndex].name)}</strong>.`;
      }
    });

    cardBtn.addEventListener('click', () => {
      if (isRefreshMode) {
        const max = ui.toolMode === 'regulator_refresh' ? 2 : 3;
        if (ui.selectedIds.includes(cardId)) {
          ui.selectedIds = ui.selectedIds.filter((id) => id !== cardId);
        } else if (ui.selectedIds.length < max) {
          ui.selectedIds.push(cardId);
        }
        render();
        return;
      }
      if (ui.toolMode) return;
      const res = pickUpColor(g, colorId);
      playFeedback(res);
      render();
    });
  });

  // Cartes sur les quais (pour Évacuation ou Transfert)
  document.querySelectorAll('[data-platform-card="1"]').forEach((cardBtn) => {
    cardBtn.addEventListener('click', (e) => {
      const ownerIdx = Number(cardBtn.dataset.ownerIdx);
      const cardId = cardBtn.dataset.cardId;

      if (ui.toolMode === 'evacuate' && ownerIdx === g.activePlayerIndex) {
        e.stopPropagation();
        if (ui.selectedIds.includes(cardId)) {
          ui.selectedIds = ui.selectedIds.filter((id) => id !== cardId);
        } else if (ui.selectedIds.length < 3) {
          ui.selectedIds.push(cardId);
        }
        render();
      } else if (ui.toolMode === 'transfer_pick') {
        e.stopPropagation();
        ui.transferDraft = { fromIdx: ownerIdx, cardId };
        ui.toolMode = 'transfer_target';
        render();
      }
    });
  });

  // Clic sur un quai cible pour Transfert
  document.querySelectorAll('.platform-card.transfer-target').forEach((platEl) => {
    platEl.addEventListener('click', () => {
      if (ui.toolMode !== 'transfer_target' || !ui.transferDraft) return;
      const toIdx = Number(platEl.dataset.platformIdx);
      const res = useTransferPassenger(g, ui.transferDraft.fromIdx, ui.transferDraft.cardId, toIdx);
      resetToolMode();
      playFeedback(res);
      render();
    });
  });

  // Boutons Évacuer & Régulateur
  document.getElementById('btn-evacuate-mode')?.addEventListener('click', () => {
    if (ui.toolMode === 'evacuate') {
      resetToolMode();
    } else {
      resetToolMode();
      ui.toolMode = 'evacuate';
    }
    render();
  });

  document.getElementById('btn-regulator-power')?.addEventListener('click', () => {
    if (ui.toolMode === 'regulator_refresh') {
      resetToolMode();
    } else {
      resetToolMode();
      ui.toolMode = 'regulator_refresh';
    }
    render();
  });

  // Actions d'Entraide
  document.getElementById('btn-tool-transfer')?.addEventListener('click', () => {
    if (ui.toolMode?.startsWith('transfer')) {
      resetToolMode();
    } else {
      resetToolMode();
      ui.toolMode = 'transfer_pick';
    }
    render();
  });

  document.getElementById('btn-tool-refresh')?.addEventListener('click', () => {
    if (ui.toolMode === 'refresh_hall') {
      resetToolMode();
    } else {
      resetToolMode();
      ui.toolMode = 'refresh_hall';
    }
    render();
  });

  document.getElementById('btn-tool-calm')?.addEventListener('click', () => {
    resetToolMode();
    const res = useCalmAngry(g);
    playFeedback(res);
    render();
  });

  // Résolution crise via Entraide
  document.querySelectorAll('[data-resolve-crisis]').forEach((btn) => {
    btn.addEventListener('click', () => {
      resetToolMode();
      const res = useTokenResolveCrisis(g, btn.dataset.resolveCrisis);
      playFeedback(res);
      render();
    });
  });

  // Correspondance Express (Skedaddle)
  document.querySelectorAll('[data-skedaddle-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const allyIdx = Number(btn.dataset.skedaddleAlly);
      const cardId = btn.dataset.skedaddleCard;
      const res = performSkedaddle(g, allyIdx, cardId);
      playFeedback(res);
      render();
    });
  });

  document.getElementById('btn-finish-skedaddle')?.addEventListener('click', () => {
    const res = finishSkedaddle(g);
    playFeedback(res);
    render();
  });
}

// ==========================================================================
// MODALES (DILEMMES, NOUVELLES CRISES, EXPRESS, RÈGLES, FIN DE SERVICE)
// ==========================================================================

function renderModals() {
  const g = ui.game;

  // 1. Livret de règles (prioritaire si ouvert)
  if (ui.rulesOpen) {
    renderRulesModal();
    return;
  }

  if (ui.screen !== 'game' || !g) {
    modalRoot.innerHTML = '';
    return;
  }

  // 2. Fin de partie (Victoire / Défaite)
  if (g.status === 'won' || g.status === 'lost') {
    renderEndGameModal(g);
    return;
  }

  // 3. Événement Dilemme en attente
  if (g.pendingDilemma) {
    renderDilemmaModal(g);
    return;
  }

  // 4. Nouvelle Crise apparue
  if (g.pendingCrisisNotice) {
    renderCrisisNoticeModal(g);
    return;
  }

  // 5. Sélecteur Intercités Express
  if (ui.expressModal) {
    renderExpressModal(g);
    return;
  }

  modalRoot.innerHTML = '';
}

function renderDilemmaModal(g) {
  const ev = g.pendingDilemma;
  sfx.eventAlert();
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(ev.title)}">
        <div class="modal-header">
          <div style="display:flex;gap:0.7rem;align-items:center;">
            ${getEventIconSVG(ev.icon)}
            <div>
              <div class="modal-eyebrow">Événement Aléatoire · Décision d’Équipe</div>
              <h2 class="modal-title">${ev.title}</h2>
            </div>
          </div>
        </div>
        <p class="modal-flavor">${ev.flavor}</p>
        <div class="dilemma-choices">
          ${ev.choices
            .map((ch) => {
              const disabled = ch.requiresToken && g.coopTokens < ch.requiresToken;
              return `
                <button class="choice-card" data-dilemma-choice="${ch.id}" ${disabled ? 'disabled' : ''}>
                  <span class="choice-label">${ch.label}</span>
                  <span class="choice-detail">${ch.detail}</span>
                  ${disabled ? `<span style="color:var(--danger);font-size:0.72rem;font-weight:700;">Jetons Entraide insuffisants</span>` : ''}
                </button>`;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-dilemma-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = resolveDilemma(g, btn.dataset.dilemmaChoice);
      playFeedback(res);
      render();
    });
  });
}

function renderCrisisNoticeModal(g) {
  const cr = g.pendingCrisisNotice;
  sfx.eventAlert();
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(cr.title)}">
        <div class="modal-header">
          <div style="display:flex;gap:0.7rem;align-items:center;">
            ${getEventIconSVG(cr.icon)}
            <div>
              <div class="modal-eyebrow">⚠️ Nouvel Aléa en Gare · ${cr.turns} tours</div>
              <h2 class="modal-title">${cr.title}</h2>
            </div>
          </div>
        </div>
        <p class="modal-flavor">${cr.flavor}</p>
        <div class="score-breakdown">
          <div><strong>Effet :</strong> ${cr.effectText}${
            cr.lockedColor ? ` (Billets <strong>${COLOR_BY_ID[cr.lockedColor].name}</strong>)` : ''
          }</div>
          <div style="color:var(--ok);"><strong>Résolution :</strong> ${cr.resolveText}</div>
          <div><strong>Récompense :</strong> +${cr.rewardScore} pts${cr.rewardTokens ? ` &amp; +${cr.rewardTokens} Entraide ⚡` : ''}</div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="btn-ack-crisis" class="btn btn-primary">Compris, gérons l’incident !</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-ack-crisis')?.addEventListener('click', () => {
    dismissCrisisNotice(g);
    render();
  });
}

function renderExpressModal(g) {
  const player = g.players[g.activePlayerIndex];
  const minGroup = getMinGroupForDestination(g, 'express', player);
  const selected = ui.expressModal.selectedIds;
  const selectedCards = selected.map((id) => player.cards.find((c) => c.id === id)).filter(Boolean);
  const selectedColors = new Set(selectedCards.map((c) => c.color));
  const dest = DEST_BY_ID.express;
  const count = selectedCards.length;
  const basePts = count >= minGroup ? dest.scoring[Math.min(count, 5)] || 0 : 0;
  const roleBonus = count >= minGroup && player.roleId === 'aiguilleur' ? 3 : 0;

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Composer l'Intercités Express">
        <div class="modal-header">
          <div>
            <div class="modal-eyebrow">Train Intercités Express (IC-99)</div>
            <h2 class="modal-title">Choisissez vos voyageurs (${count}/5)</h2>
          </div>
          <button id="btn-close-express" class="btn btn-xs">✕</button>
        </div>
        <p class="modal-flavor">
          Sélectionnez entre <strong>${minGroup} et 5 voyageurs de couleurs toutes différentes</strong>.
          Astuce : embarquez vos voyageurs isolés pour préserver vos grands groupes de même type !
        </p>
        <div class="express-picker-grid">
          ${player.cards
            .map((card) => {
              const isSel = selected.includes(card.id);
              const colorTaken = !isSel && selectedColors.has(card.color);
              return renderPassengerCardHTML(card, {
                compact: false,
                extraClasses: `selectable ${isSel ? 'selected-card' : ''} ${colorTaken ? 'unaffordable' : ''}`,
                dataAttrs: `data-express-pick="${card.id}"`,
              });
            })
            .join('')}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
          <span style="font-weight:700;">
            ${
              count >= minGroup
                ? `Gain : +${basePts + roleBonus} pts${roleBonus ? ' (dont +3 Aiguilleur)' : ''}`
                : `Sélectionnez au moins ${minGroup} couleurs différentes`
            }
          </span>
          <div style="display:flex;gap:0.5rem;">
            <button id="btn-cancel-express" class="btn btn-sm">Annuler</button>
            <button id="btn-confirm-express" class="btn btn-ok btn-sm" ${count < minGroup ? 'disabled' : ''}>
              Expédier l’Intercités (+${basePts + roleBonus} pts)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-express')?.addEventListener('click', () => {
    ui.expressModal = null;
    renderModals();
  });
  document.getElementById('btn-cancel-express')?.addEventListener('click', () => {
    ui.expressModal = null;
    renderModals();
  });

  document.querySelectorAll('[data-express-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.expressPick;
      const card = player.cards.find((c) => c.id === cid);
      if (!card) return;
      if (selected.includes(cid)) {
        ui.expressModal.selectedIds = selected.filter((id) => id !== cid);
      } else {
        // Remplace automatiquement une éventuelle carte déjà choisie de la même couleur
        const filtered = selected.filter((id) => {
          const other = player.cards.find((c) => c.id === id);
          return other && other.color !== card.color;
        });
        if (filtered.length < 5) {
          filtered.push(cid);
          ui.expressModal.selectedIds = filtered;
        }
      }
      renderModals();
    });
  });

  document.getElementById('btn-confirm-express')?.addEventListener('click', () => {
    const ids = [...ui.expressModal.selectedIds];
    ui.expressModal = null;
    const res = dispatchTrain(g, 'express', ids);
    playFeedback(res);
    render();
  });
}

function renderEndGameModal(g) {
  const service = SERVICE_BY_ID[g.serviceId];
  const won = g.status === 'won';
  const nextService = SERVICES.find((s) => s.number === service.number + 1);
  const b = g.scoreBreakdown;

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Bilan de fin de service">
        <div class="modal-header">
          <div>
            <div class="modal-eyebrow" style="color:${won ? 'var(--ok)' : 'var(--danger)'}">
              ${won ? 'Service 0' + service.number + ' Accompli !' : 'Fin de Service · Échec'}
            </div>
            <h2 class="modal-title">${won ? 'Bravo, Chefs de Quai !' : 'La Gare a été débordée'}</h2>
          </div>
        </div>

        ${
          won
            ? `<div class="stars-display" aria-label="${g.earnedStars} étoiles sur 3">
                ${'★'.repeat(g.earnedStars || 1)}${'☆'.repeat(3 - (g.earnedStars || 1))}
              </div>`
            : `<p class="modal-flavor" style="color:var(--danger);font-weight:600;">${escapeHtml(g.lossReason || '')}</p>`
        }

        <div class="score-breakdown">
          <div class="score-row"><span>🚆 Trains expédiés (${g.stats.trainsDispatched})</span><strong>+${b.trains} pts</strong></div>
          <div class="score-row"><span>☕ Buffet des Seniors (${g.buffetSeniors.length})</span><strong>+${b.seniors} pts</strong></div>
          <div class="score-row"><span>⚡ Correspondances (${g.stats.skedaddles})</span><strong>+${b.skedaddles} pts</strong></div>
          <div class="score-row"><span>🎲 Bonus Aléas résolus (${g.stats.crisesResolved})</span><strong>+${b.events} pts</strong></div>
          <div class="score-row"><span>🎯 Bonus Jalons</span><strong>+${b.milestones} pts</strong></div>
          <div class="score-row"><span>✨ Bonus Quais Vides</span><strong>+${b.emptyBonus} pts</strong></div>
          <div class="score-row"><span>😤 Voyageurs Mécontents (${g.angryCount})</span><strong>${b.angryPenalty} pts</strong></div>
          <div class="score-row total">
            <span>Score Final (Cible : ${service.targetScore} pts)</span>
            <span>${g.score} pts</span>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:0.55rem;flex-wrap:wrap;">
          <button id="btn-end-lobby" class="btn btn-sm">Menu principal</button>
          <button id="btn-end-replay" class="btn btn-brass btn-sm">↻ Rejouer ce Service</button>
          ${
            won && nextService
              ? `<button id="btn-end-next" class="btn btn-primary btn-sm">Service 0${nextService.number} : ${nextService.name} →</button>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-end-lobby')?.addEventListener('click', () => {
    ui.screen = 'lobby';
    render();
  });

  document.getElementById('btn-end-replay')?.addEventListener('click', () => {
    const playersConfig = g.players.map((p) => ({ name: p.name, roleId: p.roleId }));
    ui.game = createNewGame({ mode: g.mode, serviceId: g.serviceId, playersConfig });
    ui.resultSavedForGame = false;
    resetToolMode();
    sfx.trainDispatch();
    render();
  });

  document.getElementById('btn-end-next')?.addEventListener('click', () => {
    if (!nextService) return;
    ui.lobbyServiceId = nextService.id;
    const playersConfig = g.players.map((p) => ({ name: p.name, roleId: p.roleId }));
    ui.game = createNewGame({ mode: g.mode, serviceId: nextService.id, playersConfig });
    ui.resultSavedForGame = false;
    resetToolMode();
    sfx.trainDispatch();
    render();
  });
}

function renderRulesModal() {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="rules-backdrop">
      <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Livret de règles Gare & Quai">
        <div class="modal-header">
          <div>
            <div class="modal-eyebrow">Livret officiel · Jeu de cartes coopératif</div>
            <h2 class="modal-title">Gare &amp; Quai — Règles du jeu</h2>
          </div>
          <button id="btn-close-rules" class="btn btn-sm">Fermer ✕</button>
        </div>

        <div class="rules-tabs">
          <button class="btn btn-xs ${ui.rulesTab === 'quick' ? 'btn-primary' : ''}" data-rtab="quick">Règles rapides</button>
          <button class="btn btn-xs ${ui.rulesTab === 'roles' ? 'btn-primary' : ''}" data-rtab="roles">Rôles, Entraide &amp; Aléas</button>
          <button class="btn btn-xs ${ui.rulesTab === 'physical' ? 'btn-primary' : ''}" data-rtab="physical">Version jeu de cartes physique</button>
        </div>

        <div class="rules-body">
          ${
            ui.rulesTab === 'quick'
              ? `
            <div>
              <h3>Le cœur du jeu (inspiré de Bus &amp; Stop)</h3>
              <p style="margin:0.2rem 0 0;">
                Vous gérez ensemble une gare ferroviaire. Chaque <strong>carte Voyageur</strong> possède
                <strong>une Couleur de billet</strong> (5 couleurs) et <strong>un Profil</strong> (Affaires, Étudiant, Famille, Randonneur ou Senior).
                À votre tour, choisissez <strong>1 action principale</strong> :
              </p>
              <ul>
                <li><strong>Accueillir (par Couleur)</strong> : choisissez 1 couleur dans le Hall de la Gare et prenez <em>tous</em> les billets de cette couleur sur votre Quai (grille 5×2 = 10 places max). Le Hall est aussitôt recomplété.</li>
                <li><strong>Seniors Flâneurs ☕</strong> : ils ne prennent aucune place sur votre quai ! Ils vont directement au <em>Buffet de la Gare</em> (+1 pt immédiat ; tous les 3 Seniors, l’équipe gagne <strong>+1 Jeton Entraide ⚡</strong>).</li>
                <li><strong>Expédier un Train (par Profil ou Intercités)</strong> : embarquez tous vos voyageurs d’un même profil (min 2) vers leur destination, ou 3 à 5 voyageurs de <em>couleurs différentes</em> dans l’Intercités Express. Plus le groupe est grand, plus le barème explose (2→3, 3→6, 4→10, 5→15, 6→21, 7+→28 pts !).</li>
                <li><strong>Correspondance Express (Skedaddle coopératif)</strong> : dès qu’un quai expédie un train, chaque <em>autre quai</em> peut faire sauter au vol 1 voyageur correspondant pour <strong>+2 pts</strong> et libérer 1 place !</li>
                <li><strong>Évacuer (dernier recours)</strong> : libérez 1 à 3 places, mais chaque carte évacuée ajoute +1 Voyageur Mécontent (-1 pt). Si la limite de Mécontents est dépassée, c’est la grève générale (défaite).</li>
              </ul>
            </div>
            <div>
              <h3>Gagner un Service</h3>
              <p style="margin:0.2rem 0 0;">
                Validez les <strong>3 Jalons progressifs</strong> et atteignez le <strong>score cible</strong> avant la fin du Dernier Départ (quand la pioche s’épuise ou qu’il ne reste plus que 2 rames). Chaque quai totalement vide en fin de partie rapporte un <strong>Bonus Quai Vide (+4 pts)</strong> !
              </p>
            </div>
          `
              : ui.rulesTab === 'roles'
              ? `
            <div>
              <h3>Les 4 Rôles de Chefs de Quai</h3>
              <ul>
                ${ROLES.map((r) => `<li><strong>${r.name}</strong> : ${r.fullDesc}</li>`).join('')}
              </ul>
            </div>
            <div>
              <h3>Actions d’Entraide (coûte 1 Jeton ⚡, sans finir votre tour)</h3>
              <ul>
                <li><strong>Transfert de Quai</strong> : déplacez 1 voyageur d’un quai vers un autre pour compléter un Grand Train de 5 ou 6 voyageurs !</li>
                <li><strong>Renouveler le Hall</strong> : défaussez jusqu’à 3 cartes du Hall et repiochez.</li>
                <li><strong>Apaiser 1 Mécontent</strong> : retirez 1 Mécontent de la jauge d’alerte (+1 pt récupéré).</li>
                <li><strong>Intervention sur Aléa</strong> : certaines crises (Signalisation, Canicule, Bagage Oublié, Orage) peuvent être résolues directement en dépensant des jetons ⚡.</li>
              </ul>
            </div>
            <div>
              <h3>Aléas &amp; Objectifs progressifs</h3>
              <p style="margin:0.2rem 0 0;">
                Tous les 2 à 4 tours, une <strong>Carte Aléa</strong> est tirée : soit une <strong>Crise active</strong> avec compte à rebours (à résoudre en expédiant le train requis avant 0 tour), soit un <strong>Dilemme coopératif</strong> offrant deux options tactiques à l’équipe.
                Valider un Jalon octroie immédiatement une récompense d’équipe et recharge le pouvoir du Régulateur !
              </p>
            </div>
          `
              : `
            <div>
              <h3>Jouer à « Gare &amp; Quai » avec de vraies cartes (Kit Print &amp; Play A4)</h3>
              <p style="margin:0.2rem 0 0;">
                Toutes les cartes sont au format standard <strong>63 × 88 mm</strong> (9 cartes par page A4) et prêtes à imprimer avec plateaux, jetons et livret complet :
              </p>
              <div style="display:flex;gap:0.55rem;flex-wrap:wrap;margin:0.65rem 0;">
                <a href="./print.html" class="btn btn-brass btn-sm" style="text-decoration:none;">🖨️ Ouvrir les planches A4 (Cartes &amp; Plateaux)</a>
                <a href="./rules.html" class="btn btn-primary btn-sm" style="text-decoration:none;">📖 Ouvrir le Livret de Règles A4 (3 pages)</a>
              </div>
              <table class="rules-table" style="margin-top:0.4rem;">
                <thead>
                  <tr><th>Paquet</th><th>Quantité</th><th>Contenu</th></tr>
                </thead>
                <tbody>
                  <tr><td><strong>Cartes Voyageurs</strong></td><td>90 cartes</td><td>5 couleurs × 4 profils (×4 ex., repère <code>3–4J</code> sur la 4e copie) + 10 Seniors Flâneurs.</td></tr>
                  <tr><td><strong>Cartes « Alerte Aléa »</strong></td><td>9 cartes</td><td>Même dos que les Voyageurs : mélangées par tranches dans la pioche pour déclencher les Aléas sans compteur !</td></tr>
                  <tr><td><strong>Cartes Trains / Destinations</strong></td><td>21 cartes</td><td>4 Métropole, 4 Campus, 4 Littoral, 4 Alpin + 5 Intercités Express.</td></tr>
                  <tr><td><strong>Cartes Aléas</strong></td><td>14 cartes</td><td>8 Crises actives (piste Sablier <code>4→3→2→1→💥</code> imprimée) + 6 Dilemmes coopératifs.</td></tr>
                  <tr><td><strong>Services, Rôles &amp; Aides</strong></td><td>13 cartes</td><td>5 Services progressifs + 4 Rôles asymétriques + 4 Aides de jeu.</td></tr>
                  <tr><td><strong>Plateaux &amp; Jetons</strong></td><td>5 + 28</td><td>1 Plateau Gare Centrale + 4 Quais 5×2 + 28 jetons à découper.</td></tr>
                </tbody>
              </table>
            </div>
            <div>
              <h3>Gestion des événements aléatoires sur table</h3>
              <p style="margin:0.2rem 0 0;">
                Divisez la pioche Voyageurs en 5 à 9 paquets égaux (selon le Service) et mélangez 1 carte <strong>Alerte Aléa</strong> dans chacun.
                Dès qu’elle apparaît en remplissant le Hall, piochez 1 carte Aléa ! Chaque Crise possède sa propre piste <code>4–3–2–1–💥</code> pour avancer son Sablier d’un geste à chaque fin de tour.
              </p>
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-rules')?.addEventListener('click', () => {
    ui.rulesOpen = false;
    renderModals();
  });

  document.getElementById('rules-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'rules-backdrop') {
      ui.rulesOpen = false;
      renderModals();
    }
  });

  document.querySelectorAll('[data-rtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.rulesTab = btn.dataset.rtab;
      renderModals();
    });
  });
}

// Initialisation au chargement
render();
