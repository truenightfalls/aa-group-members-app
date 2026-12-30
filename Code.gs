/**
 * Members app for an A.A. home group.
 *
 * You don't need to change anything in this file. Your group's details go in Settings.gs.
 * Setup.gs makes the sheets the app reads, and stores their IDs in Script Properties.
 */

// Which version this is. CHANGELOG.md on GitHub says what each version changed.
const APP_VERSION = '1.1.0';

const IDS = PropertiesService.getScriptProperties().getProperties();

const CONFIG = {
  // Read when needed, so the order of the files in the project doesn't matter.
  get GROUP_NAME() { return SETTINGS.GROUP_NAME; },
  get SHORT_NAME() { return SETTINGS.SHORT_NAME; },
  get FOOTER() { return SETTINGS.FOOTER; },
  get SHOW_SOBRIETY_DATES() { return SETTINGS.SHOW_SOBRIETY_DATES; },

  // Filled in by setupApp(). Nothing to paste here.
  APP_DATA_ID: IDS.APP_DATA_ID || '',
  SERVICE_COMMITMENTS_ID: IDS.SERVICE_COMMITMENTS_ID || '',
  POSITION_GUIDE_ID: IDS.POSITION_GUIDE_ID || '',
  BOOK_OF_MOTIONS_ID: IDS.BOOK_OF_MOTIONS_ID || '',
  BOOK_OF_PRACTICES_ID: IDS.BOOK_OF_PRACTICES_ID || '',
  CHECKBOOK_REGISTER_ID: IDS.CHECKBOOK_REGISTER_ID || '',

  RECENT_LEDGER_ROWS: 10,

  // Logo: your picture from Settings.gs, or a circle with the group's initials.
  get LOGO_URL() {
    if (/^https:\/\//i.test(SETTINGS.LOGO_URL || '')) return SETTINGS.LOGO_URL;
    const c = SETTINGS.LOGO_COLORS || {};
    return 'data:image/svg+xml;base64,' + Utilities.base64Encode(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle cx="40" cy="40" r="40" fill="' + (color_(c.circle) || '#2484C6') + '"/>' +
      '<circle cx="40" cy="40" r="33" fill="none" stroke="' + (color_(c.ring) || '#FFCA66') + '" stroke-width="3"/>' +
      '<text x="40" y="47" font-family="Trebuchet MS,Arial" font-size="20" font-weight="bold" fill="' + (color_(c.letters) || '#FFFFFF') + '" text-anchor="middle">' +
      String(SETTINGS.SHORT_NAME).slice(0, 4).replace(/[<>&]/g, '') + '</text></svg>'); },
  TIME_ZONE: Session.getScriptTimeZone()   // Project Settings > Time zone
};

// ---------------------------------------------------------------------------
// Colors from Settings.gs
// An older Settings.gs has none of these, so every one of them is optional.
// ---------------------------------------------------------------------------

// '#ABC' or '#AABBCC' as typed, or '' for anything else, so a typo can't break the page.
function color_(v) {
  const s = String(v || '').trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) ? s : '';
}

const COLOR_NAMES = {
  buttons: ['--btn', '--btnhover'], buttonText: ['--yellow'], links: ['--link', '--teal', '--teal-dark'],
  tiles: ['--tint'], outlines: ['--pill'], icons: ['--blue'], background: ['--page']
};

