/**
 * Setup. Run setupApp once. It makes a private folder in your Google Drive with the
 * sheets the app reads, and picks a random group code.
 *
 * Nothing here shares any file with anyone. Nothing here ever overwrites what your
 * group types, except the "Events from nnjaa.org" tab if you turn that setting on.
 */

const TABS = {
  'Phone List': ['Name', 'Pronouns', 'Phone', 'Can Sponsor', 'Note to New Member', 'Sobriety Date'],
  'Weekly Meetings': ['Day', 'Time', 'Meeting', 'Which weeks', 'Skip dates'],
  'Announcements': ['Date', 'Title', 'Message', 'Link (optional)', 'Show until (optional)'],
  'Our Events': ['Level', 'Title', 'Location', 'Date', 'Start Time', 'End Time', 'Details', 'Flyer Link'],
  'Holiday Events': ['Date', 'Holiday', 'Title', 'Location', 'Time', 'Details', 'Flyer Link', 'Contact Email', 'Closest to Us', 'End Date', 'Start Time', 'End Time'],
  'Minutes': ['Date', 'Title', 'Link'],
  'Agendas': ['Date', 'Agenda'],
  'Events from nnjaa.org': ['Section', 'Title', 'Location', 'Date', 'Details', 'Flyer', 'Month', 'Day', 'Start', 'End', 'All Day', 'Level'],
  'Meta': ['Key', 'Value']
};

function setupApp() {
  if (isDemo_()) throw new Error('This is the demo. It sets itself up.');
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('APP_DATA_ID')) throw new Error('Setup has already been run. Your sheets are in your Google Drive.');
  if (SETTINGS.GROUP_NAME === 'Your Group Name') throw new Error('Fill in Settings.gs first (at least GROUP_NAME and SHORT_NAME), save, and run this again.');
  const year = new Date().getFullYear();
  const folder = DriveApp.createFolder(SETTINGS.GROUP_NAME + ' Members App (private)');
  const ids = {};

  ids.SERVICE_COMMITMENTS_ID = makeSheet_(folder, 'Service Commitments', function (ss) {
    // One tab per year. The app opens the tab named for the current year.
    [year, year + 1].forEach(function (y, i) {
      const sh = i === 0 ? ss.getSheets()[0].setName(String(y)) : ss.insertSheet(String(y));
      putText_(sh, buildServiceCommitments_(y));
      sh.getRange(3, 1, 1, 9).setFontWeight('bold');
      sh.setColumnWidth(1, 200);
    });
  });
  ids.POSITION_GUIDE_ID = makeSheet_(folder, 'Position Guide', function (ss) {
    const sh = ss.getSheets()[0].setName('Guide');
    putText_(sh, buildPositionGuide_());
    sh.getRange(1, 1, 1, 4).setFontWeight('bold');
    sh.setColumnWidth(4, 480);
  });
  ids.BOOK_OF_MOTIONS_ID = makeSheet_(folder, 'Book of Motions', function (ss) {
    const sh = ss.getSheets()[0].setName('Motions');
    putText_(sh, [['#', 'Date', 'Motion', 'Outcome']]);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold');
    sh.setColumnWidth(3, 480);
  });
  ids.BOOK_OF_PRACTICES_ID = makeSheet_(folder, 'Book of Current Practices', function (ss) {
    const sh = ss.getSheets()[0].setName('Practices');
    putText_(sh, [['Motion #', 'Date', 'Type', 'Practice', 'Notes']]);
    sh.getRange(1, 1, 1, 5).setFontWeight('bold');
    sh.setColumnWidth(4, 420);
  });
  ids.CHECKBOOK_REGISTER_ID = makeSheet_(folder, 'Checkbook Register', function (ss) {
    const sh = ss.getSheets()[0].setName('Register');
    sh.getRange('A:A').setNumberFormat('@');
    sh.getRange('F9:G').setNumberFormat('$#,##0.00');
    sh.getRange('C2:C6').setNumberFormat('$#,##0.00');
    sh.getRange(1, 1, 8, 7).setValues([
      ['Checkbook Register', '', '', '', '', '', ''],
      ['Currently available', '', '=C3-C4-C5', '', '', '', ''],
      ['Total funds', '', '=C6+SUM(G9:G)-SUM(F9:F)', '', '', '', ''],
      ['Prudent reserve', '', 0, '', '', '', ''],
      ['Anniversary fund', '', 0, '', '', '', ''],
      ['Starting balance', '', 0, '', '', '', ''],
      ['', '', '', '', '', '', ''],
      ['Date', 'Check #', 'Description', 'Method', 'Category', 'Withdrawal', 'Deposit']
    ]);
    sh.getRange(8, 1, 1, 7).setFontWeight('bold');
    sh.setColumnWidth(3, 260);
  });
  // The phone list is in this one. Keep it private.
  ids.APP_DATA_ID = makeSheet_(folder, 'App Data (private, has the phone list)', function (ss) {
    Object.keys(TABS).forEach(function (name, i) {
      const sh = i === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name);
      sh.getRange(1, 1, sh.getMaxRows(), TABS[name].length).setNumberFormat('@');   // keep what people type exactly as typed
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    });
  });

  addPostsSheet_(ids.APP_DATA_ID);
  if (!reminderTimers_().length) ScriptApp.newTrigger('remindPending').timeBased().everyDays(1).atHour(7).create();

  const code = String(100000 + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 900000);
  ids.APP_CODE = code;
  props.setProperties(ids);
  console.log('Your sheets are ready: ' + folder.getUrl());
  console.log('Your group code is ' + code + '. To change it: Project Settings > Script Properties > APP_CODE.');
  console.log('Next: fill in the sheets, then Deploy > New deployment > Web app.');
}

