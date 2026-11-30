# Inkwell API Contract v1

This is what the React client in /client can send to the Express server in /server, and
what it gets back. It covers US-01, US-02 and US-04. The client doesn't need to know how
the server does any of it. It just needs to know what to send and what comes back.

Everything starts with /api, like /api/health. That way you can tell right away the
address gives back data and not a web page.

## POST /api/auth/register
Request: { email: string, displayName: string, password: string }
Success: 201 { user: UserPublic, accessToken: string, refreshToken: string }
Errors:
  400 EMAIL_ALREADY_REGISTERED  - "This email is already registered."
  400 WEAK_PASSWORD             - "Password does not meet strength requirements."
  429 TOO_MANY_ATTEMPTS         - "Too many attempts. Try again later."

## POST /api/auth/login
Request: { email: string, password: string }
Success: 200 { user: UserPublic, accessToken: string, refreshToken: string }
Errors:
  401 INVALID_CREDENTIALS       - "Invalid email or password."
  429 TOO_MANY_ATTEMPTS         - "Too many attempts. Try again later."
                                  More than 5 failed attempts from one address in 10 minutes
                                  (Lecture 15). Successful logins do not count. /auth/register
                                  has the same limit on its own separate counter.

## GET /api/posts?page=n&pageSize=n
Success: 200 { posts: (PostPublic & { author: UserSummary })[], page: number, pageSize: number, hasMore: boolean }
pageSize is optional, defaults to 10, and is capped at 50 (Lecture 15, Exercise 1). A larger
request is served at the cap rather than refused, and the pageSize field says which size was
actually used. Anything that is not a whole number of 1 or more falls back to the default.
Each post carries its author as { id, displayName } — shaped by toPublicUser() in
server/src/dto/user.dto.js, which is the only place that decides what a user may expose.

## GET /api/posts?search=<query>&page=n&pageSize=n  (Lecture 9)
Success: 200 { posts: (PostPublic & { author: UserSummary })[], page: number, pageSize: number, hasMore: boolean }
Errors:
  400 MISSING_QUERY             - "search is required." (a search of only spaces)
Same endpoint as the feed with one optional parameter, not a separate /api/search.
Matches the title or body, ignoring case. The page field was missing until Lecture 12
(D-013), now it matches the feed.

## POST /api/posts  (tags added in Lecture 9)
Request: { title: string, body: string, tagNames?: string[] }
Header: Authorization: Bearer <accessToken>  (REQUIRED since Lecture 15)
The author always comes from this token. An authorId in the body is ignored.
Success: 201 { ...post, tags: { postId, tagId, tag: { id, name } }[] }
Errors:
  400 MISSING_TITLE / MISSING_BODY
  400 INVALID_TAGS              - "tagNames must be a list of strings."
  401 UNAUTHENTICATED           - "Missing or invalid Authorization header."
  401 UNAUTHENTICATED           - "Invalid or expired token."

## DELETE /api/posts/:id  (Lecture 16)
Header: Authorization: Bearer <accessToken>  (REQUIRED)
Success: 204 with no body
Errors:
  401 UNAUTHENTICATED           - no token, or a token that doesn't verify
  403 FORBIDDEN                 - "You can only delete your own posts."
  404 NOT_FOUND                 - "That post does not exist."
Being logged in is not enough. The post's authorId has to match the id in the
token, which is OWASP A01. Deleting a tagged post also deletes its PostTag rows
(onDelete: Cascade, added in the same lecture); the Tag rows themselves stay.

## GET /api/stats  (Lecture 9, Exercise 1)
Success: 200 { postsPublished: number }
Counts post.published events since the server started. It resets to 0 on a restart.

## Event: post.published  (Lecture 9)
Payload: { postId, authorId, title, tags }
Sent by PostService.publish() after the post is saved. Listeners: the console logger and
the published-post counter behind GET /api/stats.

## POST /api/posts/:id/comments
Request: { body: string }
Success: 201 { comment: CommentPublic }
Errors:
  400 EMPTY_COMMENT             - "Comment cannot be empty."
  400 COMMENT_TOO_LONG          - "Comment is over the character limit."
  401 NOT_AUTHENTICATED         - "You must be logged in to comment."
  404 POST_NOT_FOUND            - "That post is no longer available."

This one is for US-05. I didn't make the errors up, they come from the extensions in the
US-05 use case I wrote last workshop. Not logged in, empty comment, comment too long, and
the post being gone by the time they hit submit.

## Shared shapes

UserPublic: { id, displayName }   - the signed-in user, in register and login responses
UserSummary: { id, displayName }  - another user as a byline on a post
PostPublic: { id, authorId, title, body, publishedAt }
CommentPublic: { id, postId, authorId, body, createdAt }

UserPublic doesn't have passwordHash in it. The client never has a reason to see that, so
I just left it out of the contract completely.

Lecture 22: UserPublic used to be { id, email, displayName, createdAt }. The client only ever
uses the display name, and it kept the whole object in localStorage, so register and login
now return the same toPublicUser() shape as UserSummary (D-027). Showing a byline on the
public feed is not a reason to hand every reader that author's email address either. UserSummary is the allowlist in
server/src/dto/user.dto.js: a field added to the User model later stays private until someone
adds it there on purpose (Lecture 15).

## Error format

Every error looks the same:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "A clear explanation"
  }
}
```

## Design decisions

The code and the message are two different things on purpose. The code is for my frontend
so it knows what to do, like showing a "Resend verification email" link. The message is
the part the actual person reads.

Some of the messages are vague on purpose. A failed login always says "Invalid email or
password." It never says which one was wrong. If it told you which one, somebody could sit
there typing in emails until the site tells them which ones have accounts. That's the same
non enumeration rule from the use case I wrote in docs/requirements/use-cases.md.

## Status codes I'm using

- 200 it worked
- 201 something got created
- 400 the client sent something wrong
- 401 not logged in
- 403 logged in but not allowed to do that (first used in Lecture 16, deleting a post you don't own)
- 404 couldn't find it
- 429 too many requests, slow down (added in Lecture 15)
- 500 the server broke

## Rules I'm following

Keep the names the same everywhere. It's /api/posts, not /api/getPosts in one spot and
/api/post-list in another one.

One error format for everything instead of every route doing its own thing.

Long lists get pages. GET /api/posts?page=2 instead of sending back every post that
exists.

If I ever have to break something it goes to /api/v2/posts so anything still on the old
one keeps working.

/api/auth/login gets rate limited so nobody can sit there guessing passwords all day.
Written as an intention in Lecture 4; actually enforced in code in Lecture 15.
