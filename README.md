# Members app for an A.A. group: setup guide

This is a small phone app for your group's members. It shows your next meeting, a month calendar, phone list, current trusted servants, events, announcements, treasury, minutes and motions. Members can send in announcements, which show once you approve them. Members open a link and type a group code. They don't need a Google account.

You can also give people who aren't members [a second code](#a-second-code-for-people-who-arent-members), which shows them the app without the group's business.

It runs free on your group's own Google account, and you update it by typing in Google Sheets. You don't need to know how to code. Plan on about an hour, plus time to type in your phone list.

Already using it? See [Updating your app](#updating-your-app). [CHANGELOG.md](CHANGELOG.md) lists what each version changed.

This was made by A.A. members to share with other groups. It is not an official A.A. product. Take it to your group conscience before you put anyone's information in it.

## Sample files

See what a filled-in set of sheets looks like before you start. These files are for a made-up group, Juniper Hollow. The people, phone numbers, money, meetings and documents are all invented. Click a link to download it, then open it in Google Sheets, Google Docs, Excel or Word.

| Sample | What it shows |
|---|---|
| [App Data](samples/app-data.xlsx?raw=true) | Phone list, weekly meetings, announcements, events, holiday events and minutes links |
| [Service Commitments](samples/service-commitments.xlsx?raw=true) | Who holds each position, by quarter |
| [Position Guide](samples/position-guide.xlsx?raw=true) | Terms, sobriety requirements and duties |
| [Checkbook Register](samples/checkbook-register.xlsx?raw=true) | Treasury balances and entries |
| [Book of Motions](samples/book-of-motions.xlsx?raw=true) | Motions and their outcomes |
| [Book of Current Practices](samples/book-of-current-practices.xlsx?raw=true) | The group's current practices |
| [Minutes, October](samples/minutes-october-2026.docx?raw=true) and [November](samples/minutes-november-2026.docx?raw=true) | Business meeting minutes |
| [Newcomer Packet](samples/newcomer-packet.docx?raw=true) | A welcome sheet for new members |
| [Event Flyer](samples/event-flyer.docx?raw=true) | A flyer an event can link to |

The links inside App Data go to example.org and don't open anything. Use these files as examples. Setup makes your group's own sheets in Part 3, so don't upload these in their place.

## Keep members' information private

Please read this part first and share it with your group.

- **Ask before you add anyone.** Each person decides whether to be listed, and what to show.
- **First name and last initial only**, everywhere: the phone list, positions, minutes and motions.
- **Anyone with the link and the code can see everything in the app.** That includes phone numbers and sobriety dates, if you add them. Give out the code at the meeting or directly to members. Never put it on a flyer, website or public page.
- **A second code for non-members still opens the phone list.** If you turn it on, treat it with care too. [What it shows](#a-second-code-for-people-who-arent-members)
- **Change the code on a schedule**, such as every quarter, and whenever it gets out. [Here's how](#change-the-group-code).
- **Never share the App Data sheet by link.** The phone list is in it. Setup keeps every sheet private, so only your group's Google account can open them. If a helper needs to edit one, share it with that person's email address only.
- **Protect the Google account.** Use a strong password and turn on 2-Step Verification. Agree on which two trusted servants hold the login, and change the password when they rotate out.
- **Never post your filled-in sheets or your group code** on GitHub or anywhere public.
- **When someone asks to be removed**, delete their row in the Phone List tab. Check the service positions, announcements and minutes too.

## What you need

- A computer. This is hard to do on a phone.
- A Google account that belongs to the group, such as a new free Gmail account. Avoid a personal account, because the app would stop if that person left.
- The five files that came with this guide: **Settings.gs**, **Code.gs**, **Setup.gs**, **Index.html** and **appsscript.json**.

Reading this on GitHub? Click a file's name in the list above this guide, then click the **Copy raw file** icon (two overlapping squares) to copy everything in it. If you were sent the files instead, open each one in a plain text program such as Notepad or TextEdit. Open Index.html that way too, because double-clicking it opens a web page.

## Part 1: Put the files into Google (15 minutes)

Sign in to the group's Google account, and only that account. A private or incognito window makes this easy. Being signed in to several Google accounts can cause errors.

1. Go to **script.google.com** and click **New project**. Click "Untitled project" at the top and name it for your group.
2. Click the gear on the left (**Project Settings**) and check **Show "appsscript.json" manifest file in editor**.
3. Click **Editor** (the **< >** icon) on the left. Now add the files. For each one, open the file that came with this guide, copy everything in it, and paste it in place of whatever is in the box.

| File | How to add it |
|---|---|
| Code.gs | It's already in the list. Click it, delete what's there, and paste. |
| appsscript.json | It's already in the list. Click it, delete what's there, and paste. |
| Settings.gs | Click **+** next to Files, choose **Script**, and name it **Settings**. Delete what's there and paste. |
| Setup.gs | Click **+**, choose **Script**, and name it **Setup**. Delete what's there and paste. |
| Index.html | Click **+**, choose **HTML**, and name it exactly **Index**. Delete what's there and paste. |

Google adds the ".gs" and ".html" endings for you. Click the **Save** icon when you're done.

## Part 2: Fill in your group's details (10 minutes)

1. Click **Settings.gs** in the file list. This is the only code file you need to edit. To change the look, see [Change the colors and logo](#change-the-colors-and-logo).
2. Change the words between the quote marks. Leave the quote marks and commas where they are. For example:

   `GROUP_NAME: 'Your Group Name',` becomes `GROUP_NAME: 'Sunrise Group',`

3. Fill in at least **GROUP_NAME** and **SHORT_NAME**. To hide anything else, leave it as `''`.
   Fill in **ADMIN_EMAIL** with the address that should hear about announcements waiting for approval.
4. If your text has an apostrophe, put a backslash before it: `'St. Mark\'s Group'`.
5. Click **Save**.
6. If your group isn't in the Eastern time zone, open **Project Settings** and change **Time zone**.

## Part 3: Run setup once (5 minutes)

1. Click **Setup.gs**. In the menu at the top, next to **Run** and **Debug**, choose **setupApp**. Click **Run**.
2. Google asks for permission. Click **Review permissions** and choose the group's account.
3. Google warns that it hasn't verified this app. That's its usual warning for a homemade script. Click **Advanced**, then **Go to (your project name)**. If you see checkboxes, check them all, then continue.

   One permission is to send email as that account. The app uses it only for the reminder about announcements waiting for approval.

   Google's wording says the script can see and edit all the Drive files in that account. The code uses only the sheets it makes. This is one more reason to use a separate group account.

4. When it finishes, the box at the bottom shows two things: a link to your new **Members App (private)** folder, and your **group code**, a random 6-digit number. Write the code down.

## Part 4: Fill in your sheets

Open the new folder in Google Drive. It has six sheets. Start with **App Data** and add the rest when you're ready. The app works with empty sheets. The [sample files](#sample-files) show each one filled in.

**Three rules for every sheet**
- Leave the bold heading row and the tab names as they are.
- Type dates like **3/15/2027**.
- Type times like **7:30 PM**.

### App Data

| Tab | What to type |
|---|---|
| Phone List | One row per person who said yes. **Can Sponsor** is Yes or No. **Sobriety Date** is optional and needs the full date. |
| Weekly Meetings | One row per meeting. See the example below. |
| Announcements | Date, title and message. A post you type here shows right away, for 30 days or until the **Show until** date. |
| Member Posts | Filled in by the app when a member sends an announcement. Set **Status** to Approved or Rejected. See [Approving announcements](#approving-announcements). |
| Our Events | **Level** is Group, District, Area or Region. An event disappears after its date. |
| Holiday Events | Optional. While it has upcoming rows, a Holiday Alkathons button shows on the home screen. **Time** is the text people read. **Start Time** and **End Time** are for the Add to calendar button. |
| Minutes | Date, title and a link to the document. See the note below. |
| Agendas | Optional. One row per business meeting. See [Business meeting agenda](#business-meeting-agenda). |
| Events from nnjaa.org, Meta | Leave these alone. The app uses them. |

**Weekly Meetings example.** Leave **Which weeks** blank for a meeting held every week. For anything else, type the weeks of the month: 1, 2, 3, 4, 5 or last.

| Day | Time | Meeting | Which weeks | Skip dates |
|---|---|---|---|---|
| Tuesday | 7:30 PM | Step Meeting | | 12/29/2026 |
| Tuesday | 7:30 PM | Anniversary Night | last | |
| Tuesday | 8:30 PM | Business Meeting | 2 | |

- Anniversary Night takes the place of the Step Meeting on the last Tuesday, because it's at the same time.
- There is no 7:30 meeting on December 29, because it's a skip date.
- Include the words **Business Meeting** in the name, and the app shows a reminder 10 days ahead.
- Include **Anniversary** or **Celebration** in the name, and the date shows on the Celebrants screen.

**Minutes links.** Members can only open a document you've shared. "Anyone with the link" works for everybody, and it also means anyone who gets that link can read it. Keep full names, phone numbers and personal matters out of minutes you share this way, or leave this tab empty.

### Business meeting agenda

Optional. In the **Agendas** tab, type the meeting's **Date** and put the agenda in the **Agenda** cell. From a week before the meeting, members see **See the business agenda** at the top of Home, and it stays up for two hours after the meeting starts. Non-members don't see it.

- The date must match a meeting in Weekly Meetings whose name includes **Business Meeting**.
- Start a heading line with `# ` and a list item with `- `. Press Alt+Enter (Option+Return on a Mac) for a new line inside the cell.
- To use a document instead, put only its web address in the cell. Members can open it only if you've shared it with them.
- Use first names and last initials only.

### The other five sheets

| Sheet | What to type |
|---|---|
| Service Commitments | One tab per year. Type names under the quarter they serve. For a yearly position, type the name under the quarter it starts, and it carries through that year. An empty box shows as "Open seat". Put election dates in the last column. Change, add or remove positions to fit your group. |
| Position Guide | Already filled in with common positions as a starting point. Change it to match your group. |
| Checkbook Register | Fill in the starting balance, prudent reserve and anniversary fund at the top of column C. Then add one row per deposit or withdrawal. The totals add themselves. |
| Book of Motions | Number, date, motion, and Passed or Failed. |
| Book of Current Practices | Motion number, date, type, the practice, and any notes. |

**Add our calendar.** If your group has a public Google Calendar, paste its ID into CALENDAR_ID in Settings.gs, and members get a button to add it on the Events and calendar screens. In Google Calendar, the ID is under the calendar's settings, **Integrate calendar**. The app's own meeting dates still come from Weekly Meetings.

**Optional buttons.** SHOW_SHEET_LINKS in Settings.gs adds buttons that open the full register, Book of Motions and Book of Current Practices. Turn it on only if you've shared those three sheets with your members, and never share App Data.

## Part 5: Turn the app on (5 minutes)

1. Go back to your project at **script.google.com**. Click **Deploy**, then **New deployment**.
2. Click the gear next to **Select type** and choose **Web app**.
3. Set **Execute as** to **Me**.
4. Set **Who has access** to **Anyone**. This lets members in without a Google account. They still need the group code. The code is hidden as it's typed, and the eye button shows it.
5. Click **Deploy** and copy the **Web app URL**. That's your app's link.
6. Try it on your phone and type the group code. Tap through every screen.

Before you give it to the group, open the link in a private window. You should see only the code screen. Then open the App Data sheet's address in that same window. Google should refuse to show it.

## Part 6: Share it with members

Give members the link and the code. The code screen shows how to save the app to an iPhone or Android home screen. Android phones remember the code until you change it. iPhones may ask for it again after the app has been closed, because Safari clears what this kind of page saves.

Members may see a line from Google saying the app was made by a Google Apps Script user. That's normal.

**WhatsApp chat.** To share a group chat, paste its invite link into WHATSAPP_LINK in Settings.gs. It shows at the top of Phone List with a QR code and a Share button, only after the group code. Anyone who gets the link can ask to join, so turn on member approval in WhatsApp.

**7th Tradition button.** Fill in CONTRIBUTION_LINK in Settings.gs. The 7th Tradition screen fits on one phone screen: a note that contributions come from A.A. members only, a button to pay from your own phone, a QR code another member can scan, and **Share the link**. A venmo.com link also shows the Venmo mark in the code.

**Newcomer Packet button.** Fill in NEWCOMER_LINK (or GROUP_WEBSITE) in Settings.gs and the home screen shows a Newcomer Packet tile. Tapping the tile opens the page. The small share icon in its corner shows a QR code a newcomer can scan from your phone, a button to send them the link, and **Read the Newcomer Packet** (**Open our website** if you only filled in GROUP_WEBSITE). Newcomers never get the app's link or code.

## Keeping it going

**Day to day.** Type in the sheets. Most changes show right away. Announcements can take 1 minute, positions on the home screen and holiday events 5, and meeting times 15. To skip the wait, run **refreshAppNow** from Code.gs.

### Approving announcements
Anyone with the group code (the member code, not GUEST_CODE) can send an announcement from the Announcements screen: a meeting cancellation, a meeting change, a new event or a general note. It shows their first name and last initial. Nobody sees it until you approve it.

1. Open the **App Data** sheet and click the **Member Posts** tab.
2. Read the post. In the **Status** column, choose **Approved** or **Rejected**. You can fix the wording first.
3. An approved post shows within about a minute. The calendar can take 5. A cancellation is marked in red. A post with a date also appears on the calendar and drops off after that date. A post without one shows for 30 days.

If ADMIN_EMAIL is filled in, that address gets an email the morning after a post arrives, and again every 3 days while anything is still Pending. To take down an approved post, change its Status to Rejected. Approving a cancellation does not remove the meeting itself. Add the date to **Skip dates** in Weekly Meetings for that.

The app holds up to 20 waiting posts and accepts up to 10 an hour.

### Change the group code
1. Open your project, click the gear (**Project Settings**), and scroll to **Script Properties**.
2. Click **Edit script properties**, change the value next to **APP_CODE**, and save. Use at least 6 digits, up to 12.
3. Everyone types the new code the next time they open the app. Leave the other properties alone.

### A second code for people who aren't members
This is optional. Someone who types it gets the app without Group Business (and the screens inside it), the current trusted servants, business meeting and election dates, the WhatsApp chat and the button for sending announcements. They **do** still see everything else, including the phone list, celebrants, announcements and the contribution link, so only give it to people you're comfortable showing those to.

1. In **Script Properties**, click **Add script property**.
2. Name it **GUEST_CODE** and enter a number of 6 to 12 digits that's different from APP_CODE, then save.

Use a number that's hard to guess, not 1234 or a year. Ten wrong tries lock the app for an hour, but a short or common number can still be guessed. If you print it on a flyer, anyone who sees the flyer can open the phone list.

To turn it off, delete GUEST_CODE. A phone using it goes back to the code screen. Members who typed it by mistake can tap **Members: enter the member code** at the bottom of Home.

**Change a setting.** Edit Settings.gs, save, then click **Deploy**, **Manage deployments**, the pencil, set **Version** to **New version**, and click **Deploy**. Don't choose New deployment, because that makes a different link.

**Get a newer version of the app.** See [Updating your app](#updating-your-app).

**Each December.** Setup made tabs for two years in Service Commitments. When you need the next one, duplicate a tab, name it for the new year, and replace the names and election dates.

**Northern New Jersey groups.** The app can also list events from nnjaa.org every morning. In Settings.gs, set **PULL_NNJAA_EVENTS** to `true` and fill in **MY_TOWNS** and **MY_DISTRICTS** with your own. **MY_KEYWORDS** also keeps any event that mentions words you choose. Save, run **startEventPull** once from Setup.gs, and publish a new version as described above. To stop, set it to `false`, save, run **stopEventPull**, and publish again.

## Change the colors and logo

The app looks fine without any changes, so skip this unless you want your own look. Everything here is in **Settings.gs**, so it stays put when you update the app. After a change, save and publish a new version (see **Change a setting** above).

A color is written as a code like `#2484C6`. Search the web for "color picker" to find the code for any color. Leave a color as `''` to keep the original. A mistyped code is ignored.

| Name in COLORS | What it colors | Starts as |
|---|---|---|
| `buttons` | Main buttons | black |
| `buttonText` | Words on main buttons | gold |
| `links` | Links and accent text | black |
| `tiles` | Home screen tiles and soft highlights | cream |
| `outlines` | Thin outlines | gold |
| `icons` | Most small icons and arrows | blue |
| `background` | Page background | white |

- **Dark mode:** phones set to dark use **DARK_COLORS**, which has the same names. Check both light and dark after a change.
- **The stripe across the top:** list your colors in **STRIPE_COLORS**, such as `['#B91C1C', '#FFFFFF', '#1D4ED8']`.
- **Logo:** by default it's a circle with the initials from SHORT_NAME. Change its colors in **LOGO_COLORS**, or put the address of a square picture anyone can open in **LOGO_URL**. This changes the logo inside the app, not the icon on a phone's home screen.

A few things keep their own colors, such as the Newcomer Packet tile, the share buttons and the selected tab at the bottom. Changing those means editing Index.html, and you'd have to keep track of that change when you update. Pick colors that are easy to read: dark words on light backgrounds, and light words on dark ones.

## Updating your app

The version you have is at the bottom of the **Resources** screen. No number there means 1.0.0 or older. [CHANGELOG.md](CHANGELOG.md) says what each version changed and whether it needs an extra step. You don't have to update. Your app keeps working as it is.

**By hand**
1. Read the CHANGELOG entries newer than your version.
2. Keep a copy of your current files, so you can go back.
3. If you never edited Code.gs, Setup.gs or Index.html, paste the new ones over the old ones. **Keep your own Settings.gs** and add any new lines the CHANGELOG names. If you did edit them, use an assistant as below, or your changes will be lost.
4. Do any extra step the CHANGELOG names.
5. Click **Deploy**, **Manage deployments**, the pencil, set **Version** to **New version**, and click **Deploy**. Your link stays the same. Don't run setupApp again.

### Updating with Claude

Claude can tell you what's new, help you decide, and fit the update around your own changes. Copy this and send it, with your current Code.gs, Setup.gs, Index.html, appsscript.json and Settings.gs attached. Blank out your email addresses, payment link and WhatsApp link in Settings.gs first.

> My A.A. group uses the members app from https://github.com/truenightfalls/aa-group-members-app. Pull the latest version and help me decide whether to update.
>
> 1. Find which version I have. Read CHANGELOG.md, tell me in plain words what's new since then and any extra steps, and ask me what I want before going on.
> 2. Compare my files with the original files for my version (the GitHub tag, such as v1.0.0) so you know which changes are mine. Keep my changes and my Settings.gs values, and only add the new settings lines.
> 3. If an update touches something I changed, show me both and ask me which to keep. Don't guess.
> 4. Show me what will change before you change anything, and tell me if it needs a new Google permission.
> 5. Don't publish until I say "publish". Publish as a new version of my existing deployment so my link stays the same.
>
> Never ask me for my filled-in sheets, phone list or group codes.

In a regular chat, Claude gives you the changed files and you paste them into script.google.com. If Claude can't open the GitHub link, download the repository with **Code**, then **Download ZIP**, and attach that too. Claude can make mistakes, so try the app with **Deploy**, **Test deployments** before you publish.

## Adding buttons or features with an AI assistant

If you want something the app doesn't do, such as another button, an AI assistant like Claude or ChatGPT can help you write the code. It can make mistakes, so test everything before members see it.

**What to give it**
- The code files: Code.gs, Setup.gs, Index.html and appsscript.json. It may also need Settings.gs. Blank out your email address, payment link and WhatsApp link first.
- Never give it your filled-in sheets, phone list, group codes, or screenshots that show members.

**What to ask for**

Say what the button should do and where it should go. Then add:

> Change as little as possible and tell me which files you changed. Don't add new permissions unless you tell me why. Anyone who has the app's link can read Index.html before typing the code, and can run any function in the .gs files whose name doesn't end with an underscore. Keep private links and information out of Index.html, send new requests through the api function in Code.gs, which checks the group code, and end every other new function name with an underscore.

**Test before members see it**
1. Copy the current files somewhere safe, so you can put them back.
2. Paste in the changes and save.
3. Click **Deploy**, then **Test deployments**, and open the web app address shown there. It runs your saved code, and members still see the old version. It uses your real sheets, so delete any test entries afterward.
4. When it works, publish a new version (see **Change a setting**).

If something breaks after you publish, click **Deploy**, **Manage deployments**, the pencil, choose the earlier number under **Version**, and click **Deploy**.

Pasting a newer version over these files by hand removes your additions. Keep a note of them, and see [Updating with Claude](#updating-with-claude).

## If something goes wrong

| What you see | What to do |
|---|---|
| "The app isn't set up yet" | Run **setupApp** (Part 3). |
| "Fill in Settings.gs first" | Change GROUP_NAME in Settings.gs, save, and run setupApp again. |
| A red error when you save or run | Usually a missing quote mark or comma in Settings.gs. Compare it with the original file. |
| "Too many wrong codes were tried" | After 10 different wrong codes, the app locks for everyone for up to an hour. The same wrong code counts only once. Wait, then try again. If it keeps happening, change the code. |
| "Sorry, unable to open the file at this time" | The phone or computer is probably signed in to several Google accounts. Try a private window. |
| "Could not find the ... header" | A bold heading was changed or deleted in that sheet. Put it back. |
| A member's announcement doesn't show | Its Status must say Approved. Then wait 1 minute. |
| A new entry doesn't show | Check that its date looks like 3/15/2027, then wait 15 minutes. |
| A changed setting doesn't show | Publish a new version (see Change a setting). |

**To shut the app down:** click **Deploy**, **Manage deployments**, then **Archive**. The link stops working. Then delete the folder in Drive if you no longer want the information kept.