/** Upgrading from 1.0.0? Run this once. It adds the empty Agendas tab to App Data. Safe to run again. */
function addAgendaTab() {
  if (isDemo_()) throw new Error('This is the demo. It sets itself up.');
  const id = PropertiesService.getScriptProperties().getProperty('APP_DATA_ID');
  if (!id) throw new Error('Run setupApp first.');
  const ss = SpreadsheetApp.openById(id);
  if (ss.getSheetByName('Agendas')) return console.log('The Agendas tab is already there.');
  const sh = ss.insertSheet('Agendas');
  sh.getRange(1, 1, sh.getMaxRows(), 2).setNumberFormat('@');
  sh.getRange(1, 1, 1, 2).setValues([TABS['Agendas']]).setFontWeight('bold');
  sh.setColumnWidth(2, 600);
  sh.setFrozenRows(1);
  console.log('Added the Agendas tab to App Data.');
}

// The "Member Posts" tab, with its Pending / Approved / Rejected drop-down.
function addPostsSheet_(appDataId) {
  const ss = SpreadsheetApp.openById(appDataId);
  if (ss.getSheetByName('Member Posts')) return;
  const sh = ss.insertSheet('Member Posts');
  sh.getRange(1, 1, 1, 8).setValues([['Posted', 'Category', 'Title', 'Message', 'Posted By', 'About Date', 'Status', 'Reminded']]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange('B2:E').setNumberFormat('@');
  sh.getRange('G2:G').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Pending', 'Approved', 'Rejected'], true).build());
}

// ---------------------------------------------------------------------------
// Email about member announcements waiting for approval
// ---------------------------------------------------------------------------

const PENDING_REMINDER_DAYS = 3;

/** Upgrading from an older version? Run this once. */
function startPostReminders() {
  if (isDemo_()) throw new Error('This is the demo. It sends no email.');
  if (reminderTimers_().length) throw new Error('The daily reminder check is already on.');
  if (!SETTINGS.ADMIN_EMAIL) throw new Error('Fill in ADMIN_EMAIL in Settings.gs first.');
  ScriptApp.newTrigger('remindPending').timeBased().everyDays(1).atHour(7).create();
}

function reminderTimers_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'remindPending'; });
}

/** Run by the daily timer. Only a real timer knows its own ID, so a visitor's browser can't run this. */
function remindPending(e) {
  const id = e && e.triggerUid ? String(e.triggerUid) : '';
  if (!id || !reminderTimers_().some(function (t) { return String(t.getUniqueId()) === id; })) throw new Error('Only the daily timer can run this.');
  remindPendingPosts_();
}

