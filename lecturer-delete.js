/* Delete buttons for lecturer content: quizzes, schedule updates and TER files.
   The list code only marks each card with data-* attributes (who made it and its id);
   this file adds a small Delete button for the person who made it. */
(function () {
  var timer = null;

  function say(m) {
    try {
      if (typeof showToast === 'function') return showToast(m);
      if (typeof toast === 'function') return toast(m);
    } catch (e) {}
    alert(m);
  }

  function addBtn(host, what, col, id, card) {
    if (host.querySelector('.cr-del')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cr-del';
    b.textContent = '\uD83D\uDDD1\uFE0F Delete';
    b.style.cssText =
      'margin-top:8px;background:transparent;border:1px solid rgba(239,68,68,.55);color:#ef4444;' +
      'border-radius:10px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer';
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      if (navigator.onLine === false) { say('Go online to delete'); return; }
      if (!confirm('Delete this ' + what + '? This cannot be undone.')) return;
      b.disabled = true;
      b.textContent = 'Deleting...';
      db.collection(col).doc(id).delete().then(function () {
        if (card.parentNode) card.parentNode.removeChild(card);
        say('Deleted');
      }).catch(function () {
        b.disabled = false;
        b.textContent = '\uD83D\uDDD1\uFE0F Delete';
        say("Couldn't delete. You can only delete what you created.");
      });
    });
    host.appendChild(b);
  }

  function decorate() {
    var u = window.CU;
    if (!u || !u.uid) return;

    // quizzes I made
    document.querySelectorAll('.quiz-card[data-qid]').forEach(function (card) {
      if (card.dataset.byuid && card.dataset.byuid === u.uid) {
        addBtn(card.querySelector('.quiz-info') || card, 'quiz', 'quizzes', card.dataset.qid, card);
      }
    });

    // schedule updates I posted (older ones have no id, so match name + school)
    document.querySelectorAll('.imp-card[data-iid]').forEach(function (card) {
      var mine = card.dataset.iuid
        ? card.dataset.iuid === u.uid
        : (card.dataset.iname && card.dataset.iname === (u.name || '') &&
           (card.dataset.iinst || '') === (u.inst || ''));
      if (mine) addBtn(card, 'update', 'impromptuSchedules', card.dataset.iid, card);
    });

    // TER notes and files I uploaded
    document.querySelectorAll('[data-fid]').forEach(function (row) {
      if (row.dataset.fuid && row.dataset.fuid === u.uid) {
        addBtn(row.querySelector('div') || row, 'file', 'terFiles', row.dataset.fid, row);
      }
    });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(decorate, 250);
  }

  if (window.MutationObserver) {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(schedule, 3000); // safety net
})();