// The extra style rules for your colors. Nothing chosen gives ''.
function themeCss_() {
  const rules = function (colors, dark) {
    const c = colors || {};
    let vars = '';
    Object.keys(COLOR_NAMES).forEach(function (k) {
      const v = color_(c[k]);
      if (v) COLOR_NAMES[k].forEach(function (name) { vars += name + ':' + v + ';'; });
    });
    let out = vars ? ':root{' + vars + '}' : '';
    if (dark && color_(c.buttonText)) out += '.btnsolid{color:' + color_(c.buttonText) + '}';
    return out ? '@media (prefers-color-scheme: ' + (dark ? 'dark' : 'light') + '){' + out + '}' : '';
  };
  let css = rules(SETTINGS.COLORS, false) + rules(SETTINGS.DARK_COLORS, true);
  const stripe = (SETTINGS.STRIPE_COLORS || []).map(color_).filter(Boolean);
  if (stripe.length) {
    const each = 100 / stripe.length;
    css += '.rainbow{background:linear-gradient(90deg,' + stripe.map(function (v, i) {
      return v + ' ' + (i * each) + '% ' + ((i + 1) * each) + '%';
    }).join(',') + ')}.rainbow span{visibility:hidden}';
  }
  return css ? '<style>' + css + '</style>' : '';
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

// True only in the sample-data demo, which has an extra file, Demo.gs. A real group never has it.
function isDemo_() {
  return typeof DEMO !== 'undefined';
}

function doGet(e) {
  if (isDemo_()) prepareDemo_();
  if (e && e.parameter && e.parameter.ics) {
    return eventIcs_(e.parameter.ics);
  }
  if (e && e.parameter && e.parameter.hics) {
    return holidayIcs_(e.parameter.hics);
  }
  const t = HtmlService.createTemplateFromFile('Index');
  t.logoUrl = CONFIG.LOGO_URL;
  t.appUrl = ScriptApp.getService().getUrl();
  t.themeCss = themeCss_();
  t.resourcesJson = JSON.stringify({
    intergroupName: SETTINGS.INTERGROUP_NAME, intergroupPhone: SETTINGS.INTERGROUP_PHONE, intergroupSite: SETTINGS.INTERGROUP_WEBSITE,
    site: SETTINGS.GROUP_WEBSITE, newcomer: SETTINGS.NEWCOMER_LINK, professionals: SETTINGS.PROFESSIONALS_LINK,
    contribute: !!SETTINGS.CONTRIBUTION_LINK, timeZone: CONFIG.TIME_ZONE, pullEvents: SETTINGS.PULL_NNJAA_EVENTS,
    version: APP_VERSION,
    demoCode: isDemo_() ? currentCode_() : '',
    demoGuestCode: isDemo_() ? guestCode_() : ''
  });
  t.groupName = CONFIG.GROUP_NAME;
  t.shortName = CONFIG.SHORT_NAME;
  t.footer = CONFIG.FOOTER;
  return t.evaluate()
    .setTitle(CONFIG.SHORT_NAME + ' Members' + (isDemo_() ? ' (Demo)' : ''))
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .addMetaTag('mobile-web-app-capable', 'yes');
}

// ---------------------------------------------------------------------------
// Group code
// The app runs as the account that owns it, so nobody has to sign in with Google.
// Members type the group code instead. To change it:
// Project Settings (gear icon) > Script Properties > APP_CODE > Edit.
// ---------------------------------------------------------------------------

const CODE_MAX_FAILS = 10;   // different wrong codes (from anyone) before a one-hour lockout

function api(name, code, arg) {
  const block = checkCode_(code);
  if (block) return block;
  const screens = {
    getHome: getHome_, getPositions: getPositions_, getGuide: getGuide_, getTreasury: getTreasury_,
    getPhone: getPhone_, getCelebrants: getCelebrants_, getEvents: getEvents_, getNews: getNews_,
    getMinutes: getMinutes_, getMotions: getMotions_, getPractices: getPractices_,
    getHoliday: getHoliday_, getMeeting: getMeeting_, getSeventh: getSeventh_,
    getCalendar: getCalendar_, postAnnouncement: postAnnouncement_, getAgenda: getAgenda_
  };
  const fn = screens[name];
  if (!fn) return { error: 'Unknown screen.' };
  const guest = isGuest_(code);
  if (guest && GUEST_SCREENS.indexOf(name) < 0) return { error: 'This is for members.' };
  let result = fn(arg);
  // For the "Add our calendar" button. Sent only to members, after the code.
  if (!guest && (name === 'getEvents' || name === 'getCalendar') && result && !result.error && SETTINGS.CALENDAR_ID) {
    result = Object.assign({}, result, { calendarId: SETTINGS.CALENDAR_ID });
  }
  return guest ? forGuest_(name, result) : result;
}

// An optional second code for people who aren't members: Script Properties > GUEST_CODE.
// With it they get the app without Group Business, the trusted servants or the WhatsApp chat.
// Only the screens listed here answer, so a new screen stays members-only until it's added.
const GUEST_SCREENS = ['getHome', 'getMeeting', 'getPhone', 'getCelebrants', 'getEvents', 'getNews',
  'getHoliday', 'getSeventh', 'getCalendar'];

function guestCode_() {
  return String(PropertiesService.getScriptProperties().getProperty('GUEST_CODE') || '').trim();
}

// Call only after checkCode_ has passed. If both codes are the same, it counts as the member code.
function isGuest_(code) {
  return String(code == null ? '' : code).trim() !== currentCode_();
}

// Takes the members-only details out of an answer before it leaves the server.
function forGuest_(name, data) {
  if (!data || data.error) return data;
  const out = Object.assign({}, data, { guest: true });
  if (name === 'getHome' || name === 'getMeeting') out.business = null;
  if (name === 'getHome') {
    delete out.nextElection;
    delete out.nextElectionMs;
    delete out.quarterLabel;
  }
  if (name === 'getPhone') out.chat = '';
  if (name === 'getCalendar') {
    out.items = data.items.filter(function (x) { return x.kind !== 'business' && x.kind !== 'elections'; });
  }
  return out;
}

function currentCode_() {
  return String(PropertiesService.getScriptProperties().getProperty('APP_CODE') || '').trim();
}

// Every call counts, whichever screen it asks for. The same wrong code counts once, so members
// whose phones still hold the old code don't lock everyone out.
function checkCode_(code) {
  const real = currentCode_();
  if (!real || !CONFIG.APP_DATA_ID) return { needCode: true, keep: true, error: 'The app isn\'t set up yet. Run setupApp in the script editor first.' };
  const cache = CacheService.getScriptCache();
  const locked = { needCode: true, keep: true, error:   // keep: phones hold on to their saved code
    'Too many wrong codes were tried. Please wait an hour and try again.' };
  const given = String(code == null ? '' : code).trim();
  if (!isDemo_() && wrongCodes_(cache).length >= CODE_MAX_FAILS) return locked;   // the demo shows its code, so it never locks
  if (!given) return { needCode: true, error: '' };
  if (given === real || given === guestCode_()) return null;
  // One at a time, so a burst of guesses can't slip past the count.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return locked;
  try {
    const wrong = wrongCodes_(cache);
    const short = given.slice(0, 60);
    if (wrong.indexOf(short) < 0) {
      wrong.push(short);
      cache.put('wrongCodes', JSON.stringify(wrong), 3600);
    }
  } finally {
    lock.releaseLock();
  }
  return { needCode: true, error: 'That code didn\'t work. Check the group code and try again.' };
}

function wrongCodes_(cache) {
  try { return JSON.parse(cache.get('wrongCodes')) || []; } catch (e) { return []; }
}

// ---------------------------------------------------------------------------
// Data for each screen (called from the page with google.script.run)
// ---------------------------------------------------------------------------

// Screens that many people open keep their answer for a few minutes, so the
// app doesn't re-read every sheet on each tap. New posts show within CACHE_SECONDS.
const CACHE_SECONDS = 300;
const NEWS_CACHE_SECONDS = 60;   // announcements show sooner than everything else
function cached_(key, fn, seconds) {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(key);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  const value = fn();
  if (value && !value.error) { try { cache.put(key, JSON.stringify(value), seconds || CACHE_SECONDS); } catch (e) {} }
  return value;
}

// The last full answer is kept for hours. A phone with nothing saved gets it at once, marked stale,
// and then asks again with 'fresh'. That way logging in doesn't wait for every sheet to be read.
const HOME_OLD_SECONDS = 21600;   // 6 hours, the longest Google allows
function getHome_(arg) {
  const cache = CacheService.getScriptCache();
  if (arg !== 'fresh' && !cache.get('home')) {
    const old = cache.get('homeOld');
    if (old) { try { return Object.assign(JSON.parse(old), { stale: true }); } catch (e) {} }
  }
  const home = cached_('home', function () {
    return safe_(function () {
      const p = readPositions_();
      let holiday = 0;
      try { holiday = readHoliday_().length; } catch (e) { holiday = 0; }
      return { nextElection: p.nextElection, nextElectionMs: p.nextElectionMs, quarterLabel: p.quarterLabel, holiday: holiday };
    });
  });
  if (!home || home.error) return home;
  home.latestNews = ((getNews_() || {}).items || [])[0] || null;   // a coming cancellation sorts first
  const meet = getMeeting_();
  home.nextMeeting = meet.nextMeeting;
  home.business = meet.business;
  try { cache.put('homeOld', JSON.stringify(home), HOME_OLD_SECONDS); } catch (e) {}
  return home;
}

// The next-meeting pill and business banner get their own quick call, so they
// show before the rest of the home screen. The Meetings tab is read at most every
// MEETING_CACHE_SECONDS (15 min); which meeting is "next" is worked out fresh each time.
function getMeeting_() {
  try {
    const m = readNextMeeting_();
    return { nextMeeting: m.next || null, business: m.business || null };
  } catch (e) {
    console.error(e);
    return { nextMeeting: null, business: null };
  }
}

// Next regular meeting and any business meeting coming up soon, worked out from the
// Weekly Meetings tab (Day, Time, Meeting, Which weeks, Skip dates).
//   Which weeks: blank = every week. Or 1, 2, 3, 4, 5 and last, separated by commas.
//   A row with weeks filled in replaces an every-week row at the same day and time.
//   Skip dates: dates the meeting is not held, such as 12/25/2026.
const BUSINESS_NOTICE_DAYS = 10;
const MEETING_CACHE_SECONDS = 900;   // 15 minutes
const AGENDA_NOTICE_DAYS = 7;   // the agenda opens from a week before the business meeting
const AGENDA_STAYS_HOURS = 2;   // and stays up while the meeting is on
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function readSchedule_() {
  return readTab_('Weekly Meetings').map(function (r) {
    const day = WEEKDAYS.findIndex(function (d) { return d.slice(0, 3) === r['Day'].toLowerCase().slice(0, 3); });
    const min = holidayMinutes_(r['Time']);
    const weeks = r['Which weeks'].toLowerCase().match(/last|[1-5]/g) || [];
    const skip = r['Skip dates'].split(/[,;\n]+/).map(parseUsDate_).filter(Boolean).map(function (d) { return d.getTime(); });
    return day < 0 || min == null ? null : { day: day, min: min, name: r['Meeting'] || 'Regular meeting', weeks: weeks, skip: skip };
  }).filter(Boolean);
}

// Every meeting from the start of one day, for so many days: [{ t: name, s: start in ms }]
function meetingsBetween_(year, month0, date, days) {
  const schedule = readSchedule_();
  const list = [];
  for (let k = 0; k < days; k++) {
    const d = new Date(year, month0, date + k);
    const week = String(Math.ceil(d.getDate() / 7));
    const last = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getMonth() !== d.getMonth();
    const today = schedule.filter(function (m) {
      return m.day === d.getDay() &&
        (!m.weeks.length || m.weeks.indexOf(week) >= 0 || (last && m.weeks.indexOf('last') >= 0));
    });
    today.forEach(function (m) {
      if (!m.weeks.length && today.some(function (o) { return o.weeks.length && o.min === m.min; })) return;
      if (today.some(function (o) { return o.min === m.min && o.skip.indexOf(d.getTime()) >= 0; })) return;   // not held
      list.push({ t: m.name, s: new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m.min / 60), m.min % 60).getTime() });
    });
  }
  return list.sort(function (a, b) { return a.s - b.s; });
}