// Emails on the first morning after a post arrives, then every few days until its Status changes.
function remindPendingPosts_() {
  if (!SETTINGS.ADMIN_EMAIL) return;
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('APP_DATA_ID'));
  const sheet = ss.getSheetByName('Member Posts');
  if (!sheet || sheet.getLastRow() < 2) return;
  const tz = Session.getScriptTimeZone();
  const day = function (d) { return Date.parse(Utilities.formatDate(d, tz, 'yyyy-MM-dd')); };
  const now = new Date();
  const pending = [];
  let due = false;
  sheet.getDataRange().getValues().slice(1).forEach(function (r, i) {
    if (!/^pending$/i.test(clean_(r[6]))) return;
    pending.push({ row: i + 2, r: r });
    if (!(r[7] instanceof Date) || (day(now) - day(r[7])) / 86400000 >= PENDING_REMINDER_DAYS) due = true;
  });
  if (!due) return;
  const date = function (d) { return d instanceof Date ? Utilities.formatDate(d, tz, 'EEE, MMM d') : String(d || ''); };
  const list = pending.map(function (p) {
    return [clean_(p.r[1]) + ': ' + clean_(p.r[2]), p.r[5] ? 'About: ' + date(p.r[5]) : '',
      'From: ' + clean_(p.r[4]) + ', sent ' + date(p.r[0]), String(p.r[3])].filter(String).join('\n');
  }).join('\n\n');
  MailApp.sendEmail(SETTINGS.ADMIN_EMAIL,
    SETTINGS.SHORT_NAME + ' app: ' + pending.length + (pending.length === 1 ? ' announcement' : ' announcements') + ' waiting for approval',
    list + '\n\nTo decide, open the Member Posts tab and set Status to Approved or Rejected:\n' + ss.getUrl() + '#gid=' + sheet.getSheetId(),
    { htmlBody: list.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>') +
      '<br><br>To decide, <a href="' + ss.getUrl() + '#gid=' + sheet.getSheetId() + '">open the Member Posts tab</a> and set Status to Approved or Rejected.' });
  pending.forEach(function (p) { sheet.getRange(p.row, 8).setValue(now); });
}

function buildServiceCommitments_(year) {
  const rows = [
    ['Business Chair', '1 Year'], ['Alt Business Chair', '1 Year'],
    ['Secretary', '1 Year'], ['Alt Secretary', '1 Year'],
    ['Treasurer', '1 Year'], ['Alt Treasurer', '1 Year'],
    ['Intergroup Delegate', '1 Year'], ['Alt Intergroup Delegate', '1 Year'],
    ['Meeting Chairperson', '3 Months'], ['Coffee Maker', '3 Months'],
    ['Setup / Clean Up', '3 Months'], ['Greeter', '3 Months'], ['Literature', '6 Months'], ['Website Liaison', 'As needed']
  ];
  return [['Service Commitments ' + year], [''],
    ['Service Position', 'Term', 'Sobriety', 'Q1 (Jan to Mar)', 'Q2 (Apr to June)', 'Q3 (July to Sept)', 'Q4 (Oct to Dec)', '', 'Election Dates']].concat(rows);
}

function buildPositionGuide_() {
  return [
    ['Service Position', 'Term', 'Sobriety', 'Responsibilities'],
    ['Business Chair', '1 Year', '1 year', 'Runs the monthly business meeting\nKeeps discussion on the agenda and on time\nMakes sure motions are clear before a vote'],
    ['Alt Business Chair', '', '', ''],
    ['Secretary', '1 Year', '6 months', 'Takes minutes at the business meeting\nShares the minutes with the group\nKeeps the Book of Motions current'],
    ['Alt Secretary', '', '', ''],
    ['Treasurer', '1 Year', '1 year', 'Counts the 7th Tradition basket with a second member\nKeeps the checkbook register\nGives a short treasury report each month'],
    ['Alt Treasurer', '', '', ''],
    ['Intergroup Delegate', '1 Year', '1 year', 'Attends the monthly Intergroup meeting\nBrings back news and events to the group'],
    ['Alt Intergroup Delegate', '', '', ''],
    ['Meeting Chairperson', '3 Months', '90 days', 'Opens and closes the meeting\nPicks speakers or topics\nReads the group announcements'],
    ['Coffee Maker', '3 Months', '30 days', 'Makes coffee before the meeting\nKeeps cups, sugar and creamer stocked'],
    ['Setup / Clean Up', '3 Months', '30 days', 'Sets out chairs and literature\nPuts the room back the way we found it\nThe key holder locks up'],
    ['Greeter', '3 Months', 'None', 'Welcomes people at the door\nPoints newcomers to the phone list and literature'],
    ['Literature', '6 Months', '90 days', 'Keeps the literature table stocked\nOrders books and pamphlets with the Treasurer'],
    ['Website Liaison', 'As needed', 'None', 'Keeps the meeting listing and website up to date']
  ];
}

