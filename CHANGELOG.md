# Changes

The version you have is at the bottom of the Resources screen. To update, see [Updating your app](README.md#updating-your-app).

## 1.2.1 (December 30, 2026)

**Fixed**
- The Share sign or card on the home screen now sits still, with no animation.

**To update**
- Replace Code.gs and Index.html. Keep your Settings.gs. No new settings and no new permissions.

## 1.2.0 (December 30, 2026)

**New**
- A share button in the bottom right corner of the home screen: a QR code another person can scan and a button to send them the app's link. The group code is never included.

**To update**
- Replace Code.gs and Index.html. Keep your Settings.gs. No new settings and no new permissions.

## 1.1.0 (December 29, 2026)

**New**
- An optional "Add our calendar to Google Calendar" button (CALENDAR_ID).
- Colors, the top stripe and the logo are now set in Settings.gs, so updates keep them.
- The version number shows at the bottom of the Resources screen.
- The guide explains how to update, with or without Claude.

**To update**
- Replace Code.gs and Index.html (Setup.gs didn't change). Keep your Settings.gs. appsscript.json didn't change, and there are no new permissions.
- Optional new Settings.gs lines: CALENDAR_ID, LOGO_URL, LOGO_COLORS, COLORS, DARK_COLORS, STRIPE_COLORS. Copy them from the new Settings.gs if you want them.
- If you changed colors or the logo in Index.html or Code.gs, put those codes in Settings.gs before you replace the files.

## 1.0.0 (December 29, 2026)

The first numbered version. Its latest changes:
- Resources: each group of links has its own box with a heading.
- Current Trusted Servants can show all, open or filled seats, and the Phone List has a "Can sponsor" checkbox.
- Fixed the filter menu reopening on iPhone.
- Your group's own meetings stand out in the month calendar.

**To update**
- Replace Code.gs, Setup.gs and Index.html, and keep your Settings.gs.
- Coming from a copy without the month calendar or member announcements: also replace appsscript.json, add `ADMIN_EMAIL: 'you@example.com',` to Settings.gs, choose **startPostReminders** in Setup.gs, click **Run** and allow the permission.
- To give non-members their own code, see "A second code for people who aren't members" in the guide.