// The agenda typed for a business meeting that starts at this time, or ''. It comes from the Agendas tab.
function agendaFor_(ms) {
  try {
    const rows = cached_('agendas', function () { return { rows: readTab_('Agendas') }; }, NEWS_CACHE_SECONDS).rows;
    const day = function (d) { return Utilities.formatDate(d, CONFIG.TIME_ZONE, 'yyyy-MM-dd'); };
    const want = day(new Date(ms));
    const hit = rows.filter(function (r) {
      const d = parseUsDate_(r['Date']);
      return d && r['Agenda'] && day(d) === want;
    })[0];
    return hit ? hit['Agenda'] : '';
  } catch (e) {
    console.error(e);
    return '';
  }
}

// Members only: it isn't in GUEST_SCREENS, so a guest code gets nothing.
function getAgenda_() {
  return safe_(function () {
    const b = readNextMeeting_().business;
    return b && b.agenda ? { date: b.date, time: b.time, text: agendaFor_(b.ms) } : { text: '' };
  });
}

function meetingEvents_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('meetEvents');
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  const now = new Date();
  const list = meetingsBetween_(now.getFullYear(), now.getMonth(), now.getDate(), 40);
  if (list.length) { try { cache.put('meetEvents', JSON.stringify(list), MEETING_CACHE_SECONDS); } catch (e) {} }
  return list;
}
function readNextMeeting_() {
  const now = Date.now();
  const fmt = function (ms, f) { return Utilities.formatDate(new Date(ms), CONFIG.TIME_ZONE, f); };
  const out = {};
  meetingEvents_().forEach(function (e) {
    const business = /business meeting/i.test(e.t);
    // A business meeting with an agenda stays up while the meeting is on.
    const until = e.s + (business ? AGENDA_STAYS_HOURS * 3600000 : 0);
    if (until < now) return;
    const info = { date: fmt(e.s, 'EEE, MMM d'), time: fmt(e.s, 'h:mm a'), type: e.t.split(/\s+-\s+/)[0], ms: e.s };
    if (business) {
      if (out.business || (e.s - now) > (isDemo_() ? 35 : BUSINESS_NOTICE_DAYS) * 86400000) return;
      if ((e.s - now) <= (isDemo_() ? 35 : AGENDA_NOTICE_DAYS) * 86400000 && agendaFor_(e.s)) {
        info.agenda = true;
        info.until = until;
      }
      if (e.s >= now || info.agenda) out.business = info;   // a started meeting stays only for its agenda
    } else if (!out.next) {
      out.next = info;
    }
  });
  return out;
}

function getPositions_() {
  return safe_(readPositions_);
}

function getGuide_() {
  return safe_(function () {
    const values = SpreadsheetApp.openById(CONFIG.POSITION_GUIDE_ID).getSheets()[0].getDataRange().getDisplayValues();
    const h = findRow_(values, function (r) { return clean_(r[0]) === 'Service Position'; });
    if (h < 0) throw new Error('Could not find the "Service Position" header in the position guide.');
    const rows = [];
    const byRole = {};
    for (let i = h + 1; i < values.length; i++) {
      const r = values[i];
      const role = clean_(r[0]);
      if (!role) {
        if (rows.length) break; // a blank row ends the table; notes below it aren't positions
        continue;
      }
      if (/^-/.test(role)) continue; // note lines like "- Phone list should be..."
      const item = { role: role, term: clean_(r[1]), sobriety: clean_(r[2]), bullets: splitBullets_(r[3]) };
      byRole[role.toLowerCase()] = item;
      rows.push(item);
    }
    rows.forEach(function (item) {
      if (item.bullets.length) return;
      const main = item.role.replace(/^alt\.?\s*/i, '').trim();
      const parent = byRole[main.toLowerCase()];
      if (/^alt/i.test(item.role) && main) {
        item.bullets = ['Backs up the ' + main + ' and steps in when needed.'];
        if (parent) {
          item.term = item.term || parent.term;
          item.sobriety = item.sobriety || parent.sobriety;
        }
      }
    });
    return { positions: rows };
  });
}

function getTreasury_() {
  return safe_(function () {
    const ss = SpreadsheetApp.openById(CONFIG.CHECKBOOK_REGISTER_ID);
    const sheet = ss.getSheetByName('Register') || ss.getSheets()[0];
    const values = sheet.getDataRange().getDisplayValues();
    const top = values.slice(0, 8);
    const totals = {
      available: labelValue_(top, /currently available/i),
      total: labelValue_(top, /total funds/i),
      reserve: labelValue_(top, /reserve/i),
      anniversary: labelValue_(top, /anniversary/i)
    };
    const h = findRow_(values, function (r) { return clean_(r[0]) === 'Date'; });
    const entries = [];
    if (h >= 0) {
      for (let i = h + 1; i < values.length; i++) {
        const r = values[i];
        const d = parseUsDate_(r[0]);
        if (!d) continue;
        const out = money_(r[5]);
        const inn = money_(r[6]);
        if (!out && !inn) continue;
        entries.push({
          t: d.getTime(), idx: i,
          date: Utilities.formatDate(d, CONFIG.TIME_ZONE, 'MMM d, yyyy'),
          what: clean_(r[2]) || 'Entry',
          how: clean_(r[3]) + (clean_(r[1]) ? ' ' + clean_(r[1]) : ''),
          amount: (out ? '−$' + out.toFixed(2) : '+$' + inn.toFixed(2)),
          isOut: !!out
        });
      }
    }
    entries.sort(function (a, b) { return (b.t - a.t) || (b.idx - a.idx); });
    return {
      totals: totals,
      recent: entries.slice(0, CONFIG.RECENT_LEDGER_ROWS),
      latestDate: entries.length ? entries[0].date : '',
      link: sheetLink_(CONFIG.CHECKBOOK_REGISTER_ID)
    };
  });
}