function makeSheet_(folder, name, fill) {
  const ss = SpreadsheetApp.create(SETTINGS.SHORT_NAME + ' ' + name);
  fill(ss);
  DriveApp.getFileById(ss.getId()).moveTo(folder);   // private: only this account can open it
  return ss.getId();
}

/** Writes rows as plain text so dates stay exactly as typed. */
function putText_(sh, rows) {
  const width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
  const padded = rows.map(function (r) { return r.concat(new Array(width - r.length).fill('')); });
  sh.getRange(1, 1, sh.getMaxRows(), width).setNumberFormat('@');
  sh.getRange(1, 1, padded.length, width).setValues(padded);
}

// ---------------------------------------------------------------------------
// Optional, for Northern New Jersey groups: events from nnjaa.org
// Set PULL_NNJAA_EVENTS to true in Settings.gs, then run startEventPull once.
// ---------------------------------------------------------------------------

const NNJAA = {
  EVENT_SOURCES: [
    ['Group Events', 'https://nnjaa.org/news_events/group_events.php', 'group'],
    ['District Events', 'https://nnjaa.org/news_events/district_events.php', 'district'],
    ['Northern New Jersey Events', 'https://nnjaa.org/news_events/north_jersey_events.php', 'all'],
    ['Northeast Region Events', 'https://nnjaa.org/news_events/northeast_events.php', 'all']
  ],
  // Which nnjaa.org listings to leave out, by title, in this order.
  // 1. Always keep these.
  KEEP_TITLE_KEYWORDS: ['delegates meeting'],
  // 2. Always leave these out: Bookers, committee business, and announcements that aren't events.
  SKIP_TITLE_KEYWORDS: [
    'booker', 'committee meeting', 'chair orientation',
    'announcement', 'share44', 'email address', 'location change', 'meeting moved', 'meeting format'
  ],
  // 3. Leave out anything else with "committee" in the title, unless it is
  //    something a committee is putting on for everyone.
  COMMITTEE_OPEN_KEYWORDS: [
    'dinner', 'luncheon', 'breakfast', 'brunch', 'picnic', 'potluck', 'barbecue', 'bbq',
    'dance', 'party', 'celebration', 'anniversary', 'alkathon', 'workshop', 'open house'
  ],
  LATER_SECTION: 'Save the Date',
  LATER_FROM_SECTIONS: ['Northern New Jersey Events', 'Northeast Region Events'],
  USER_AGENT: 'Mozilla/5.0 (compatible; EventsReader/1.0)'
};

/** Pulls the events now and again every morning. Works once; after that the timer does it. */
function startEventPull() {
  if (isDemo_()) throw new Error('This is the demo. Its own timer does this.');
  if (!SETTINGS.PULL_NNJAA_EVENTS) throw new Error('Set PULL_NNJAA_EVENTS to true in Settings.gs first.');
  if (eventTimers_().length) throw new Error('The morning event refresh is already on.');
  pullEvents_();
  ScriptApp.newTrigger('pullEvents').timeBased().everyDays(1).atHour(5).create();
  console.log('Events are loaded and will refresh every morning.');
}

/** To stop: set PULL_NNJAA_EVENTS to false in Settings.gs, then run this once. */
function stopEventPull() {
  // Visitors' browsers can reach functions like this one, so it only works once the setting is off.
  if (SETTINGS.PULL_NNJAA_EVENTS) throw new Error('Set PULL_NNJAA_EVENTS to false in Settings.gs first.');
  eventTimers_().forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

function eventTimers_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'pullEvents'; });
}

/** Run by the morning timer. Only a real timer knows its own ID, so a visitor's browser can't run this. */
function pullEvents(e) {
  const id = e && e.triggerUid ? String(e.triggerUid) : '';
  if (!id || !eventTimers_().some(function (t) { return String(t.getUniqueId()) === id; })) throw new Error('Only the morning timer can run this.');
  if (SETTINGS.PULL_NNJAA_EVENTS) pullEvents_();
}

