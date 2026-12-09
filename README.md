# Family App

A private family site for photos, birthdays, and gatherings. One shared family password, no personal accounts.

## Make it yours

After the first deploy, open the site. A site nobody has claimed yet shows **Set up your family site**:

1. **The invite code** (SETUP_CODE, from whoever deployed the site), then your email, your own admin password, and the family password everyone else will use. Only the first person with the code can do this; after that the code does nothing. Change either password later in Settings, Admin, Passwords.
2. **Your name, the family leader, and the site name.** The family leader is the person your family gathers around (a grandmother, grandfather, mom, dad, or uncle). Say what the family calls them ("Grandma", "Papa", "Mammaw") and choose her, his, or their. The site adds you both and signs you in.
3. **Settings, Admin, Family details** opens next. Change any of it there later: the site name, the leader, the homepage headline. The stories section is named from it ("In Her Words", "In His Words"), and so are "Have a memory of ...?", "... through the years", and the word under the leader on the tree (Matriarch, Patriarch).
4. **Settings, Admin, Family tree.** Add the leader's children, grandchildren, brothers and sisters, and parents. Living relatives of the leader can sign in; switch "Can sign in" on (Edit profile) for anyone else, like a son-in-law.
5. **Share the family password** so everyone can come in, pick themselves, and start adding photos.

Everything else starts empty: photos, albums, birthdays, gatherings, prayer requests, recipes, and stories all come from the family.

## What's built

