/**
 * YOUR GROUP'S SETTINGS
 *
 * This is the only code file you edit. Change the words between the 'quote marks' and
 * leave the quote marks, the commas and the names on the left alone.
 * If your text has an apostrophe, type it as \' (for example 'St. Mark\'s').
 * Leave a setting as '' (two quote marks, nothing between) to hide it.
 *
 * Don't put the group code in here. It lives in Project Settings > Script Properties.
 */

const SETTINGS = {
  GROUP_NAME: 'Your Group Name',
  SHORT_NAME: 'YGN',                      // initials, up to 4 letters; used in the logo
  FOOTER: 'YGN | District 00 | Area 00',  // small line on the Resources screen

  // Links on the Resources screen
  GROUP_WEBSITE: '',
  NEWCOMER_LINK: '',                      // a newcomer packet or page. Home has a Share button with a QR code for it
                                          // (it uses GROUP_WEBSITE if this is blank)
  PROFESSIONALS_LINK: '',                 // a page for professionals
  INTERGROUP_NAME: '',                    // your Intergroup or Central Office
  INTERGROUP_PHONE: '',                   // such as '(555) 555-0100'
  INTERGROUP_WEBSITE: '',                 // such as 'https://www.example.org/'

  // 7th Tradition button, such as 'https://venmo.com/u/NAME'. '' hides the button.
  // Get a group conscience first: this link can show a person's name.
  CONTRIBUTION_LINK: '',

  // Optional: a WhatsApp group invite link. Members see it on Phone List, after the group code.
  WHATSAPP_LINK: '',

  // Who gets the email when a member's announcement is waiting for approval? '' sends none.
  ADMIN_EMAIL: '',

  // Optional: your group's public Google Calendar ID. It adds an "Add our calendar" button for members. '' hides it.
  CALENDAR_ID: '',

  // Show members' sobriety dates on the phone list? true or false (no quote marks)
  // Celebrants uses the same dates, whichever you choose. To leave someone out of both, leave their date blank.
  SHOW_SOBRIETY_DATES: false,

  // Show "Open full ..." buttons for the checkbook register, Book of Motions and Book of Current Practices?
  // They only work for people you share those sheets with, so leave this false unless you've done that.
  SHOW_SHEET_LINKS: false,

  // Northern New Jersey groups only: also list events from nnjaa.org each morning? true or false
  PULL_NNJAA_EVENTS: false,
  // Which group and district events to keep (Northern NJ and Northeast events are always kept).
  MY_TOWNS: [],                           // such as ['Springfield', 'Riverton']
  MY_DISTRICTS: [],                       // such as ['01', '02']
  MY_KEYWORDS: [],                        // also keep any event that mentions these, such as ['young people']

  // ---------- Colors and logo ----------
  // Leave '' to keep the app's own look. A color is written like '#2484C6'.

  // A web address of a square picture anyone can open. '' draws a circle with your initials.
  LOGO_URL: '',
  // Colors of that circle.
  LOGO_COLORS: { circle: '', ring: '', letters: '' },

  // Phones set to light.
  COLORS: {
    buttons: '',       // main buttons
    buttonText: '',    // words on main buttons
    links: '',         // links and accent text
    tiles: '',         // Home screen tiles and soft highlights
    outlines: '',      // thin outlines
    icons: '',         // most small icons and arrows
    background: ''     // page background
  },
  // Phones set to dark. Same names as COLORS.
  DARK_COLORS: {
    buttons: '', buttonText: '', links: '', tiles: '', outlines: '', icons: '', background: ''
  },
  // The stripe across the top, left to right, such as ['#B91C1C', '#FFFFFF', '#1D4ED8']. [] keeps the original.
  STRIPE_COLORS: []
};