function getPhone_() {
  return safe_(function () {
    const people = readTab_('Phone List').map(function (p) {
      return {
        name: p['Name'],
        pronouns: p['Pronouns'],
        phone: p['Phone'],
        dial: (p['Phone'] || '').replace(/[^0-9+]/g, ''),
        canSponsor: /^y/i.test(p['Can Sponsor'] || ''),
        note: p['Note to New Member'] || '',
        sobriety: CONFIG.SHOW_SOBRIETY_DATES ? (p['Sobriety Date'] || '') : ''
      };
    }).filter(function (p) { return p.name; });
    people.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return { people: people, chat: SETTINGS.WHATSAPP_LINK || '' };
  });
}

// "Apple / Outlook" calendar file for one event (the link on the Events screen).
function eventIcs_(index) {
  const ev = allEvents_()[Number(index)];
  if (!ev || !ev['Start']) return ContentService.createTextOutput('That event could not be found. It may have been removed.');
  return icsFor_(ev);
}

// Calendar file for one row of the Holiday Events tab (row = its position under the header).
function holidayIcs_(row) {
  let ev = null;
  readHoliday_().forEach(function (g) { g.events.forEach(function (x) { if (String(x.row) === String(row)) ev = x.cal; }); });
  if (!ev) return ContentService.createTextOutput('That holiday event could not be found. It may have been removed from the list.');
  return icsFor_(ev);
}

function icsFor_(ev) {
  const allDay = ev['All Day'] === 'yes';
  const stamp = Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  const compact = function (s) { return s.replace(/[-:]/g, ''); };
  let dtStart, dtEnd;
  if (allDay) {
    const end = new Date(ev['End'] + 'T12:00:00');
    end.setDate(end.getDate() + 1); // all-day end dates are exclusive
    dtStart = 'DTSTART;VALUE=DATE:' + compact(ev['Start']);
    dtEnd = 'DTEND;VALUE=DATE:' + Utilities.formatDate(end, CONFIG.TIME_ZONE, 'yyyyMMdd');
  } else {
    dtStart = 'DTSTART;TZID=' + CONFIG.TIME_ZONE + ':' + compact(ev['Start']) + '00';
    dtEnd = 'DTEND;TZID=' + CONFIG.TIME_ZONE + ':' + compact(ev['End']) + '00';
  }
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Members App//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:members-app-' + compact(ev['Start']) + '-' + Utilities.base64EncodeWebSafe(ev['Title']).slice(0, 24) + '@members-app',
    'DTSTAMP:' + stamp, dtStart, dtEnd,
    'SUMMARY:' + icsText_(ev['Title']),
    'LOCATION:' + icsText_(ev['Location']),
    'DESCRIPTION:' + icsText_(eventDescription_(ev)),
    ev['Flyer'] ? 'URL:' + ev['Flyer'] : '',
    'END:VEVENT', 'END:VCALENDAR'
  ].filter(String).map(foldIcs_).join('\r\n');
  return ContentService.createTextOutput(lines)
    .setMimeType(ContentService.MimeType.ICAL)
    .downloadAsFile('event.ics');
}

function eventDescription_(ev) {
  const parts = [];
  if (ev['Details']) parts.push(ev['Details']);
  if (ev['Date']) parts.push('When: ' + ev['Date']);
  if (ev['Flyer']) parts.push('Flyer: ' + ev['Flyer']);
  parts.push('From the ' + CONFIG.GROUP_NAME + ' Members App');
  return parts.join('\n\n');
}

function icsText_(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function foldIcs_(line) {
  let out = '';
  while (line.length > 74) { out += line.slice(0, 74) + '\r\n '; line = line.slice(74); }
  return out + line;
}

// Members whose sobriety anniversary falls in the current month, from the phone list.
function getCelebrants_() {
  return safe_(function () {
    const now = new Date();
    const year = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy'));
    const month = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'M'));
    const items = [];
    readTab_('Phone List').forEach(function (p) {
      const d = parseUsDate_(p['Sobriety Date']);
      if (!d || d.getMonth() + 1 !== month) return;
      const years = year - d.getFullYear();
      if (years < 1) return;
      items.push({
        name: p['Name'],
        pronouns: p['Pronouns'] || '',
        day: d.getDate(),
        dateLabel: Utilities.formatDate(d, CONFIG.TIME_ZONE, 'MMMM d'),
        years: years
      });
    });
    items.sort(function (a, b) { return a.day - b.day; });
    // Anniversary night: this month's meeting with "anniversary" or "celebration" in its name, if there is one.
    const night = meetingsBetween_(year, month - 1, 1, new Date(year, month, 0).getDate())
      .filter(function (m) { return /anniversary|celebration/i.test(m.t); })[0];
    return {
      monthName: Utilities.formatDate(now, CONFIG.TIME_ZONE, 'MMMM'),
      anniversaryNight: night ? Utilities.formatDate(new Date(night.s), CONFIG.TIME_ZONE, 'EEEE, MMMM d') : '',
      items: items
    };
  });
}

function getEvents_() {
  return safe_(function () {
    return { events: allEvents_(), updated: SETTINGS.PULL_NNJAA_EVENTS ? readMeta_('Events updated') : '' };
  });
}