- **Come in:** the family password, then "Which one is you?" Pick yourself from the family (only people the admin allows to sign in are offered). A device id cookie records who added what. Five wrong passwords from one place in 15 minutes means a 15-minute wait.
- **Account menu and You page:** your page, your details, your calendar, switch person (same device, someone else), and log out.
- **Home:** a Polaroid that fades through up to 10 photos the admin chooses, each with a handwritten caption, the headline (Admin, Family details), featured albums mixing shared albums with automatic collections (a decade, Summers), and Everyone with photo counts.
- **Browse:** with no filters, every photo in a shuffled order that holds for the visit (Shuffle again for a new one). Sidebar filters for people, albums, occasions, and decades, shown as removable chips. Checking several people means photos with all of them. Sort: Shuffled, Newest first, Oldest first. Select mode changes many photos at once. Slideshow starts a slideshow of whatever is showing.
- **Slideshow:** full screen and dark, playing the view it came from at 3, 5, or 10 seconds, with names and dates, pause, previous and next, keyboard controls, and full screen. Tap to hide controls on phones.
- **Add photos:** drag in a batch, set a shared album, year, occasion, and a first comment for all of them. The "scans or photos of old prints" switch ignores camera dates. Thumbnails are made in the browser. After upload, tagging opens for that batch.
- **Tag photos:** one photo at a time, with people as chips, year, occasion, and Previous, Skip, and Save & next.
- **Photo page:** the photo centered with round previous and next buttons 20px from its edges (arrow keys and swiping work too), and under it its name (or occasion and year), who's in it, who added it and when, and emoji reactions. Comments open in a panel on the right (a drawer on phones), remembered on each device, with replies, emoji reactions on every comment, and Edit and Delete on your own. A new comment scrolls into view with a gold highlight. Reactions use one picker: search, sixteen family favorites, and every emoji below. Edit details opens beside the photo: photo name, who's here (with Use as profile photo), occasion, year or decade, albums, for the admin Show on the homepage with a Polaroid caption, and at the bottom Download original and Delete photo.
- **Prayer requests:** ask for prayer for someone in the family, any name, or no one in particular; tap Add to my prayers (it turns gold: I'm praying) so they can see your support. Whoever posted it (or the admin) can mark it answered with an update, edit, or remove it. On someone's day of remembrance, a card at the top asks everyone to pray for those who miss them.
- **My prayers and praying through:** My prayers lists the requests you've added. Pray through these shows them one at a time, full screen, at your own pace. Text reminders (Settings) sends one short text at the time you pray, with your prayers and family dates. Texting turns on once Twilio is set up: see docs/text-reminders-setup.md.
- **Albums:** shared albums. Anyone can start one; only whoever started it (or the admin) adds photos.
- **Family:** a family tree (children with partners, grandchildren, and deeper branches on request), earlier generations, find a person, and groups for extended family, family friends, and people not in the tree yet. Relationships are added on Edit a person or when adding someone.
- **Person pages:** profile photo, birthday, mailing address with copy, anniversary, coming up, family, often photographed with, and their photos. Edit a person covers name, birthday with optional year, address with a share switch, important dates, family, in memory, and removing them.
- **Birthdays and gatherings:** a month calendar with colored dots, upcoming birthday cards ("Turns 52" when a birth year is saved), gatherings with edit and delete, an address book, and a calendar feed for Google, Apple, and Outlook.
- **Admin:** Family details (site name, family leader, homepage headline), Homepage photos, Recently deleted with Restore, and changing the family password and your own admin email and password.

## Permissions

- Anyone with the family password can add photos, tags, people, birthdays, dates, gatherings, albums, family relationships, comments, and reactions.
- People can edit or remove what their own device added. Filling in something blank (a year, a first profile photo) is open to everyone; changing what someone else set is not.
- Whoever started an album, or the admin, can rename or delete it. Taking a photo out of an album is for whoever put it there, whoever started the album, or the admin. The photo stays on the site.
- Comments and prayer requests can be deleted by whoever wrote them, or the admin. Reactions belong to the device that added them; tapping one again takes it back.
- Naming a photo is open while it has no name; renaming it is for whoever added the photo, or the admin.
- The admin password (the admin) can edit and remove anything, and sees the Admin section (Homepage photos, Recently deleted, Family password).
- Removals are soft deletes (deleted_at, deleted_by_name). the admin can restore anything from Recently deleted for 30 days, and older removals are still in the database. Photo files are never deleted from R2.

## Setup

1. Install: npm install
2. Database: create a Neon Postgres database. Put the URL in .env as DATABASE_URL, then run npm run db:setup
3. Photo storage: create a Cloudflare R2 bucket. Keep public access off. Create an R2 API token with read and write on that bucket. Add the CORS policy below so browsers can upload directly.
4. Invite code: set SETUP_CODE to a code you make up (like FAMILY-7Q2M-K8RD) and give it to the new owner. They choose the admin and family passwords on the site. (FAMILY_PASSWORD_HASH is optional. ADMIN_PASSWORD_HASH, from npm run hash-password -- "password", is the maintainer's key: it always signs in as admin, whatever the owner chooses, and the setup screen tells the owner it exists.)
5. Secrets: SESSION_SECRET from openssl rand -base64 48, CALENDAR_TOKEN from openssl rand -hex 24
6. Run locally: npm run dev
7. Deploy: push to GitHub, import into Vercel, and add the same environment variables. Every production build runs the database setup first, so new tables and columns are added before the new code goes live. Make a Neon backup branch before publishing a change that touches db/schema.sql.

R2 CORS policy (replace the domain):

```json
[
  {
    "AllowedOrigins": ["https://your-domain.example", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

## Privacy notes

- The R2 bucket is private. Images are only reachable through signed links that expire after an hour, and those links are only generated after the password check.
- Every page sends noindex headers and robots.txt disallows everything.
- The calendar feed is reachable without the password, so it uses a long random token. It holds names, dates, anniversary notes, and gathering times; addresses, phones and emails stay on the site.
- Changing the family password from the site signs out every family device. The admin stays signed in. Rotating SESSION_SECRET signs out everyone, admin included.
- Contact details marked not shared are visible only to the admin and the person themselves.
- A shared photo link shows that photo in link previews only when it carries the share code the photo page adds (?k=...), so guessing photo numbers gets nothing. The admin can turn previews off in Settings.
