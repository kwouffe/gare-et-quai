/**
 * Générateur de planches Print & Play A4 pour Gare & Quai.
 * Génère automatiquement toutes les cartes (63×88 mm, 9 par page), le Plateau Gare Centrale,
 * les 4 Plateaux Quais personnels, la Planche de Jetons et les Dos de cartes à partir de constants.js.
 */

import {
  TICKET_COLORS,
  REGULAR_TYPES,
  TYPE_BY_ID,
  DESTINATIONS,
  ROLES,
  SERVICES,
  EVENTS,
} from './constants.js';
import { getPassengerSVG, getDestinationSVG, getEventIconSVG } from './svg-art.js';

const rootEl = document.getElementById('pnp-root');
const pageCountEl = document.getElementById('pnp-page-count');

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function sheetWrap(section, title, pageLabel, innerHTML) {
  return `
    <section class="a4-sheet" data-section="${section}">
      <div class="sheet-meta">
        <span>GARE &amp; QUAI · PRINT &amp; PLAY A4 (100 %)</span>
        <span>${title}</span>
        <span>${pageLabel}</span>
      </div>
      ${innerHTML}
    </section>
  `;
}

// ==========================================================================
// 1. PLATEAUX & PLANCHE DE JETONS (4 PAGES A4)
// ==========================================================================

