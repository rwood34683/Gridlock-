# One account across devices

## Joining the beta

Use **Sign in** if you already have an account. For the first sign-up, choose
**Create an invited account**, use the exact address that was invited and
confirm it from your inbox. Then sign in. If the invitation is refused,
check the email spelling or open **Support** on the form. Resetting a
password does not grant an invitation.

## Switching devices

Use the same Gridlock email on your laptop, tablet and phone.

1. **Save here.** Open **More → Account & backups → League sync**. Turn it on,
   tap **Sync now**, and wait for **Saved to your account**.
2. **Sign in there.** Open Gridlock on your other device and sign in with that
   same email.
3. **Open your season.** Tap **Use my saved season** the first time on that
   device. After that, leave sync on.

Already signed in with sync on? The app checks when you return or reconnect,
and every 30 seconds while visible. **More → Account & backups → League sync →
Get saved season** checks immediately. If both devices have changes, sync pauses
and asks which copy to use. Do not switch until the first device confirms its save.

League sync is optional. It sends the full season to the account server, where
Gridlock PB LLC's administrators can review it. A new device checks for that
copy before offering the format questions or sending local data. Choose **Use
my saved season** to continue it and turn on sync for this device. **Not now —
keep sync off** keeps the local season and sends nothing.

The app sends changes within 90 seconds while open and online. Tap **Sync now**
before switching devices. A device that previously synced can automatically
adopt a newer saved season at sign-in or while it is idle, only if its season
has no unshared changes. Receiving waits while typing, recording, drawing,
dictating or running a break clock. A reply is checked again before applying
it. Hidden tabs do not poll, and an offline read leaves the local season usable.
This is a handoff of one current season, not concurrent multi-coach editing or
live score streaming. Device-only boards, practice logs and display settings
stay on that device; automatic receiving does not reset them.

Choosing the saved season
first keeps this device's season as a local recovery copy. Choosing this device's
season explicitly confirms replacement of the server copy. The server still
refuses if another device changes it after that check. Save both as files before
choosing if you need to combine their records. File import's Merge option remains
available; the sync flow never guesses how conflicting scores should combine.

The selected team, schedule, format, roster, scouting, plays and match records
travel in the full season, including team codes, signal words, play calls and
bunker calls. This matches the owner's 11 November recording, “Syncing Data
Across Devices” (https://app.heypocket.com/app/share/wrHsHQt1). The three-device
suite compares those values explicitly after both tablet and phone restore.
A squad-only import does not change which team or
match this device is working on. Passwords, session tokens and purchases are not
season data. A different account cannot automatically upload the previous
account's local season. A deleted server copy stays deleted until an explicit
choice to send again. **More backup options → Review or restore cloud season** retains its
existing behavior: restore, then keep sync paused. Replacing from a file also
cancels pending account reads and keeps sync paused until an explicit choice.

The display name and team name are labels, not access credentials. Server
row-level security binds the saved season to the authenticated Supabase user id.
No server settings, permissions or migration changes are needed.

Checkpoints contain a SHA-256 hash and acknowledged revision, scoped by project
and account id. They are consistency evidence, not authority: all network reads
and writes still require the authenticated server session and existing RLS.
Failed storage, sign-out, deletion, another tab taking ownership and late replies
must not resume sharing or overwrite local work.

`test/automatic-season.cjs` checks foreground events, periodic receiving,
codes/names/roster/schedule equality, unsaved drafts, edits during a read,
offline reconnect, conflicts, account changes, deletion and refused storage.
It uses the real adapter against a simulated server. It does not replace a
live test with a dedicated test account on physical devices.

This branch is separate from the Stripe day-pass work. Re-run both sets of
checks together before merging them: expired paid access must retain backups
and account reads while continuing to enforce the paid upload gate.

Cloud save messages cover completed edits. A save finishing while you type keeps
your text in place and asks you to finish editing before switching devices. Leave
the field to save its change, then use Sync now. An older local tab keeps its edits
in a recovery copy and cannot claim they were sent to the account.

After a code word or meaning saves when its field is left, that field no longer
counts as unfinished typing. Codes can stay open and receive a later change from
another device. Other unsubmitted fields still delay receiving, and failed local
saves are not marked complete. The automatic-season suite checks a round trip
through separate phone, tablet and laptop browser stores without leaving Codes.

## If the account stops responding

If a check cannot reach the server, keep your edits on this device. Sync
checks again automatically. **Sync now** during a background check queues one
send as soon as that check ends. Wait for confirmation before switching devices.
If the app asks you to reconnect, save a backup, sign out and sign back in
online with the same email. Review any choice of seasons before replacing one.
Keep the original device's browser storage intact.

## Release verification

The cloud builder reads the display setting `inviteOnly` from `site/contact.json`
only for its matching project. Supabase still controls registration, sign-in
and season access. A new backend must have its own access rules configured.
The message alone does not restrict access. Keep tester addresses out of source.

For a physical-device check, confirm the same account email on all three devices.
Edit a labelled test code, leave its field, and wait for **Saved to your account**
after **Sync now**. On the other devices leave sync on, finish any open edits and
wait up to 30 seconds with the app visible. Confirm the exact saved meaning, then
repeat from another device. A passing simulated-server test alone does not prove
this live check; record the account and each device's observed value separately.
