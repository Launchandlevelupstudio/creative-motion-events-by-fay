/**
 * Contact and Annual Design Partnership share one Formspark form.
 * Official AJAX contract (documentation.formspark.io/examples/ajax.html):
 * POST https://submit-form.com/{id} with Content-Type and Accept
 * application/json. An accepted submission is HTTP 200 and the submitted
 * fields as a JSON object. 403 is spam rejection. 402 means the workspace
 * is out of submissions. Recipients are dashboard settings, not form fields.
 * A 200 echo is provider acceptance, not proof of inbox delivery.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') api.mount();
  if (root) root.CMEInquiry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var ENDPOINT = 'https://submit-form.com/BhrPePdn2';
  var FROM_NAME = 'Creative Motion Events';
  var NAME_MAX = 80;

  var DRAFT_PREFIX = 'cme-inquiry-draft:';

  function containsUrl(value) {
    return /(?:https?:\/\/|www\.)/i.test(value) ||
      /\b[a-z0-9][a-z0-9-]*\.(?:com|net|org|io|co|biz|info|us|uk|me|xyz|online|site|link|club|app|dev|ai|ly|ru|de|fr|ca|au|cc|tv)\b/i.test(value);
  }

  function nameIssue(value, emptyMessage) {
    var name = String(value || '').trim();
    if (!name) return emptyMessage || 'Enter your full name.';
    if (name.length > NAME_MAX) return 'Use 80 characters or fewer.';
    if (containsUrl(name)) return 'Enter a name without a web address.';
    return '';
  }

  function isRealDate(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
    if (!match) return false;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  function eventDateIssue(value, badInput) {
    if (badInput) return 'Enter a real event date.';
    var text = String(value || '').trim();
    if (!text) return 'Enter an event date.';
    if (!isRealDate(text)) return 'Enter a real event date.';
    return '';
  }

  function validAttemptToken(token) {
    return typeof token === 'string' && /^[A-Za-z0-9]{20,32}$/.test(token);
  }

  function mergeDescribedBy(existing, errorId, invalid) {
    var ids = String(existing || '').split(/\s+/).filter(Boolean).filter(function (id) {
      return id !== errorId;
    });
    if (invalid) ids.push(errorId);
    return ids.join(' ');
  }

  function readableDraft(data, source) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.source !== source || data.ambiguous !== true || data.kind === 'accepted') return null;
    if (!data.fields || typeof data.fields !== 'object' || Array.isArray(data.fields)) return null;
    return data;
  }

  function recoveryMatches(stored, source, kind, fields) {
    var draft = readableDraft(stored, source);
    if (!draft || draft.kind !== kind || !fields || typeof fields !== 'object' || Array.isArray(fields)) return false;
    var keys = Object.keys(fields);
    var saved = Object.keys(draft.fields);
    if (keys.length !== saved.length) return false;
    for (var i = 0; i < keys.length; i++) {
      if (draft.fields[keys[i]] !== fields[keys[i]]) return false;
    }
    return true;
  }

  function classifyFormsparkResponse(status, body, attemptId, source) {
    var code = Number(status);
    if (code === 403) return 'rejected';
    if (code === 402) return 'quota';
    if (code !== 200) return 'http-error';
    if (!body || typeof body !== 'object' || Array.isArray(body)) return 'unreadable';
    if (!validAttemptToken(attemptId) || body.Attempt !== attemptId) return 'unreadable';
    if (body.Source !== source) return 'unreadable';
    return 'accepted';
  }

  function mount() {
    bind(document.getElementById('inquiryForm'), {
      source: 'Contact',
      subject: 'Contact inquiry',
      leadName: 'contact_inquiry',
      emailId: 'inquiry-email',
      honeypotId: 'inquiry-honeypot',
      statusId: 'inquiryStatus',
      buttonId: 'inquirySubmit',
      anotherId: 'inquiryAnother',
      footId: 'inquiryFoot',
      hideFormOnSuccess: true
    });
    bind(document.getElementById('partnershipInquiry'), {
      source: 'Annual Design Partnership',
      subject: 'Annual Design Partnership inquiry',
      leadName: 'annual-design-partnership',
      emailId: 'partnership-email',
      honeypotId: 'partnership-honeypot',
      statusId: 'partnershipStatus',
      buttonId: 'partnershipSubmit',
      hideFormOnSuccess: true
    });
  }

  function bind(form, config) {
    if (!form || form.getAttribute('data-formspark-bound') === 'true') return;
    form.setAttribute('data-formspark-bound', 'true');
    form.setAttribute('action', ENDPOINT);
    form.setAttribute('method', 'post');
    var statusEl = document.getElementById(config.statusId);
    var submitBtn = document.getElementById(config.buttonId) || form.querySelector('button[type="submit"]');
    var foot = config.footId ? document.getElementById(config.footId) : null;
    var another = config.anotherId ? document.getElementById(config.anotherId) : null;
    if (!statusEl || !submitBtn) return;

    var busy = false;
    var counted = {};
    if (!submitBtn.getAttribute('data-label')) submitBtn.setAttribute('data-label', submitBtn.textContent);

    function field(id) { return document.getElementById(id); }
    function originalDescribed(input) {
      if (!input.hasAttribute('data-described')) {
        input.setAttribute('data-described', input.getAttribute('aria-describedby') || '');
      }
      return input.getAttribute('data-described');
    }
    function setError(id, message) {
      var input = field(id);
      var error = field(id + '-error');
      if (error) error.textContent = message || '';
      if (!input) return;
      var next = mergeDescribedBy(originalDescribed(input), id + '-error', !!message);
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      if (next) input.setAttribute('aria-describedby', next);
      else input.removeAttribute('aria-describedby');
    }
    function validEmail(value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }
    function digits(value) {
      return (value.match(/\d/g) || []).length;
    }
    function showStatus(kind, text) {
      var isAlert = kind !== 'success';
      statusEl.hidden = false;
      statusEl.classList.toggle('is-error', isAlert);
      statusEl.classList.add('is-visible');
      statusEl.setAttribute('role', isAlert ? 'alert' : 'status');
      statusEl.setAttribute('aria-live', isAlert ? 'assertive' : 'polite');
      statusEl.textContent = text;
      if (foot && config.footId) {
        foot.hidden = false;
        foot.textContent = isAlert
          ? 'A second send is a separate submission.'
          : 'Creative Motion Events specializes in elevated event design and full-service production. After a message arrives, you can expect a response within 24 hours.';
      }
      if (another) another.hidden = isAlert;
      try { statusEl.focus(); } catch (err) {}
    }
    function validateContact() {
      var name = field('inquiry-name').value.trim();
      var email = field('inquiry-email').value.trim();
      var phone = field('inquiry-phone').value.trim();
      var eventType = field('inquiry-event-type').value;
      var dateEl = field('inquiry-date');
      var city = field('inquiry-city').value.trim();
      var guests = field('inquiry-guests').value;
      var ok = true;
      function fail(id, message) {
        setError(id, message);
        if (message) ok = false;
      }
      fail('inquiry-name', nameIssue(name, 'Enter your full name.'));
      fail('inquiry-email', validEmail(email) ? '' : 'Enter a valid email address.');
      fail('inquiry-phone', (!phone || digits(phone) >= 7) ? '' : 'Enter a phone number with at least 7 digits, or leave it blank.');
      fail('inquiry-event-type', eventType ? '' : 'Choose an event type.');
      fail('inquiry-date', eventDateIssue(dateEl.value, !!(dateEl.validity && dateEl.validity.badInput)));
      fail('inquiry-city', city ? '' : 'Enter the event city.');
      fail('inquiry-guests', guests ? '' : 'Choose an estimated guest count.');
      if (!ok) {
        var first = form.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
      }
      return ok;
    }
    function validatePartnership() {
      var nodes = form.querySelectorAll('[required]');
      var first = null;
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var bad = !String(el.value || '').trim() || (el.type === 'email' && !validEmail(el.value.trim()));
        if (bad) {
          el.setAttribute('aria-invalid', 'true');
          if (!first) first = el;
        } else {
          el.removeAttribute('aria-invalid');
        }
      }
      var nameInput = form.querySelector('[name="Contact Name"], [name="Full name"]');
      var nameMessage = nameIssue(nameInput ? nameInput.value : '', 'Enter your name.');
      if (nameInput && nameInput.id) setError(nameInput.id, nameMessage);
      var dateInput = form.querySelector('input[type="date"], input[name="event_date"], input[name="Event date"]');
      var dateMessage = '';
      if (dateInput) {
        dateMessage = eventDateIssue(dateInput.value, !!(dateInput.validity && dateInput.validity.badInput));
        if (dateInput.id) setError(dateInput.id, dateMessage);
      }
      if (nameMessage && nameInput) {
        nameInput.focus();
        return false;
      }
      if (dateMessage && dateInput) {
        dateInput.focus();
        return false;
      }
      if (first) {
        first.focus();
        return false;
      }
      return true;
    }
    function syncHeard() {
      var heard = field('inquiry-heard');
      var more = field('inquiry-heard-more');
      if (!heard || !more) return;
      var show = heard.value === 'Referral' || heard.value === 'Other';
      more.disabled = !show;
      if (!show) more.value = '';
    }
    function honeypotFilled() {
      var honey = field(config.honeypotId);
      if (!honey) return false;
      if (honey.type === 'checkbox') return honey.checked;
      return !!String(honey.value || '').trim();
    }
    function collect(attemptId) {
      var data = {
        Source: config.source,
        Attempt: attemptId,
        _honeypot: '',
        _replyto: (field(config.emailId).value || '').trim(),
        _email: { subject: config.subject, from: FROM_NAME }
      };
      var nodes = form.querySelectorAll('input, select, textarea');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!el.name || el.disabled || el.name === '_honeypot' || el.name.indexOf('_email') === 0 || el.type === 'submit' || el.type === 'button') continue;
        if (el.type === 'checkbox') continue;
        data[el.name] = el.value;
      }
      return data;
    }
    var draftKey = DRAFT_PREFIX + config.source;
    function snapshot() {
      var fields = {};
      var nodes = form.querySelectorAll('input, select, textarea');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!el.name || el.name === '_honeypot' || el.name === 'Source' || el.name.indexOf('_email') === 0) continue;
        if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button' || el.type === 'checkbox') continue;
        fields[el.name] = el.value;
      }
      return fields;
    }
    function writeDraft(kind, status) {
      var fields = snapshot();
      try {
        var data = { source: config.source, ambiguous: kind !== 'accepted', kind: kind, status: status || 0, fields: fields };
        sessionStorage.setItem(draftKey, JSON.stringify(data));
        return recoveryMatches(JSON.parse(sessionStorage.getItem(draftKey)), config.source, kind, fields);
      } catch (err) {
        return false;
      }
    }
    function clearDraft() {
      try { sessionStorage.removeItem(draftKey); } catch (err) {}
    }
    function applyDraft(fields) {
      var nodes = form.querySelectorAll('input, select, textarea');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!el.name || !Object.prototype.hasOwnProperty.call(fields, el.name)) continue;
        if (el.type === 'hidden' || el.type === 'checkbox' || el.type === 'submit' || el.type === 'button') continue;
        el.value = fields[el.name] == null ? '' : String(fields[el.name]);
      }
    }
    function token() {
      var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      var bytes = new Uint8Array(24);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      var out = '';
      for (var j = 0; j < bytes.length; j++) out += chars.charAt(bytes[j] % chars.length);
      return out;
    }
    function finishSuccess() {
      if (config.hideFormOnSuccess) form.hidden = true;
      if (another) another.hidden = false;
      submitBtn.disabled = true;
    }
    function messageFor(kind, status) {
      if (kind === 'accepted') {
        return 'Formspark accepted this submission. This page cannot confirm that it reached an inbox. You can expect a response within 24 hours if it was delivered.';
      }
      if (kind === 'rejected') {
        return 'Formspark rejected this submission. Your details are still in the form. Send again only if you want another submission.';
      }
      if (kind === 'quota') {
        return 'Formspark did not accept this submission because the workspace is out of submissions. Your details are still in the form.';
      }
      if (kind === 'unreadable') {
        return 'Formspark replied, but the reply was not this submission. This page is not treating it as accepted. Your details are still in the form.';
      }
      if (kind === 'unreachable') {
        return 'This page did not get a reply from Formspark. It may not have received the submission. Your details are still in the form. Send again only if you want another submission, because the first one may already have been received.';
      }
      return 'Formspark did not accept this submission (HTTP ' + status + '). Your details are still in the form. Send again only if you want another submission.';
    }
    function recordLead(attemptId, data) {
      if (counted[attemptId]) return;
      counted[attemptId] = true;
      try {
        if (typeof gtag === 'function') {
          var payload = { form_name: config.leadName };
          if (data['Event type']) payload.event_type = data['Event type'];
          if (data['Anticipated investment']) payload.investment = data['Anticipated investment'];
          gtag('event', 'generate_lead', payload);
        }
      } catch (err) {}
    }

    if (another) {
      another.addEventListener('click', function () {
        form.hidden = false;
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.getAttribute('data-label') || 'Send inquiry';
        statusEl.hidden = true;
        another.hidden = true;
        var first = form.querySelector('input:not([type="hidden"]):not([tabindex="-1"]), select, textarea');
        if (first) first.focus();
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || form.hidden) return;
      var valid = config.emailId === 'inquiry-email' ? validateContact() : validatePartnership();
      if (!valid) return;
      if (honeypotFilled()) return;
      var explicitProceed = submitBtn.getAttribute('data-proceed') === 'storage';
      if (!explicitProceed && !writeDraft('pending', 0)) {
        submitBtn.setAttribute('data-proceed', 'storage');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send anyway';
        showStatus('alert', "This browser couldn't save a copy of this form, so coming back may not restore it. Nothing was sent. Choose Send anyway to post this once.");
        return;
      }
      submitBtn.removeAttribute('data-proceed');
      submitBtn.textContent = submitBtn.getAttribute('data-label') || submitBtn.textContent;
      var attemptId = token();
      var data = collect(attemptId);
      busy = true;
      window.setTimeout(function () {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
      }, 0);
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (response) {
        return response.text().then(function (text) {
          var parsed = null;
          try { parsed = text ? JSON.parse(text) : null; } catch (err) { parsed = null; }
          return { status: response.status, body: parsed };
        });
      }).then(function (result) {
        var kind = classifyFormsparkResponse(result.status, result.body, attemptId, config.source);
        if (kind === 'accepted') {
          clearDraft();
          recordLead(attemptId, data);
          showStatus('success', messageFor('accepted'));
          finishSuccess();
          return;
        }
        var saved = writeDraft(kind, result.status);
        var text = messageFor(kind, result.status);
        if (!saved) text += ' This browser could not save a copy of these entries. Reloading this page may clear them.';
        showStatus('alert', text);
        submitBtn.disabled = false;
      }).catch(function () {
        var saved = writeDraft('unreachable', 0);
        var text = messageFor('unreachable');
        if (!saved) text += ' This browser could not save a copy of these entries. Reloading this page may clear them.';
        showStatus('alert', text);
        submitBtn.disabled = false;
      }).then(function () {
        busy = false;
        submitBtn.removeAttribute('aria-busy');
      });
    });

    var opened = null;
    try { opened = readableDraft(JSON.parse(sessionStorage.getItem(draftKey) || 'null'), config.source); }
    catch (err) {
      showStatus('alert', "This browser couldn't read the saved entries. Nothing was restored, and nothing was sent.");
      opened = null;
    }
    var heard = field('inquiry-heard');
    if (heard) heard.addEventListener('change', syncHeard);
    if (opened) {
      applyDraft(opened.fields);
      var restored = opened.kind === 'pending'
        ? 'A previous send did not finish on this page. Nothing was sent again. Your details are back in the form.'
        : messageFor(opened.kind, opened.status);
      showStatus('alert', restored);
    }
    syncHeard();
  }

  return {
    mount: mount,
    classifyFormsparkResponse: classifyFormsparkResponse,
    validAttemptToken: validAttemptToken,
    mergeDescribedBy: mergeDescribedBy,
    readableDraft: readableDraft,
    recoveryMatches: recoveryMatches,
    nameIssue: nameIssue,
    eventDateIssue: eventDateIssue,
    isRealDate: isRealDate,
    DRAFT_PREFIX: DRAFT_PREFIX,
    ENDPOINT: ENDPOINT,
    FROM_NAME: FROM_NAME
  };
});