function pullEvents_() {
  const seen = {};
  const rows = [];
  NNJAA.EVENT_SOURCES.forEach(function (src) {
    const section = src[0], url = src[1], mode = src[2];
    parseEventsPage_(url).forEach(function (ev) {
      if (!keepEvent_(mode, ev)) return;
      const flyerName = ev.flyer ? ev.flyer.split('/').pop().toLowerCase() : '';
      const k1 = flyerName ? 'f:' + flyerName : '';
      const k2 = 't:' + ev.title.toLowerCase();
      if ((k1 && seen[k1]) || seen[k2]) return;
      if (k1) seen[k1] = true;
      seen[k2] = true;
      const badge = dateBadge_(ev.date);
      const when = parseEventWhen_(ev.date);
      rows.push([section, ev.title, ev.location, ev.date, ev.details, ev.flyer || '', badge.month, badge.day,
        when ? when.start : '', when ? when.end : '', when ? (when.allDay ? 'yes' : 'no') : '', section]);
    });
  });
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('APP_DATA_ID'));
  writeTab_(ss, 'Events from nnjaa.org', splitByDate_(rows));
  writeTab_(ss, 'Meta', [['Events updated', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, h:mm a')]]);
}

function writeTab_(ss, name, rows) {
  const sh = ss.getSheetByName(name);
  sh.clearContents();
  putText_(sh, [TABS[name]].concat(rows));
}

function splitByDate_(rows) {
  const tz = Session.getScriptTimeZone();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const now = new Date();
  const cutoff = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth() + 2, 1), tz, 'yyyy-MM-dd');
  const soon = [], later = [];
  rows.forEach(function (r) {
    const start = String(r[8] || '').slice(0, 10), end = String(r[9] || r[8] || '').slice(0, 10);
    if (end && end < today) return;
    if (start && start >= cutoff && NNJAA.LATER_FROM_SECTIONS.indexOf(r[0]) >= 0) { r[0] = NNJAA.LATER_SECTION; later.push(r); }
    else soon.push(r);
  });
  later.sort(function (x, y) { return String(x[8]) < String(y[8]) ? -1 : 1; });
  return soon.concat(later);
}