// Events typed into the Our Events tab, then any pulled from nnjaa.org (a setting, off by default).
function allEvents_() {
  const today = new Date(Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
  const typed = readTab_('Our Events').map(function (r) {
    const d = parseUsDate_(r['Date']);
    if (!d || !r['Title'] || d < today) return null;
    const cal = holidayCal_(d, d, holidayMinutes_(r['Start Time']), holidayMinutes_(r['End Time']));
    const hours = [r['Start Time'], r['End Time']].filter(Boolean).join(' to ');
    return {
      'Level': (r['Level'] || 'Group') + ' Events', 'Title': r['Title'], 'Location': r['Location'],
      'Date': Utilities.formatDate(d, CONFIG.TIME_ZONE, 'EEEE, MMMM d, yyyy') + (hours ? ', ' + hours : ''),
      'Details': r['Details'], 'Flyer': r['Flyer Link'],
      'Month': Utilities.formatDate(d, CONFIG.TIME_ZONE, 'MMM').toUpperCase(), 'Day': String(d.getDate()),
      'Start': cal['Start'], 'End': cal['End'], 'All Day': cal['All Day']
    };
  }).filter(Boolean);
  return SETTINGS.PULL_NNJAA_EVENTS ? typed.concat(readTab_('Events from nnjaa.org')) : typed;
}

function getNews_() {
  return cached_('news', function () {
    return safe_(function () {
      return { items: readPosts_() };
    });
  }, NEWS_CACHE_SECONDS);
}

// Posts from the Announcements tab, newest first.
// A post shows until its "Show until" date, or for 30 days if that was left blank.
function readPosts_() {
  const sheet = SpreadsheetApp.openById(CONFIG.APP_DATA_ID).getSheetByName('Announcements');
  if (!sheet || sheet.getLastRow() < 2) return sortPosts_(memberPosts_());
  const values = sheet.getDataRange().getValues();
  const head = values[0].map(function (h) { return clean_(h).toLowerCase(); });
  const col = function (re) { return head.findIndex(function (h) { return re.test(h); }); };
  const c = { when: col(/^(date|timestamp)/), title: col(/^title/), msg: col(/^message/), link: col(/^link/), until: col(/^show until/) };
  const today = new Date(Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
  const posts = [];
  values.slice(1).forEach(function (r) {
    const when = r[c.when] instanceof Date ? r[c.when] : parseUsDate_(r[c.when]);
    const title = clean_(r[c.title]);
    if (!when || !title) return;
    let until = c.until >= 0 ? holidayDate_(r[c.until]) : null;
    if (!until) { until = new Date(when.getTime()); until.setDate(until.getDate() + 30); }
    const lastDay = new Date(Utilities.formatDate(until, CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
    if (lastDay < today) return;
    posts.push({
      t: when.getTime(),
      'Date': Utilities.formatDate(when, CONFIG.TIME_ZONE, 'EEE, MMM d, yyyy'),
      'Subject': title,
      'Body': String(c.msg >= 0 ? r[c.msg] : '').trim(),
      'Link': c.link >= 0 ? clean_(r[c.link]) : ''
    });
  });
  return sortPosts_(posts.concat(memberPosts_()));
}

// The link can show a person's name, so it's sent only after the group code is checked.
function getSeventh_() {
  return { link: SETTINGS.CONTRIBUTION_LINK };
}

// Address for the "Open full ..." buttons. Off by default in Settings.gs, and only sent after the group code.
function sheetLink_(id) {
  return SETTINGS.SHOW_SHEET_LINKS && id ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '';
}

function getMinutes_() {
  return safe_(function () {
    const items = readTab_('Minutes').filter(function (m) { return m['Title']; }).map(function (m) {
      const d = parseUsDate_(m['Date']);
      return { 'Year': d ? String(d.getFullYear()) : 'Undated', 'Title': m['Title'], 'Url': m['Link'], t: d ? d.getTime() : 0 };
    });
    items.sort(function (a, b) { return b.t - a.t; });   // newest first
    return { items: items };
  });
}

function getMotions_() {
  return safe_(function () {
    const values = SpreadsheetApp.openById(CONFIG.BOOK_OF_MOTIONS_ID).getSheets()[0].getDataRange().getDisplayValues();
    const h = findRow_(values, function (r) { return clean_(r[0]) === '#'; });
    const items = [];
    for (let i = (h < 0 ? 0 : h + 1); i < values.length; i++) {
      const r = values[i];
      if (!clean_(r[2])) continue;
      items.push({ n: clean_(r[0]), date: prettyDate_(r[1]), text: clean_(r[2]), outcome: clean_(r[3]), t: sortTime_(r[1]), k: i });
    }
    sortChrono_(items);
    return { items: items, link: sheetLink_(CONFIG.BOOK_OF_MOTIONS_ID) };
  });
}

function getPractices_() {
  return safe_(function () {
    const values = SpreadsheetApp.openById(CONFIG.BOOK_OF_PRACTICES_ID).getSheets()[0].getDataRange().getDisplayValues();
    const h = findRow_(values, function (r) { return /^motion/i.test(clean_(r[0])); });
    const items = [];
    for (let i = (h < 0 ? 0 : h + 1); i < values.length; i++) {
      const r = values[i];
      if (!clean_(r[3])) continue;
      items.push({ n: clean_(r[0]), date: prettyDate_(r[1]), type: clean_(r[2]) || 'Other', text: clean_(r[3]), note: clean_(r[4]), t: sortTime_(r[1]), k: i });
    }
    sortChrono_(items);
    return { items: items, link: sheetLink_(CONFIG.BOOK_OF_PRACTICES_ID) };
  });
}

// ---------------------------------------------------------------------------
// Member announcements
// Anyone with the group code can send one. It waits as Pending in the "Member Posts"
// tab and shows only after someone changes its Status to Approved.
// ---------------------------------------------------------------------------

const POSTS_TAB = 'Member Posts';
const POSTS_HEAD = ['Posted', 'Category', 'Title', 'Message', 'Posted By', 'About Date', 'Status', 'Reminded'];
const POST_CATEGORIES = ['Meeting cancellation', 'Meeting change', 'New event', 'General'];
const POSTS_MAX_PENDING = 20;   // stops a flood if the code gets out
const POSTS_MAX_PER_HOUR = 10;

function postsSheet_() {
  const ss = SpreadsheetApp.openById(CONFIG.APP_DATA_ID);
  let sheet = ss.getSheetByName(POSTS_TAB);
  if (sheet) return sheet;
  sheet = ss.insertSheet(POSTS_TAB);
  sheet.getRange(1, 1, 1, POSTS_HEAD.length).setValues([POSTS_HEAD]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.getRange('B2:E').setNumberFormat('@');
  sheet.getRange('G2:G').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Pending', 'Approved', 'Rejected'], true).build());
  return sheet;
}

function memberRows_() {
  const sheet = SpreadsheetApp.openById(CONFIG.APP_DATA_ID).getSheetByName(POSTS_TAB);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getDataRange().getValues().slice(1);
}

// What a member types must never run as a spreadsheet formula.
function safeCell_(s) {
  return /^[=+\-@'\t]/.test(s) ? "'" + s : s;
}

function postAnnouncement_(p) {
  p = p || {};
  const category = clean_(p.category);
  const title = clean_(p.title);
  const message = String(p.message || '').replace(/\r/g, '').trim();
  const first = clean_(p.first);
  const initial = clean_(p.initial).replace(/\.$/, '');
  const about = String(p.about || '').trim();
  if (POST_CATEGORIES.indexOf(category) < 0) return { error: 'Pick a category.' };
  if (!title || title.length > 80) return { error: 'Add a title, up to 80 characters.' };
  if (!message || message.length > 600) return { error: 'Add a message, up to 600 characters.' };
  if (!/^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’ \-]{0,19}$/.test(first)) return { error: 'Add your first name.' };
  if (!/^[A-Za-zÀ-ɏ]$/.test(initial)) return { error: 'Add your last initial, one letter.' };
  let aboutDate = '';
  if (about) {
    const m = about.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
    const today = new Date(Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
    if (!d || d.getMonth() !== Number(m[2]) - 1 || d < today || d - today > 400 * 86400000) return { error: 'Pick a date from today on.' };
    aboutDate = d;
  }
  if (category !== 'General' && !aboutDate) return { error: 'Pick the date this is about.' };

  if (isDemo_()) return { ok: true, demo: true };   // the demo's code is public, so save nothing
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { error: 'The app is busy. Please try again in a minute.' };
  try {
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get('postCount') || 0);
    const pending = memberRows_().filter(function (r) { return /^pending$/i.test(clean_(r[6])); }).length;
    if (count >= POSTS_MAX_PER_HOUR || pending >= POSTS_MAX_PENDING) {
      return { error: 'Too many announcements are waiting right now. Please try again later.' };
    }
    postsSheet_().appendRow([new Date(), category, safeCell_(title), safeCell_(message),
      safeCell_(first + ' ' + initial.toUpperCase() + '.'), aboutDate, 'Pending', '']);
    cache.put('postCount', String(count + 1), 3600);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// Approved member posts that are still current. A post with a date shows through that date,
// and one without shows for 30 days.
function memberPosts_() {
  const today = new Date(Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
  return memberRows_().map(function (r) {
    const when = r[0] instanceof Date ? r[0] : parseUsDate_(r[0]);
    const about = r[5] instanceof Date ? r[5] : parseUsDate_(r[5]);
    const title = clean_(r[2]);
    if (!/^approved$/i.test(clean_(r[6])) || !when || !title) return null;
    let until = about;
    if (!until) { until = new Date(when.getTime()); until.setDate(until.getDate() + 30); }
    if (new Date(Utilities.formatDate(until, CONFIG.TIME_ZONE, 'yyyy/MM/dd')) < today) return null;
    const category = clean_(r[1]);
    return {
      t: when.getTime(),
      'Date': Utilities.formatDate(when, CONFIG.TIME_ZONE, 'EEE, MMM d, yyyy'),
      'Subject': title,
      'Body': String(r[3]).trim(),
      'Link': '',
      'Category': category,
      'About': about ? Utilities.formatDate(about, CONFIG.TIME_ZONE, 'EEEE, MMMM d') : '',
      'AboutYmd': about ? Utilities.formatDate(about, CONFIG.TIME_ZONE, 'yyyy-MM-dd') : '',
      'By': clean_(r[4]),
      'Alert': /cancel/i.test(category)
    };
  }).filter(Boolean);
}

// Cancellations first (soonest date first), then everything else, newest first.
function sortPosts_(posts) {
  return posts.sort(function (a, b) {
    if (!!a.Alert !== !!b.Alert) return a.Alert ? -1 : 1;
    if (a.Alert && a.AboutYmd !== b.AboutYmd) return a.AboutYmd < b.AboutYmd ? -1 : 1;
    return b.t - a.t;
  });
}

// ---------------------------------------------------------------------------
// Month calendar
// ---------------------------------------------------------------------------

const CAL_BACK = 12, CAL_AHEAD = 18;   // how many months the arrows reach

function calendarCacheKeys_() {
  const now = new Date();
  const keys = [];
  for (let k = -CAL_BACK; k <= CAL_AHEAD; k++) keys.push('cal-' + Utilities.formatDate(new Date(now.getFullYear(), now.getMonth() + k, 1), CONFIG.TIME_ZONE, 'yyyy-MM'));
  return keys;
}

// Everything on one month ('2027-01'), in date and time order. Blank means this month.
function getCalendar_(ym) {
  const now = new Date();
  const year = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy'));
  const month = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'M')) - 1;
  const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  let off = m ? (Number(m[1]) - year) * 12 + (Number(m[2]) - 1 - month) : 0;
  off = Math.max(-CAL_BACK, Math.min(CAL_AHEAD, off));
  const first = new Date(year, month + off, 1);
  const key = Utilities.formatDate(first, CONFIG.TIME_ZONE, 'yyyy-MM');
  const out = cached_('cal-' + key, function () {
    return safe_(function () {
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const items = [];
      const add = function (ymd, sort, kind, type, title, time, place, url) {
        if (ymd.slice(0, 7) === key) items.push({ d: ymd, s: sort, kind: kind, type: type, title: title, time: time || '', place: place || '', url: url || '' });
      };
      addMeetings_(first, days, add);
      // Parts below are extras. If one sheet can't be read, the meetings still show.
      const tryAdd = function (fn) { try { fn(); } catch (e) { console.error(e); } };
      tryAdd(function () {
        calendarEvents_().forEach(function (e) {
          if (!e['Start']) return;
          const d = new Date(e['Start'].slice(0, 10) + 'T12:00:00');
          const end = String(e['End'] || e['Start']).slice(0, 10);
          const time = e['Start'].length > 10 ? clockLabel_(e['Start'].slice(11)) : '';
          for (let k = 0; k < 10; k++) {   // an event that runs several days shows on each
            const ymd = Utilities.formatDate(d, CONFIG.TIME_ZONE, 'yyyy-MM-dd');
            if (ymd > end && e['End'].slice(11) === '') break;
            if (k && (ymd > end || e['Start'].length > 10)) break;
            add(ymd, e['Start'].slice(11) || '00:00', 'event', 'Event', e['Title'], time, e['Location'], e['Flyer']);
            d.setDate(d.getDate() + 1);
          }
        });
      });
      tryAdd(function () {
        readHoliday_().forEach(function (g) {
          g.events.forEach(function (x) {
            add(x.cal['Start'].slice(0, 10), x.cal['Start'].slice(11) || '00:00', 'holiday', 'Holiday', x.title, x.time, x.loc, x.flyer);
          });
        });
      });
      tryAdd(function () {
        memberPosts_().forEach(function (p) {
          if (p.AboutYmd) add(p.AboutYmd, '', p.Alert ? 'alert' : 'notice', p.Category, p.Subject, '', '', '');
        });
      });
      items.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : a.s > b.s ? 1 : 0; });
      items.forEach(function (x) { delete x.s; });
      return {
        month: key, label: Utilities.formatDate(first, CONFIG.TIME_ZONE, 'MMMM yyyy'),
        firstDay: first.getDay(), days: days, items: items
      };
    });
  });
  if (out && !out.error) {
    out.today = Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy-MM-dd');
    out.canBack = off > -CAL_BACK;
    out.canAhead = off < CAL_AHEAD;
  }
  return out;
}

// "19:30" -> "7:30 PM"
function clockLabel_(hm) {
  const h = Number(hm.slice(0, 2));
  return (h % 12 || 12) + ':' + hm.slice(3, 5) + ' ' + (h < 12 ? 'AM' : 'PM');
}

function meetingKind_(title) {
  return /election/i.test(title) ? 'elections' : /business/i.test(title) ? 'business' : 'meeting';
}

// Meetings come from the Weekly Meetings tab, like the Home screen. Election dates come
// from the Service Commitments sheet.
function addMeetings_(first, days, add) {
  meetingsBetween_(first.getFullYear(), first.getMonth(), 1, days).forEach(function (x) {
    const at = new Date(x.s);
    const kind = meetingKind_(x.t);
    add(Utilities.formatDate(at, CONFIG.TIME_ZONE, 'yyyy-MM-dd'), Utilities.formatDate(at, CONFIG.TIME_ZONE, 'HH:mm'),
      kind, kind === 'elections' ? 'Elections' : kind === 'business' ? 'Business Meeting' : 'Meeting',
      x.t, Utilities.formatDate(at, CONFIG.TIME_ZONE, 'h:mm a'), '');
  });
  try {
    electionDates_(first.getFullYear()).forEach(function (d) {
      add(Utilities.formatDate(d, CONFIG.TIME_ZONE, 'yyyy-MM-dd'), '00:00', 'elections', 'Elections', 'Group elections', '', '');
    });
  } catch (e) { console.error(e); }
}

function electionDates_(year) {
  const sheet = SpreadsheetApp.openById(CONFIG.SERVICE_COMMITMENTS_ID).getSheetByName(String(year));
  if (!sheet) return [];
  const values = sheet.getDataRange().getDisplayValues();
  const h = findRow_(values, function (r) { return clean_(r[0]) === 'Service Position'; });
  if (h < 0) return [];
  const col = values[h].findIndex(function (c) { return /election/i.test(clean_(c)); });
  return col < 0 ? [] : values.slice(h + 1).map(function (r) { return parseUsDate_(r[col]); }).filter(Boolean);
}

function calendarEvents_() {
  return allEvents_().filter(function (e) {
    return ['Group Events', 'District Events', 'Northern New Jersey Events'].indexOf(e['Level'] || e['Section']) >= 0 ||
      /^(Area|Group) Events$/.test(e['Level'] || '');
  });
}

// ---------------------------------------------------------------------------
// Holiday events (the "Holiday Events" tab in the App Data sheet)
// The Holiday Alkathons tile shows on the home screen only while this tab has rows
// whose Date (or End Date, if filled in) is today or later.
// ---------------------------------------------------------------------------

const HOLIDAY_TAB = 'Holiday Events';

// "5:30 PM", "17:30", "noon", "midnight" or a time cell -> minutes after midnight (or null)
function holidayMinutes_(v) {
  if (v instanceof Date) return v.getHours() * 60 + v.getMinutes();
  const s = clean_(v).toLowerCase();
  if (!s) return null;
  if (s === 'noon') return 720;
  if (s === 'midnight') return 0;
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  const mi = Number(m[2] || 0);
  if (!m[3]) h = Number(m[1]);
  else if (m[3].charAt(0) === 'p') h += 12;
  return h * 60 + mi;
}

// Start/End/All Day for the "Add to calendar" menu, in the same shape as the Events tab.
function holidayCal_(d, until, startMin, endMin) {
  const ymd = function (x) { return Utilities.formatDate(x, CONFIG.TIME_ZONE, 'yyyy-MM-dd'); };
  const hm = function (n) { return (n < 600 ? '0' : '') + Math.floor(n / 60) + ':' + (n % 60 < 10 ? '0' : '') + (n % 60); };
  if (startMin == null) return { 'Start': ymd(d), 'End': ymd(until), 'All Day': 'yes' };
  let endDay = new Date(until.getTime());
  let end = endMin;
  if (end == null) { end = startMin + 180; }
  if (until.getTime() === d.getTime() && end <= startMin) endDay.setDate(endDay.getDate() + 1); // runs past midnight
  if (end >= 1440) { end -= 1440; endDay.setDate(endDay.getDate() + 1); }
  return { 'Start': ymd(d) + 'T' + hm(startMin), 'End': ymd(endDay) + 'T' + hm(end), 'All Day': 'no' };
}

function getHoliday_() {
  return cached_('holiday', function () {
    return safe_(function () { return { days: readHoliday_() }; });
  });
}

function holidayDate_(v) {
  if (v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  return parseUsDate_(v);
}

function readHoliday_() {
  const ss = SpreadsheetApp.openById(CONFIG.APP_DATA_ID);
  const sheet = ss.getSheetByName(HOLIDAY_TAB) || ss.getSheets().filter(function (s) { return /^holiday events/i.test(s.getName()); })[0];
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const head = values[0].map(function (h) { return clean_(h).toLowerCase(); });
  const col = function (re) { return head.findIndex(function (h) { return re.test(h); }); };
  const c = {
    date: col(/^date/), holiday: col(/^holiday/), title: col(/^title/), loc: col(/^location/), time: col(/^time/),
    det: col(/^details/), flyer: col(/^flyer/), mail: col(/^contact/), near: col(/^closest/), until: col(/^(end date|show until)/),
    st: col(/^start time/), et: col(/^end time/)
  };
  const cell = function (r, i) { return i >= 0 ? clean_(r[i]) : ''; };
  const today = new Date(Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
  const rows = [];
  values.slice(1).forEach(function (r, k) {
    const d = holidayDate_(r[c.date]);
    const title = cell(r, c.title);
    if (!d || !title) return;
    const until = (c.until >= 0 && holidayDate_(r[c.until])) || d;
    if (until < today) return;
    rows.push({
      t: d.getTime(), k: k, holiday: cell(r, c.holiday),
      mon: Utilities.formatDate(d, CONFIG.TIME_ZONE, 'MMM').toUpperCase(), day: Utilities.formatDate(d, CONFIG.TIME_ZONE, 'd'),
      when: Utilities.formatDate(d, CONFIG.TIME_ZONE, 'EEEE, MMMM d'),
      title: title, loc: cell(r, c.loc), time: cell(r, c.time), det: cell(r, c.det),
      flyer: cell(r, c.flyer), mail: cell(r, c.mail), near: /^y/i.test(cell(r, c.near)), row: k + 1
    });
    const e = rows[rows.length - 1];
    const times = holidayCal_(d, until, c.st >= 0 ? holidayMinutes_(r[c.st]) : null, c.et >= 0 ? holidayMinutes_(r[c.et]) : null);
    e.cal = {
      'Title': e.title, 'Location': e.loc, 'Flyer': e.flyer,
      'Details': [e.det, e.mail ? 'Contact: ' + e.mail : ''].filter(Boolean).join(' '),
      'Date': [e.when, e.time].filter(Boolean).join(', '),
      'Start': times['Start'], 'End': times['End'], 'All Day': times['All Day']
    };
  });
  rows.sort(function (a, b) { return (a.t - b.t) || ((b.near ? 1 : 0) - (a.near ? 1 : 0)) || (a.k - b.k); });
  const days = [];
  rows.forEach(function (e) {
    let g = days[days.length - 1];
    if (!g || g.t !== e.t) { g = { t: e.t, holiday: e.holiday, when: e.when, mon: e.mon, day: e.day, events: [] }; days.push(g); }
    if (!g.holiday && e.holiday) g.holiday = e.holiday;
    g.events.push(e);
  });
  days.forEach(function (g) { delete g.t; g.events.forEach(function (e) { delete e.t; delete e.k; }); });
  return days;
}

// ---------------------------------------------------------------------------
// Service positions
// ---------------------------------------------------------------------------

function readPositions_() {
  const now = new Date();
  const year = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy'));
  const month = Number(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'M'));
  const q = Math.floor((month - 1) / 3); // 0..3
  const quarterNames = ['Jan to Mar', 'Apr to June', 'July to Sept', 'Oct to Dec'];

  const ss = SpreadsheetApp.openById(CONFIG.SERVICE_COMMITMENTS_ID);
  const sheet = ss.getSheetByName(String(year)) || ss.getSheets()[0];
  const values = sheet.getDataRange().getDisplayValues();
  const h = findRow_(values, function (r) { return clean_(r[0]) === 'Service Position'; });
  if (h < 0) throw new Error('Could not find the "Service Position" header on the ' + sheet.getName() + ' tab.');

  const header = values[h];
  const firstQ = header.findIndex(function (c) { return /^Q1/i.test(clean_(c)); });
  const q1 = firstQ < 0 ? 3 : firstQ;
  const cur = q1 + q;

  const yearly = [], quarterly = [], other = [];
  for (let i = h + 1; i < values.length; i++) {
    const r = values[i];
    const role = clean_(r[0]);
    if (!role) continue;
    const term = clean_(r[1]);
    let raw = '';
    if (/year/i.test(term)) {
      for (let c = cur; c >= q1; c--) { if (filled_(r[c])) { raw = clean_(r[c]); break; } }
    } else if (/6\s*month/i.test(term)) {
      raw = filled_(r[cur]) ? clean_(r[cur]) : (cur - 1 >= q1 && filled_(r[cur - 1]) ? clean_(r[cur - 1]) : '');
    } else {
      raw = filled_(r[cur]) ? clean_(r[cur]) : '';
    }
    const parsed = splitHolder_(raw);
    const item = {
      role: role,
      term: term ? term.replace(/\bYears?\b/, function (m) { return m.toLowerCase(); }).replace(/\bMonths?\b/, function (m) { return m.toLowerCase(); }) : '',
      sobriety: clean_(r[2]),
      who: parsed.who,
      key: parsed.key,
      open: !parsed.who
    };
    if (/year/i.test(term)) yearly.push(item);
    else if (/month/i.test(term)) quarterly.push(item);
    else other.push(item);
  }

  // Election dates live in the "Election Dates" column next to the table.
  const eCol = header.findIndex(function (c) { return /election/i.test(clean_(c)); });
  let nextElection = '', nextElectionMs = 0;
  if (eCol >= 0) {
    const today = new Date(Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy/MM/dd'));
    for (let i = h + 1; i < values.length; i++) {
      const d = parseUsDate_(values[i][eCol]);
      if (d && d >= today) { nextElection = Utilities.formatDate(d, CONFIG.TIME_ZONE, 'EEE, MMM d'); nextElectionMs = d.getTime(); break; }
    }
  }

  return {
    year: year,
    quarterLabel: 'Q' + (q + 1) + ' ' + year + ' (' + quarterNames[q] + ')',
    yearly: yearly, quarterly: quarterly, other: other,
    nextElection: nextElection, nextElectionMs: nextElectionMs
  };
}

// "Sasha Y, Robin A (key)" -> who "Sasha Y", key "Robin A"
function splitHolder_(raw) {
  if (!raw) return { who: '', key: '' };
  const parts = raw.split(',').map(function (s) { return s.trim(); }).filter(String);
  let key = '';
  const people = [];
  parts.forEach(function (p) {
    if (/\(key\)/i.test(p)) key = p.replace(/\(key\)/i, '').trim();
    else people.push(p);
  });
  return { who: people.join(', '), key: key };
}

// ---------------------------------------------------------------------------
// App Data sheet (made by Setup.gs)
// ---------------------------------------------------------------------------

function readTab_(name) {
  const sheet = SpreadsheetApp.openById(CONFIG.APP_DATA_ID).getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getDisplayValues();
  const head = values[0].map(clean_);
  return values.slice(1).map(function (r) {
    const o = {};
    head.forEach(function (k, i) {
      if (k) o[k] = String(r[i] == null ? '' : r[i]).replace(/[​-‏‪-‮⁠﻿]/g, '').trim();
    });
    return o;
  });
}

function readMeta_(key) {
  const rows = readTab_('Meta');
  for (let i = 0; i < rows.length; i++) if (rows[i]['Key'] === key) return rows[i]['Value'];
  return '';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function safe_(fn) {
  try {
    return fn();
  } catch (e) {
    console.error(e && e.stack ? e.stack : e);
    return { error: 'This screen could not load. ' + (e && e.message ? e.message : '') };
  }
}

function clean_(v) {
  return String(v == null ? '' : v).replace(/[​-‏‪-‮⁠﻿]/g, '').replace(/\s+/g, ' ').trim();
}

function filled_(v) {
  const c = clean_(v);
  return !!c && c !== '-';
}

function findRow_(values, test) {
  for (let i = 0; i < values.length; i++) if (test(values[i])) return i;
  return -1;
}

function labelValue_(rows, re) {
  for (let i = 0; i < rows.length; i++) {
    for (let c = 0; c < rows[i].length; c++) {
      if (re.test(clean_(rows[i][c]))) {
        for (let k = c + 1; k < rows[i].length; k++) {
          const v = clean_(rows[i][k]);
          if (/^-?\$?\s*[\d,]+(\.\d+)?$/.test(v)) return v.indexOf('$') >= 0 ? v : '$' + v;
        }
      }
    }
  }
  return '';
}

function money_(v) {
  const n = parseFloat(clean_(v).replace(/[$,\s]/g, ''));
  return isNaN(n) || n === 0 ? 0 : Math.abs(n);
}

function parseUsDate_(v) {
  const m = clean_(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return null;
  let y = Number(m[3]);
  if (y < 100) y += 2000;
  return new Date(y, Number(m[1]) - 1, Number(m[2]));
}

// Oldest first. Undated rows go last; ties keep motion number, then sheet order.
function sortTime_(v) {
  const d = parseUsDate_(v);
  return d ? d.getTime() : Number.MAX_SAFE_INTEGER;
}

function sortChrono_(items) {
  items.sort(function (a, b) {
    if (a.t !== b.t) return a.t - b.t;
    const na = parseInt(a.n, 10), nb = parseInt(b.n, 10);
    if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
    return a.k - b.k;
  });
  items.forEach(function (x) { delete x.t; delete x.k; });
}

function prettyDate_(v) {
  const d = parseUsDate_(v);
  return d ? Utilities.formatDate(d, CONFIG.TIME_ZONE, 'MMM d, yyyy') : clean_(v);
}

function splitBullets_(text) {
  return String(text || '')
    .split(/\n|•/)
    .map(function (s) { return s.replace(/^[\s\-–]+/, '').trim(); })
    .filter(String);
}

// Makes every screen show fresh data right away (for example after editing a sheet).
function refreshAppNow() {
  CacheService.getScriptCache().removeAll(['meetEvents', 'home', 'homeOld', 'news', 'holiday', 'agendas'].concat(calendarCacheKeys_()));
  console.log('Cleared. The app will read the sheets fresh on the next open.');
}
