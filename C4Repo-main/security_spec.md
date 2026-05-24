# Security Specification for C4 Coaching

## Data Invariants
1. A booking cannot exist without a valid session.
2. Only a coach can create/update/delete sessions.
3. Only a coach can post announcements.
4. Clients can only see their own bookings (or just their name in the session list).
5. Attendees can see other attendees' names for the same session.
6. A user can only manage their own profile.

## The Dirty Dozen Payloads (Denied Cases)
1. Someone else trying to update a user's role to 'coach'.
2. A client trying to create a session.
3. A client trying to delete someone else's booking.
4. A client trying to post an announcement.
5. Creating a session with native strings longer than 1KB.
6. Booking for a session that is already at full capacity (though Firestore rules aren't great at count-based logic without atomic increments, we'll try to protect what we can).
7. Updating a booking to belong to a different user.
8. Deleting a session as a client.
9. Reading all user profiles as a client.
10. Creating a session with a past date (if possible via checks).
11. Injecting jumbo strings into announcement titles.
12. Spoofing admin status.

## Test Runner Logic
The `firestore.rules.test.ts` will verify that these payloads result in `PERMISSION_DENIED`.