function parseEventsPage_(url) {
  const resp = UrlFetchApp.fetch(url, { headers: { 'User-Agent': NNJAA.USER_AGENT }, muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) throw new Error('nnjaa.org answered ' + resp.getResponseCode() + ' for ' + url);
  const content = resp.getContentText('windows-1252');
  let m = content.match(/<div id="eventListings">([\s\S]*?)<div class="pageFooter">/);
  if (!m) m = content.match(/<div id="eventListings">([\s\S]*)$/);
  const section = m ? m[1] : '';
  const events = [];
  section.split('<hr class="eventSeparator"').forEach(function (chunk) {
    if (chunk.indexOf('class="eventListing"') < 0) return;
    const title = extractField_(chunk, 'Event:').join(' ');
    if (!title) return;
    events.push({
      title: title,
      location: extractField_(chunk, 'Location:').join(', '),
      date: extractField_(chunk, 'Date:').join(', '),
      details: extractField_(chunk, 'Details:').join(' '),
      flyer: extractFlyer_(chunk, url),
      raw: chunk
    });
  });
  return events;
}

function extractField_(block, label) {
  const re = new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</div>\\s*<div class="content">([\\s\\S]*?)<div class="clear">');
  const m = block.match(re);
  if (!m) return [];
  const out = [];
  const divRe = /<div>([\s\S]*?)<\/div>/g;
  let d;
  while ((d = divRe.exec(m[1])) !== null) {
    const line = decodeEntities_(d[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (line) out.push(line);
  }
  return out;
}

function extractFlyer_(block, pageUrl) {
  const m = block.match(/<a[^>]+href="([^"]+)">View Flyer<\/a>/);
  if (!m) return '';
  const href = decodeEntities_(m[1]);
  if (/^https?:/i.test(href)) return href;
  return pageUrl.slice(0, pageUrl.lastIndexOf('/') + 1) + href;
}

/** True when a listing should be left out because of its title. See the three rules in NNJAA. */
function skipTitle_(text) {
  const title = String(text || '').toLowerCase();
  const has = function (list) { return list.some(function (k) { return title.indexOf(k) >= 0; }); };
  if (has(NNJAA.KEEP_TITLE_KEYWORDS)) return false;
  if (has(NNJAA.SKIP_TITLE_KEYWORDS)) return true;
  return title.indexOf('committee') >= 0 && !has(NNJAA.COMMITTEE_OPEN_KEYWORDS);
}

function keepEvent_(mode, ev) {
  if (skipTitle_(ev.title)) return false;
  if (mode === 'all') return true;
  const text = ev.raw.toLowerCase();
  if ((SETTINGS.MY_KEYWORDS || []).some(function (k) { return text.indexOf(k.toLowerCase()) >= 0; })) return true;
  if (mode === 'district') {
    const m = ev.raw.match(/district=([0-9\-]+)/);
    if (!m) return false;
    return m[1].split(/[\-,]/).some(function (n) { return SETTINGS.MY_DISTRICTS.indexOf(n) >= 0; });
  }
  if (mode === 'group') {
    return SETTINGS.MY_TOWNS.some(function (t) { return text.indexOf(t.toLowerCase()) >= 0; });
  }
  return false;
}

function parseEventWhen_(text, keepYear) {
  const t = String(text || '');
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  let mo, day, endDay, rest;
  const m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?((?:\s*(?:,|-|–|&|and|through|thru|to)?\s*\d{1,2}(?:st|nd|rd|th)?\b(?!\s*(?::|am\b|pm\b|a\.m|p\.m)))*)/i);
  if (m) {
    mo = months.indexOf(m[1].toLowerCase());
    day = Number(m[2]);
    const more = (m[3] || '').match(/\d{1,2}/g) || [];
    endDay = more.length ? Math.max.apply(null, more.map(Number)) : day;
    rest = t.slice(m.index + m[0].length);
  } else {
    const n = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (!n) return null;
    mo = Number(n[1]) - 1; day = Number(n[2]); endDay = day;
    rest = t.slice(n.index + n[0].length);
  }
  if (mo < 0 || mo > 11 || day < 1 || day > 31) return null;
  if (endDay < day || endDay > 31) endDay = day;
  const yearMatch = t.match(/\b(20\d{2})\b/);
  const now = new Date();
  let year = yearMatch ? Number(yearMatch[1]) : now.getFullYear();
  if (!yearMatch && !keepYear) {
    const guess = new Date(year, mo, day);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (guess < today) year += 1;
  }
  const pad = function (x) { return (x < 10 ? '0' : '') + x; };
  const ymd = function (y, mm, d) { return y + '-' + pad(mm + 1) + '-' + pad(d); };
  if (endDay > day) return { start: ymd(year, mo, day), end: ymd(year, mo, endDay), allDay: true };
  const tm = rest.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)/i);
  if (!tm) return { start: ymd(year, mo, day), end: ymd(year, mo, day), allDay: true };
  let h = Number(tm[1]) % 12;
  if (/^p/i.test(tm[3])) h += 12;
  const min = Number(tm[2] || 0);
  let endH = Math.min(h + 2, 23), endMin = min;
  const after = rest.slice(tm.index + tm[0].length);
  const et = after.match(/^\s*(?:-|–|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/i);
  if (et) {
    let eh = Number(et[1]) % 12;
    if (et[3] ? /^p/i.test(et[3]) : h >= 12) eh += 12;
    const em = Number(et[2] || 0);
    if (eh * 60 + em > h * 60 + min) { endH = eh; endMin = em; }
  }
  return { start: ymd(year, mo, day) + 'T' + pad(h) + ':' + pad(min), end: ymd(year, mo, day) + 'T' + pad(endH) + ':' + pad(endMin), allDay: false };
}

function dateBadge_(text) {
  const m = String(text || '').match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (m) return { month: m[1].toUpperCase(), day: String(Number(m[2])) };
  const n = String(text || '').match(/\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/);
  if (n) {
    const names = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const mo = Number(n[1]);
    if (mo >= 1 && mo <= 12) return { month: names[mo - 1], day: String(Number(n[2])) };
  }
  return { month: '', day: '' };
}

function decodeEntities_(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&ndash;/g, '–').replace(/&mdash;/g, '—')
    .replace(/&amp;/g, '&');
}