function renderCentralBoardSheet() {
  const html = `
    <div class="central-board">
      <div class="cb-banner">
        <div>
          <h1>Plateau Gare Centrale</h1>
          <span>Hall · Buffet des Seniors · Mécontents · Aléas · Score (0–120)</span>
        </div>
        <span>GARE &amp; QUAI</span>
      </div>

      <div class="board-box">
        <div class="board-box-title">
          <span>🎫 Hall de la Gare (5 voyageurs visibles)</span>
          <span class="board-box-sub">Posez les 5 cartes face visible · Avarie de Signalisation : 4 cartes max</span>
        </div>
        <div class="hall-slots-print">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) => `
            <div class="hall-slot-print">
              <strong>HALL ${n}</strong>
              ${n === 1 ? '<span style="font-size:6.2pt;margin-top:1.5mm;">← Bagage Oublié : verrouille cette couleur</span>' : ''}
              ${n === 5 ? '<span style="font-size:6.2pt;margin-top:1.5mm;">Fermé si Avarie Signalisation</span>' : ''}
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="cb-mid-row">
        <div class="board-box">
          <div class="board-box-title">
            <span>☕ Buffet des Seniors</span>
            <span class="board-box-sub">À 3 → +1 ⚡ Entraide !</span>
          </div>
          <div class="track-cells" style="grid-template-columns:repeat(4,1fr);">
            <div class="track-cell">0</div>
            <div class="track-cell">1</div>
            <div class="track-cell">2</div>
            <div class="track-cell accent">3 → +1 ⚡</div>
          </div>
          <div style="font-size:6.8pt;color:#555;margin-top:1.5mm;">
            Empilez ici les Seniors Flâneurs (+1 pt chacun ; Agent d’Accueil : +2 pts &amp; +2 cases) et les Correspondances (+2 pts).
          </div>
        </div>

        <div class="board-box">
          <div class="board-box-title">
            <span>😤 Jauge Voyageurs Mécontents</span>
            <span class="board-box-sub">-1 pt chacun · Défaite si &gt; Max</span>
          </div>
          <div class="track-cells" style="grid-template-columns:repeat(7,1fr);">
            <div class="track-cell">0</div>
            <div class="track-cell">1</div>
            <div class="track-cell">2</div>
            <div class="track-cell">3</div>
            <div class="track-cell">4<div style="font-size:5.5pt;font-weight:500;">S4–5</div></div>
            <div class="track-cell danger">5<div style="font-size:5.5pt;font-weight:500;">S2–3</div></div>
            <div class="track-cell danger">6<div style="font-size:5.5pt;font-weight:500;">S1</div></div>
          </div>
        </div>
      </div>

      <div class="board-box">
        <div class="board-box-title">
          <span>⚠️ Zone des Aléas Actifs (Maximum 2 Crises simultanées)</span>
          <span class="board-box-sub">Avancez le Sablier ⏱ d’une case à la fin de chaque tour</span>
        </div>
        <div class="crisis-zones-print">
          <div class="crisis-slot-print">
            <strong>CRISE ACTIVE #1</strong>
            <span>Posez la carte Crise ici avec son Sablier ⏱ sur la case de départ (3 ou 4)</span>
          </div>
          <div class="crisis-slot-print">
            <strong>CRISE ACTIVE #2</strong>
            <span>Si une 3e Crise est tirée, défaussez-la et piochez jusqu’à un Dilemme</span>
          </div>
        </div>
      </div>

      <div class="board-box">
        <div class="board-box-title">
          <span>🎯 Piste de Score d’Équipe (Dizaines + Unités)</span>
          <span class="board-box-sub">Utilisez les 2 marqueurs Score (ex. 50 + 6 = 56 pts)</span>
        </div>
        <div class="score-tracks-grid">
          <div class="track-cells" style="grid-template-columns:repeat(13,1fr);">
            ${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]
              .map((v) => `<div class="track-cell ${v >= 90 ? 'accent' : ''}" style="font-size:7.2pt;">${v}</div>`)
              .join('')}
          </div>
          <div class="track-cells" style="grid-template-columns:repeat(10,1fr);">
            ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
              .map((v) => `<div class="track-cell" style="font-size:7.5pt;">+${v}</div>`)
              .join('')}
          </div>
        </div>
      </div>

      <div class="board-box">
        <div class="board-box-title">
          <span>⏱ Horloge d’Aléas (Variante optionnelle sans cartes Alerte)</span>
          <span class="board-box-sub">Démarrez sur 4 (S1), 3 (S2–4) ou 2 (S5) · À 🎲 : tirez 1 Aléa !</span>
        </div>
        <div class="track-cells" style="grid-template-columns:repeat(5,1fr);">
          <div class="track-cell">4 (S1)</div>
          <div class="track-cell">3 (S2–4)</div>
          <div class="track-cell">2 (S5)</div>
          <div class="track-cell">1</div>
          <div class="track-cell danger">🎲 ALÉA !</div>
        </div>
      </div>
    </div>
  `;
  return sheetWrap('boards', 'Plateau Gare Centrale', 'Plateau 1 / 4', html);
}

function renderPlatformPairSheet(titleA, subA, titleB, subB, pageLabel) {
  const oneMat = (title, sub) => `
    <div class="platform-mat">
      <div class="pm-head">
        <h2>${title}</h2>
        <span>${sub} · Capacité : 10 places (8 si Canicule)</span>
      </div>
      <div class="pm-grid-5x2">
        ${Array.from({ length: 10 })
          .map(
            (_, idx) => `
          <div class="pm-slot ${idx >= 8 ? 'cap-warn' : ''}">
            <strong>${idx + 1}</strong>
            ${idx >= 8 ? '<span style="font-size:5.8pt;">Fermé si Canicule</span>' : ''}
          </div>`
          )
          .join('')}
      </div>
      <div class="pm-foot">
        <span>Accueillir : toutes les cartes d’1 couleur du Hall</span>
        <span>Expédier : 2+ d’1 profil OU 3–5 couleurs diff. (Express)</span>
        <span>Quai vide en fin de partie : +4 pts</span>
      </div>
    </div>
  `;

  const html = `
    <div class="platforms-sheet-wrap">
      ${oneMat(titleA, subA)}
      ${oneMat(titleB, subB)}
    </div>
  `;
  return sheetWrap('boards', `Plateaux Quais (${titleA} & ${titleB})`, pageLabel, html);
}

function renderTokensSheet() {
  const chip = (cls, icon, label, rect = false) => `
    <div class="token-chip ${rect ? 'rect' : ''}">
      <div class="token-chip-inner ${cls}">
        <span style="font-size:11pt;">${icon}</span>
        <span style="font-size:6.2pt;margin-top:0.5mm;">${label}</span>
      </div>
    </div>
  `;

  const html = `
    <div style="display:flex;flex-direction:column;gap:2.5mm;">
      <p style="margin:0;font-size:8pt;color:#555;">
        Astuce : collez cette page sur du carton fin (ex. boîte de céréales) avant de découper les jetons le long des pointillés.
      </p>

      <h3 class="tokens-section-title">Jetons Entraide ⚡ (8 ex.)</h3>
      <div class="tokens-grid">
        ${Array.from({ length: 8 }).map(() => chip('tok-entraide', '⚡', 'ENTRAIDE')).join('')}
      </div>

      <h3 class="tokens-section-title">Jetons Sabliers ⏱ (4 ex.) &amp; Marqueurs de Pistes (Score / Buffet / Mécontents / Verrou)</h3>
      <div class="tokens-grid">
        ${Array.from({ length: 4 }).map(() => chip('tok-timer', '⏱', 'SABLIER')).join('')}
        ${chip('tok-score', '10', 'DIZAINES')}
        ${chip('tok-score', '+1', 'UNITÉS')}
        ${chip('tok-entraide', '☕', 'BUFFET')}
        ${chip('tok-angry', '😤', 'MÉCONTENT')}
        ${chip('tok-lock', '🔒', 'BLOQUÉ')}
      </div>

      <h3 class="tokens-section-title">Jetons Jalon Validé ✓ (4 ex.) &amp; Pouvoirs / Chef de Gare</h3>
      <div class="tokens-grid">
        ${Array.from({ length: 4 }).map(() => chip('tok-reg', '✓', 'JALON')).join('')}
        ${chip('tok-chief', '🚆', 'CHEF DE GARE', true)}
        ${chip('tok-reg', '🔄', 'RÉGULATEUR CHARGÉ', true)}
        ${chip('tok-reg', '🔄', 'RÉGULATEUR CHARGÉ', true)}
      </div>

      <h3 class="tokens-section-title">Jetons Mécontents supplémentaires / Rappel (8 ex.)</h3>
      <div class="tokens-grid">
        ${Array.from({ length: 8 }).map(() => chip('tok-angry', '😤', '-1 PT')).join('')}
      </div>
    </div>
  `;
  return sheetWrap('boards', 'Planche de Jetons à découper', 'Plateau 4 / 4', html);
}

// ==========================================================================
// 2. CARTES VOYAGEURS (90) + CARTES ALERTE ALÉA (9) = 99 CARTES (11 PAGES EXACTES)
// ==========================================================================

function renderPassengerCard(card) {
  const type = TYPE_BY_ID[card.type];
  return `
    <div class="pnp-card pnp-passenger" data-color="${card.color.id}">
      <div class="pnp-card-inner">
        <div class="pnp-band">
          <span>${card.color.symbol} ${card.color.name.toUpperCase()}</span>
          <span>${card.color.short}</span>
        </div>
        <div class="pnp-card-body">
          ${getPassengerSVG(card.type, card.color.ink, '#FAF7F0')}
          <div class="pnp-passenger-type">${type.name}</div>
          <div class="pnp-passenger-sub">
            ${
              type.isSenior
                ? 'Ne prend pas de place sur le quai'
                : `Train : ${
                    card.type === 'business'
                      ? 'Métropole'
                      : card.type === 'student'
                      ? 'Campus'
                      : card.type === 'family'
                      ? 'Littoral'
                      : 'Alpin'
                  }`
            }
          </div>
          ${type.isSenior ? '<span class="pnp-senior-pill">☕ BUFFET +1 PT</span>' : ''}
        </div>
        <div class="pnp-card-foot">
          <span>${card.color.symbol} ${card.color.name}</span>
          ${card.only34P ? '<span class="badge-34p">3–4J</span>' : '<span>1–4J</span>'}
        </div>
      </div>
    </div>
  `;
}

function renderAlertTriggerCard(num) {
  return `
    <div class="pnp-card pnp-alert-trigger">
      <div class="pnp-card-inner">
        <div class="pnp-alert-top">⚠️ ALERTE ALÉA #${num}</div>
        <div class="pnp-alert-body">
          <div class="pnp-alert-badge">🔔</div>
          <div class="pnp-alert-title">Incident en Gare !</div>
          <ol class="pnp-alert-steps">
            <li>Mettez cette carte de côté et <strong>finissez de remplir le Hall</strong> avec la carte suivante.</li>
            <li>Piochez immédiatement <strong>1 carte du Paquet Aléas</strong> et appliquez-la !</li>
          </ol>
        </div>
        <div class="pnp-card-foot" style="background:#191e24;color:#f3d284;border-top-color:#3a434f;">
          <span>Mélanger dans la pioche</span>
          <span>Alerte ${num}/9</span>
        </div>
      </div>
    </div>
  `;
}

function renderPassengerSheets() {
  const allCards = [];

  // 80 voyageurs réguliers : 5 couleurs × 4 profils × 4 exemplaires (le 4e exemplaire porte le badge 3-4J)
  for (const color of TICKET_COLORS) {
    for (const type of REGULAR_TYPES) {
      for (let copy = 1; copy <= 4; copy += 1) {
        allCards.push(
          renderPassengerCard({
            color,
            type: type.id,
            only34P: copy === 4,
          })
        );
      }
    }
  }

  // 10 Seniors Flâneurs : 2 par couleur
  for (const color of TICKET_COLORS) {
    for (let s = 1; s <= 2; s += 1) {
      allCards.push(
        renderPassengerCard({
          color,
          type: 'senior',
          only34P: false,
        })
      );
    }
  }

  // 9 Cartes Alerte Aléa (même dos que les Voyageurs -> total 99 cartes = 11 pages exactes !)
  for (let a = 1; a <= 9; a += 1) {
    allCards.push(renderAlertTriggerCard(a));
  }

  const pages = chunk(allCards, 9);
  return pages
    .map((group, idx) =>
      sheetWrap(
        'passengers',
        idx < 10 ? 'Cartes Voyageurs (Dos Voyageur)' : 'Cartes Seniors & Alertes Aléa (Dos Voyageur)',
        `Voyageurs ${idx + 1} / ${pages.length}`,
        `<div class="cards-grid-3x3">${group.join('')}</div>`
      )
    )
    .join('');
}

// ==========================================================================
// 3. CARTES TRAINS / DESTINATIONS (21 CARTES = 3 PAGES A4)
// ==========================================================================

function renderTrainCard(dest, copyIdx, totalCopies) {
  const reqText =
    dest.kind === 'type'
      ? `2+ ${TYPE_BY_ID[dest.passengerType].plural}`
      : '3 à 5 couleurs différentes';
  const scoringCells = Object.entries(dest.scoring)
    .filter(([k]) => dest.kind === 'type' || Number(k) >= 3)
    .map(([cnt, pts]) => `<div class="pnp-ladder-cell">${cnt}${cnt === '7' ? '+' : ''} → ${pts}p</div>`)
    .join('');

  return `
    <div class="pnp-card">
      <div class="pnp-card-inner">
        <div class="pnp-dest-head" style="background:${dest.accent};">
          <span>${dest.lineCode}</span>
          <span>Rame ${copyIdx}/${totalCopies}</span>
        </div>
        <div class="pnp-dest-body">
          ${getDestinationSVG(dest.id)}
          <div>
            <div class="pnp-dest-title">${dest.name}</div>
            <div class="pnp-dest-req">${reqText}</div>
          </div>
          <div class="pnp-ladder-grid" style="${dest.kind === 'express' ? 'grid-template-columns:repeat(3,1fr);' : ''}">
            ${scoringCells}
          </div>
          <div style="font-size:6.3pt;color:#555;">
            Glissez les voyageurs embarqués sous cette carte · Correspondance : +2 pts/allié
          </div>
        </div>
        <div class="pnp-card-foot">
          <span>${dest.subtitle}</span>
          ${dest.id === 'express' && copyIdx === 5 ? '<span class="badge-34p">3–4J</span>' : '<span>TRAIN</span>'}
        </div>
      </div>
    </div>
  `;
}

function renderTrainSheets() {
  const cards = [];
  for (const dest of DESTINATIONS) {
    for (let i = 1; i <= dest.baseStock; i += 1) {
      cards.push(renderTrainCard(dest, i, dest.baseStock));
    }
  }
  const pages = chunk(cards, 9);
  return pages
    .map((group, idx) =>
      sheetWrap(
        'trains',
        'Cartes Trains / Destinations (Dos Train)',
        `Trains ${idx + 1} / ${pages.length}`,
        `<div class="cards-grid-3x3">${group.join('')}</div>`
      )
    )
    .join('');
}

// ==========================================================================
// 4. CARTES ALÉAS (14 CARTES = 2 PAGES A4)
// ==========================================================================

function renderEventCard(ev) {
  const isMild = ev.pools.includes('mild');
  const tierBadge = isMild ? 'TOUS SERVICES' : 'INTENSE (S2–S5)';

  if (ev.kind === 'crisis') {
    const trackNums = ev.turns === 4 ? ['4', '3', '2', '1', '💥'] : ['—', '3', '2', '1', '💥'];
    return `
      <div class="pnp-card">
        <div class="pnp-card-inner">
          <div class="pnp-event-head crisis">
            <span>⚠️ CRISE · ${ev.turns} TOURS</span>
            <span>${tierBadge}</span>
          </div>
          <div class="pnp-event-body">
            <div class="pnp-event-title-row">
              ${getEventIconSVG(ev.icon)}
              <div class="pnp-event-title">${ev.title}</div>
            </div>
            <div class="pnp-event-flavor">${ev.flavor}</div>
            <div class="pnp-event-box"><strong>Effet :</strong> ${ev.effectText}</div>
            <div class="pnp-event-box resolve">
              <strong>Résolution :</strong> ${ev.resolveText}<br/>
              <strong>Gain :</strong> +${ev.rewardScore} pts${ev.rewardTokens ? ` &amp; +${ev.rewardTokens} ⚡` : ''}
            </div>
            <div class="pnp-countdown-track">
              ${trackNums
                .map((lbl, i) => {
                  const isStart = (ev.turns === 4 && i === 0) || (ev.turns === 3 && i === 1);
                  const isBoom = lbl === '💥';
                  return `<div class="pnp-cd-cell ${isStart ? 'start' : ''} ${isBoom ? 'boom' : ''}">${lbl}</div>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Dilemme coopératif
  return `
    <div class="pnp-card">
      <div class="pnp-card-inner">
        <div class="pnp-event-head dilemma">
          <span>🎲 DILEMME COOP</span>
          <span>${tierBadge}</span>
        </div>
        <div class="pnp-event-body">
          <div class="pnp-event-title-row">
            ${getEventIconSVG(ev.icon)}
            <div class="pnp-event-title">${ev.title}</div>
          </div>
          <div class="pnp-event-flavor">${ev.flavor}</div>
          <div class="pnp-event-box">
            <strong>Option A — ${ev.choices[0].label}</strong><br/>
            ${ev.choices[0].detail}
          </div>
          <div class="pnp-event-box">
            <strong>Option B — ${ev.choices[1].label}</strong><br/>
            ${ev.choices[1].detail}
          </div>
          <div style="margin-top:auto;font-family:var(--font-mono);font-size:6.2pt;color:#555;text-align:center;">
            Choisissez ensemble A ou B puis défaussez cette carte
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderEventSheets() {
  const cards = EVENTS.map((ev) => renderEventCard(ev));
  const pages = chunk(cards, 9);
  return pages
    .map((group, idx) =>
      sheetWrap(
        'events',
        'Cartes Aléas — Crises & Dilemmes (Dos Aléa)',
        `Aléas ${idx + 1} / ${pages.length}`,
        `<div class="cards-grid-3x3">${group.join('')}</div>`
      )
    )
    .join('');
}

// ==========================================================================
// 5. SERVICES (5), RÔLES (4) & AIDES DE JEU (4) = 2 PAGES A4
// ==========================================================================

function renderServiceCard(srv) {
  const alertCounts = { service_1: 5, service_2: 6, service_3: 7, service_4: 7, service_5: 9 };
  return `
    <div class="pnp-card">
      <div class="pnp-card-inner">
        <div class="pnp-info-head">
          <span>SERVICE 0${srv.number} · ${srv.difficulty.toUpperCase()}</span>
          <span>${'★'.repeat(srv.stars)}</span>
        </div>
        <div class="pnp-info-body">
          <div class="pnp-info-title">${srv.name}</div>
          <div class="pnp-service-specs">
            <span>🎯 ${srv.targetScore} pts</span>
            <span>😤 Max ${srv.maxAngry}</span>
            <span>⚡ ×${srv.startingTokens}</span>
            <span>⚠️ ${alertCounts[srv.id]} Alertes</span>
          </div>
          ${
            srv.startCrisis
              ? `<div style="font-size:6.6pt;color:var(--danger);font-weight:700;">Début : ${
                  srv.startCrisis === 'storm_line' ? 'Orage sur la Ligne actif !' : 'Avarie de Signalisation active !'
                }</div>`
              : ''
          }
          <ol class="pnp-milestones-mini">
            ${srv.milestones
              .map((m) => `<li><strong>${m.title} :</strong> ${m.description} <em>(${m.rewardText})</em></li>`)
              .join('')}
          </ol>
          <div style="margin-top:auto;font-family:var(--font-mono);font-size:6.2pt;color:#555;">
            Rang ★★ : ${srv.star2Score} pts · ★★★ : ${srv.star3Score} pts
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderRoleCard(role) {
  return `
    <div class="pnp-card">
      <div class="pnp-card-inner">
        <div class="pnp-info-head" style="background:${role.color};color:#fff;">
          <span>RÔLE CHEF DE QUAI</span>
          <span>${role.badge}</span>
        </div>
        <div class="pnp-info-body">
          <div class="pnp-info-title">${role.name}</div>
          <p style="margin:0;font-size:7.6pt;line-height:1.4;">${role.fullDesc}</p>
          <div style="margin-top:auto;border-top:0.35mm dashed #bbb;padding-top:1.5mm;font-size:6.6pt;color:#555;">
            ${
              role.id === 'regulateur'
                ? 'Posez votre jeton Pouvoir côté Chargé sur cette carte. Recharge à chaque Jalon validé !'
                : 'Pouvoir passif actif pendant toute la durée du Service.'
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPlayerAidCard(num) {
  return `
    <div class="pnp-card">
      <div class="pnp-card-inner">
        <div class="pnp-info-head">
          <span>AIDE DE JEU</span>
          <span>JOUEUR ${num}</span>
        </div>
        <div class="pnp-info-body" style="gap:1.1mm;font-size:6.6pt;">
          <strong>1. Entraide ⚡ (facultatif) :</strong>
          <div>• Transfert 1 voyageur entre quais (-1 ⚡)</div>
          <div>• Renouveler 1–3 billets du Hall (-1 ⚡)</div>
          <div>• Apaiser 1 Mécontent &amp; +1 pt (-1 ⚡)</div>
          <strong>2. Action Principale (1 au choix) :</strong>
          <div>• <strong>Accueillir :</strong> toutes les cartes d’1 couleur du Hall (Seniors ☕ → Buffet +1 pt, 3 → +1 ⚡).</div>
          <div>• <strong>Expédier :</strong> 2+ d’1 profil (2→3, 3→6, 4→10, 5→15, 6→21, 7+→28) OU Express 3–5 couleurs (4/8/14) + <strong>Correspondance alliés (+2 pts)</strong> !</div>
          <div>• <strong>Évacuer :</strong> 1–3 cartes (+1 😤, -1 pt chacun).</div>
          <strong>3. Fin de tour :</strong>
          <div>Vérifiez Jalons · Avancez chaque Sablier ⏱ de Crise vers 💥.</div>
        </div>
      </div>
    </div>
  `;
}

function renderMetaSheets() {
  const sheet1Cards = [
    ...SERVICES.map((s) => renderServiceCard(s)),
    ...ROLES.map((r) => renderRoleCard(r)),
  ];
  const sheet2Cards = [1, 2, 3, 4].map((n) => renderPlayerAidCard(n));

  return (
    sheetWrap(
      'meta',
      'Cartes Services (5) & Rôles (4)',
      'Services & Rôles 1 / 2',
      `<div class="cards-grid-3x3">${sheet1Cards.join('')}</div>`
    ) +
    sheetWrap(
      'meta',
      'Cartes Aides de jeu (4 exemplaires)',
      'Aides de jeu 2 / 2',
      `<div class="cards-grid-3x3">${sheet2Cards.join('')}</div>`
    )
  );
}

// ==========================================================================
// 6. DOS DE CARTES OPTIONNELS (3 PAGES MODÈLES POUR RECTO-VERSO)
// ==========================================================================

function renderBackSheet(cssClass, subtitle, title, copiesHint) {
  const cards = Array.from({ length: 9 })
    .map(
      () => `
      <div class="pnp-card">
        <div class="pnp-back-inner ${cssClass}">
          <div class="pnp-back-emblem">
            <strong>Gare &amp; Quai</strong>
            <span>${subtitle}</span>
          </div>
        </div>
      </div>`
    )
    .join('');
  return sheetWrap('backs', `${title} (${copiesHint})`, 'Dos Recto-Verso', `<div class="cards-grid-3x3">${cards}</div>`);
}

function renderBackSheets() {
  return (
    renderBackSheet('pnp-back-passenger', 'VOYAGEUR', 'Dos Voyageurs & Alertes', 'Imprimer ×11 en recto-verso') +
    renderBackSheet('pnp-back-train', 'TRAIN / VOIE', 'Dos Trains & Destinations', 'Imprimer ×3 en recto-verso') +
    renderBackSheet('pnp-back-event', 'ALÉA EN GARE', 'Dos Cartes Aléas', 'Imprimer ×2 en recto-verso')
  );
}

// ==========================================================================
// ASSEMBLAGE & FILTRES INTERACTIFS
// ==========================================================================

function buildAllSheets() {
  rootEl.innerHTML = [
    renderCentralBoardSheet(),
    renderPlatformPairSheet('Quai 1 — Quai Nord', 'Solo / Joueur 1', 'Quai 2 — Quai Sud', 'Solo / Joueur 2', 'Plateau 2 / 4'),
    renderPlatformPairSheet('Quai 3 — Voie Est', 'Coop 3–4 Joueurs', 'Quai 4 — Voie Ouest', 'Coop 4 Joueurs', 'Plateau 3 / 4'),
    renderTokensSheet(),
    renderPassengerSheets(),
    renderTrainSheets(),
    renderEventSheets(),
    renderMetaSheets(),
    renderBackSheets(),
  ].join('');

  applyFilters();
}

function applyFilters() {
  const activeSections = new Set();
  document.querySelectorAll('#pnp-filters input[data-section]').forEach((cb) => {
    if (cb.checked) activeSections.add(cb.dataset.section);
  });

  let visibleCount = 0;
  document.querySelectorAll('.a4-sheet').forEach((sheet) => {
    const show = activeSections.has(sheet.dataset.section);
    sheet.classList.toggle('hidden-sheet', !show);
    if (show) visibleCount += 1;
  });

  if (pageCountEl) {
    pageCountEl.textContent = `${visibleCount} page${visibleCount > 1 ? 's' : ''} A4 sélectionnée${visibleCount > 1 ? 's' : ''}`;
  }
}

document.querySelectorAll('#pnp-filters input[data-section]').forEach((cb) => {
  cb.addEventListener('change', applyFilters);
});

document.getElementById('toggle-ink-saver')?.addEventListener('change', (e) => {
  document.body.classList.toggle('ink-saver', e.target.checked);
});

document.getElementById('btn-print-pnp')?.addEventListener('click', () => {
  window.print();
});

buildAllSheets();
