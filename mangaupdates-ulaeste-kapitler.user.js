// ==UserScript==
// @name         MangaUpdates - Vis ulæste kapitler
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  Viser hvor mange kapitler du mangler at læse for hver serie på din MangaUpdates-liste
// @author       Dig
// @match        https://www.mangaupdates.com/lists/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const DEBUG = true; // sæt til false, når det virker
  const log = (...args) => DEBUG && console.log('[Ulæste kapitler]', ...args);

  // Udtræk første tal (heltal eller decimal) fra en tekststreng
  function extractNumber(text) {
    if (!text) return null;
    const m = text.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function processRows() {
    // Containeren har en klasse der indeholder "list_table"
    const container = document.querySelector('div[class*="list_table"]');
    if (!container) {
      log('Fandt ikke listens container endnu (list_table)');
      return;
    }

    const rows = container.querySelectorAll('.row.g-0');
    log('Fandt', rows.length, 'rækker i listen');
    let added = 0;
    let skipped = 0;

    rows.forEach((row) => {
      if (row.dataset.unreadAdded) return; // allerede behandlet

      // Nyeste kapitel, fx "(c .88)" -> link med title="Show releases"
      const latestLink = row.querySelector('a[title="Show releases"]');

      // Status: to links med title="Increment Volume"
      // Det første er volume ("v.1"), det andet er kapitel ("c.87")
      const incLinks = row.querySelectorAll('a[title="Increment Volume"]');

      row.dataset.unreadAdded = 'true'; // marker som behandlet uanset udfald

      if (!latestLink || incLinks.length < 2) {
        skipped++;
        return; // fx serier uden kendt kapiteltal, eller ikke en rigtig serie-række
      }

      const latest = extractNumber(latestLink.textContent);
      const read = extractNumber(incLinks[1].textContent);

      if (latest === null || read === null) {
        log('Kunne ikke udlæse tal:', row.textContent.slice(0, 60));
        return;
      }

      const unread = Math.round((latest - read) * 10) / 10;

      const badge = document.createElement('div');
      badge.className = 'p-1 text-center text unread-chapters-badge';
      badge.style.cssText =
        'flex:0 0 auto;min-width:90px;font-weight:bold;font-size:12px;' +
        'display:flex;align-items:center;justify-content:center;' +
        'color:' + (unread > 0 ? '#ff8c00' : '#4caf50') + ';';
      badge.textContent = unread > 0 ? `${unread} ulæst` : 'Ajour';
      badge.title = `Nyeste kapitel: ${latest} | Læst til: ${read}`;

      row.appendChild(badge);
      added++;
    });

    log('Tilføjede', added, 'badges,', skipped, 'rækker sprunget over (manglede data)');
  }

  function init() {
    log('Script startet på', location.href);
    processRows();
    setTimeout(processRows, 1000);
    setTimeout(processRows, 3000);

    const observer = new MutationObserver(() => processRows());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
  } else {
    window.addEventListener('DOMContentLoaded', init);
  }
})();
