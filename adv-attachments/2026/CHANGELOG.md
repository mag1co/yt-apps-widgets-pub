# Changelog

## v2.2.0

### Compatibility

- **Requires YouTrack 2026.2 or later.** On YouTrack 2025, keep using the 1.9.x line. Removed settings lose their stored values on upgrade — check **Display: Files list view** and **Advanced: Performance profile** if the new defaults do not fit. With a bot configured, audit comments appear even where "Log access" was off; if logging was on but no bot is set, configure a bot or the audit log stops being written.
- **Admin page requires the Update App permission.** Approve the new permission request when updating; administrators with only Read App can no longer open the page.
- **Downgrading within the 2.x line.** Locks are preserved; going back to 1.9.x removes the 2.x lock state (files stay restricted in YouTrack but are no longer locked in the app) — do not downgrade to 1.9.x.
- **S3 upload CORS.** Browser uploads send `If-None-Match: *` for conditional S3 writes. If the bucket CORS rule restricts `AllowedHeaders`, add `If-None-Match` or uploads are blocked at preflight. No change is needed when `AllowedHeaders` already contains `*`.

### Changed

- **Clearer error messages** — the widget explains what happened and what to do (for example, that only the uploader, admins or Access group members can lock a file, or that a file name is reserved) instead of showing raw server text; unexpected errors show a short "Something went wrong" note, with details kept in the server log. The admin page shows the same message plus technical details.
- **Progressive file listing** — YouTrack and S3 lists load in parallel and the first available files are usable immediately; a placeholder marks the source still loading, with a "Still loading… (slow storage)" hint after ~5 s. Bulk actions wait for the complete list, and retry preserves visible files, selection and scroll position.
- **Stable list order and remembered preferences** — background refreshes, lock/unlock and permission changes no longer reshuffle files on screen; a full re-sort happens only on the sort button. The grid/list view and sort mode survive page reloads per user.
- **Notifications look native** — app messages appear as YouTrack's own notifications in the main window instead of inside the widget panel.
- **Settings reorganized into groups** (Storage, Display, Comments, Sensitive, Advanced, Legacy read-only fallbacks), with three new settings:
  - **Storage: Presigned URL TTL (sec)** — one value for all operations or `upload/download/delete[/list]` (60–604800 s each). Legacy per-operation TTLs apply while it is empty and will be removed in a later version.
  - **Advanced: Performance profile** — `eco` (default; lock sync 30 s, native refresh 300 s), `responsive` (5 s / 60 s) or `manual_refresh` (sync on issue open, list load, tab return and access-denied). Replaces the individual poll/refresh settings.
  - **Comments: Visibility groups** — a multi-group audience for file-operation comments and sensitive access logs. Previous single-group values remain read-only fallbacks while it is empty and will be removed in a later version.
- **Display: Files list view replaces the auto-switch threshold** — `grid_auto_20` (new default) or `grid_auto_50` switch to list at 20/50+ files; explicit `grid`/`list` never switches automatically.
- **Issue metadata always lives in YouTrack** — the **Storage: Metadata storage** setting is removed; issue properties replace S3 metadata requests. Uploads, migrations and project moves write a `.adv-attachments-issue.json` ownership marker so S3 folders remain traceable after issue deletion; if the server cannot reach S3, marker writes pause for 5 minutes without delaying uploads. Legacy `_meta.json` is migrated on the server when an issue is first opened, or in bulk via **Administration → Integrations → Adv.Attachments → S3 Migration → Legacy metadata**. Migration scans the bucket, preserves existing YouTrack data on conflicts, restores Sensitive locks, writes the marker before deleting `_meta.json`, leaves orphaned folders untouched and reports migrated files and restored or skipped locks. An unrecognized `_meta.json` is kept and reported on the admin page. The widget blocks uploads and deletion of both reserved names; native attachments with those names are migrated without the leading `.` or `_`, while `_issue.json` remains an ordinary name.
- **Healthcheck tests S3 access from the YouTrack server** — **Run Healthcheck** in **S3 Connection Diagnostics** now lists the bucket from the server itself, showing HTTP status, response time, clock skew or the network/TLS error. Ownership markers and migrations run on the server, not in the browser.
- **S3 connection test and clock skew measurement tolerate clock drift and CORS limits** — **Test Connection** for a new or re-encrypted connection string no longer fails with "Request has expired" when the YouTrack server clock differs from S3 (automatic for the already-saved endpoint), and **Measure Clock Skew** works when the bucket CORS does not expose the `Date` header: the YouTrack server measures it instead.
- **More previewable formats** — CSV/TSV render as spreadsheet tables, font files (TTF/OTF/WOFF/WOFF2) show a live type specimen, and XML gets syntax highlighting.
- **More reliable storage links** — signed URLs tolerate server clock drift instead of expiring early; previews and downloads always use freshly generated links, and refreshing on tab return follows the download TTL so thumbnails no longer go stale.
- **Faster recovery when access is lost** — a denied preview or download immediately re-syncs the lock state and refreshes the list instead of waiting for the next poll.
- **Archive previews have a size limit** — archives that cannot be listed by range requests are previewed only up to 64 MB downloaded (128 MB once a TGZ is unpacked); larger ones show "Archive is too large to preview" instead of filling the browser memory.
- **Bulk uploads run four files at a time and keep the failure reason** — large selections no longer start every upload at once. When files fail, the widget shows the reason of a single failure, or "N files failed to upload" with the common reason or the first error.
- **Large S3 lists are loaded automatically page by page** — the widget follows ListObjectsV2 continuation tokens and combines pages into one list, up to 100 pages per load. If a later page fails, the previous list remains visible instead of being replaced by a partial result.
- **S3 upload name conflicts are handled before writing** — each browser PUT sends `If-None-Match: *`; services that support conditional writes reject an occupied key with `409` or `412`, and the widget tries another name up to three times. It does not retry the same request without the condition.
- **Uploads and native-to-S3 migration stop when a new `storageId` cannot be saved** — the backend verifies the issue property before returning an upload URL or deleting the native source attachment.

### Security

- **Per-attachment visibility enforced in all native endpoints** — restricted attachments could be listed and read through the widget by users who could not see them in YouTrack. List, download and delete now mirror native permitted users/groups; restricted files disappear and read back as "not found", fail-closed when visibility cannot be determined. Found in a JetBrains YouTrack app audit.
- **Attachment deletion requires the Delete Attachment permission** — the endpoint previously required only Update Issue; it now requires `DELETE_ATTACHMENT_ISSUE` and enforces per-attachment visibility. Found in a JetBrains YouTrack app audit.
- **Lock state moved out of client-writable storage** — any user with Update Issue could clear Sensitive Files locks and read locked files. Only the backend now writes the dedicated lock-state property; legacy entries are adopted on first sync. Found in a JetBrains YouTrack app audit.
- **No S3 signing details in API responses and debug logs** — signing and configuration diagnostics are no longer returned to users, including administrators; logs no longer contain S3 credentials or signatures. Rotate the S3 access key if an earlier version used Debug logging.
- **Locked files stay restricted when YouTrack rejects a visibility change** — new groups are added before old ones are removed, so a partial failure cannot make the file less restricted, and lock/unlock reports the error instead of success.
- **Locking and unlocking cannot widen attachment visibility** — unlock changes only app-locked files and preserves restrictions set in YouTrack. Locking requires **Sensitive: Access groups** and native access to the file; files with manual YouTrack restrictions must have them removed first. Emptying Access groups no longer clears existing restrictions. Permanent locks and locks in "Disabled, leave locked" mode can be removed or reactivated only by admins and Access group members; uploaders keep access but cannot unlock permanent locks. Unavailable actions keep a crossed-out lock button that explains why. Found in a JetBrains YouTrack app review.
- **A malformed ODT file can no longer freeze the preview window** — the updated archive library rejects such files.
- **Links in DOCX and ODT previews are sanitized** — ODT output uses an allowlist sanitizer; DOCX links are limited to `http(s):`, `mailto:` and in-document anchors, blocking `javascript:` and active HTML.
- **Preview no longer renders HTML from file names, content types or embedded DOCX HTML** — names and types are plain text, and embedded HTML parts are not rendered, preventing crafted files from running scripts.

### Sensitive Files

- **Audit log is always on and bot-authored** — views, downloads (including denied attempts), lock/unlock and reactivation are written as restricted comments by "Comments: Author (bot user)". Without a bot the log is not written (a user could edit their own comments). The audience is **Comments: Visibility groups**, then the legacy sensitive-log group, then only the bot — never public. Consecutive access events within 30 s group into one comment. Behavior change vs 2.0.2: the log no longer defaults to Sensitive Groups — configure visibility groups to keep a wider audience.
- **Lock rights follow the file uploader, not the issue reporter** — users lock and unlock files they uploaded; sensitive groups and admins retain full rights. The reporter no longer has implicit lock/unlock or viewing access: visibility is based on uploader, Access Field, Access Groups and admins.
- **Deny groups** (**Sensitive: Deny groups**) — block specific groups from seeing locked files even when they match the Access Field (for example, external contractors). Access Groups, uploaders and admins are unaffected.
- **Lock tag and indicator** — issues with locked files get a configurable tag (default `(_LOCKED_)`; `_none_` disables it) plus a locked-file counter in the widget header. A built-in workflow blocks manual tag removal while files are locked. Create and share the tag in advance, otherwise it is created as a private tag of the first user who opens such an issue. The app does not migrate tags on upgrade — rename `!_LOCK_!` to `(_LOCKED_)` in YouTrack (or keep the old name in the setting); old-name tags are no longer protected.
- **Permanent Lock and bulk reactivation** — **Sensitive: Permanent lock trigger** permanently locks files when the issue reaches a trigger state (for example, `_resolved_`), disabling dynamic field access: only admins, uploaders and sensitive groups retain access, shown by a red cross overlay. "Reactivate All Locks" in the toolbar clears permanent locks in one batch and is refused while the trigger condition still holds.
- **Locks from 1.9.x S3 metadata are restored** — on installations that stored metadata in S3 (the former **Storage: Metadata storage** = S3), Sensitive locks saved in `_meta.json` are restored during the legacy metadata migration when the attachment still has its YouTrack group restriction, the project's Sensitive mode is Enabled or "Disabled, leave locked", and Access groups are configured. The migration never opens access, and the bot leaves one audit comment per issue listing the restored files.
- **Dynamic visibility by state** (**Sensitive: Reveal states**) — limit Access Field users' access to specific issue states; defaults to `_all_`.
- **Smaller improvements** — "Download All" excludes locked files (no more 403s), locked files stay pinned to the top of the list, the Access Field setting supports `{}` escaping for names with commas, and access logging needs no extra client-side requests.

### Fixes

- **Selected list rows keep the file name aligned** — the selection stripe in list view is now drawn inside the row instead of as a left border, so the title and row geometry stay the same when a row is selected or hovered (own and Shared).
- **Admin migration to S3 is safer** — if YouTrack does not let the app read an attachment's visibility, the file is now skipped as restricted instead of being migrated (a migrated file is visible to everyone who can read the issue).
- **Preview window no longer opens blank on slow connections** — it shows a loading screen with the file name from the moment it opens.
- **RAR5 archives could not be downloaded or previewed** — clicking download did nothing; both now work for all file types.
- **Locked-file denials are handled consistently** across download and preview.
- **File-operation comments on YouTrack 2026.x** — they no longer fail with an internal error when no bot is configured (posting as the current user), and consecutive upload/delete comments now group correctly with a bot configured too.
- **Honest bulk operations** — "Download all" reports actual failures instead of always succeeding and cannot start duplicate batches; "Delete all" no longer counts files that disappeared mid-operation as failures and times out hung storage requests after 30 s.
- **Automatic refresh resumes after a 403 cooldown** instead of staying stale until a manual retry.
- **Reduced-motion support** — decorative animations are skipped when the OS asks to reduce motion.
- **Special characters in signed S3 parameters** — S3 query signing now percent-encodes reserved characters (`!`, `'`, `(`, `)`, `*`) per AWS Signature V4.
- **Files with `'`, `(`, `)`, `!`, `*` or `+` in the name could not be uploaded to S3** — the upload failed with a signature error; such files now upload, download and delete normally.
- **S3 uploader names and original timestamps are preserved** — refreshing the file list no longer drops the uploader of S3 files (in 2.0.x the uploader disappeared after the first refresh; uploaders already lost there cannot be recovered), and S3 items display their original upload date when stored in metadata.
- **Files with the same name in one upload no longer overwrite each other** — dropping several files with the same name at once stored them under one S3 key, so only the last one survived; they are now saved as `name.ext`, `name_1.ext`, `name_2.ext`.
- **Upload errors show the real cause** — any S3 HTTP error (for example 403 or 500) was reported as "S3 is not reachable"; the actual status is shown now, and the upload indicator stays on until the whole batch finishes.
- **Upload without S3 storage explains the size threshold** — a file at or above **Storage: Minimum file size (MB)** failed with "S3 configuration is incomplete" when no S3 connection string was saved. The error now names the file size and the threshold and tells you what to do: raise the setting (up to 500) or configure the S3 connection string.
- **Transient conflict on the first parallel S3 uploads** — creating the initial issue storage metadata could return `invalid_properties`; this specific case is now retried once instead of failing the upload immediately.
- **PowerPoint files are no longer previewed as XML text** — PPTX and other Office Open XML files without a dedicated renderer show the "No preview available" card instead of garbled text, and the size warning for large DOCX/ODT files is now visible.
- **Empty text files preview correctly** — previewing a zero-byte text file showed an error on storages that reject a range request for an empty object; the preview now shows the empty file.
- **No background errors for read-only users** — users who can read but not update an issue no longer trigger a failed metadata update (403) every time they open it.
- **No endless file list reloads** — when lock synchronization kept reporting changes, the widget could reload the list and re-sync locks many times per second; consecutive reloads triggered by lock sync are now limited.
- **Connection test in the S3 string generator** — an unreachable endpoint is reported as a failure instead of "PARTIAL — endpoint reachable", backend error messages are shown, form labels are linked to their fields, and the current app id is always sent.
- **S3 retry after a 403 reports the real failure** — a repeated presign failure is now shown instead of the stale original 403, and a list retry no longer counts a backend failure as an additional storage 403.

### Improvements

- **Status panel matches the native YouTrack look** — the widget header uses Ring UI background, border, radius and centered contents without changing selection colors.
- **Older S3 connection strings updated in one click** — the admin page flags a connection string saved in an older format and converts it on the server (keys never reach the browser); paste the new string into **App Settings → Storage: S3 connection string** and save.
- **File-type watermark instead of empty thumbnails** — cards without a thumbnail show a large translucent type label behind the file name.
- **ZIP preview is now read-only** — the preview uses range requests when supported. It no longer downloads individual entries, but you can still download the whole archive.
- **Lower bandwidth and memory usage on large S3 files** — text and log previews fetch only the first 512 KB shown on screen, downloads of files 20 MB and larger stream directly through the browser instead of buffering in tab memory, and grid view skips auto-downloading full-resolution S3 image thumbnails over 10 MB.
- **Admin migration of native attachments to S3** — the **S3 Migration** tab on **Administration → Integrations → Adv.Attachments** works from an admin session with Update App permission, without a separate API token, alongside the REST API. It scans connected or archived projects for reclaimable volume, filters issues with an extra YouTrack query, shows selected file count and size with nothing preselected, and offers confirmation and a non-mutating **Dry run**. The browser-driven migration supports pause, stop and retry; keep the page open and close the dialog only after finish or stop. Restarting continues an interrupted migration, and a final YouTrack check removes fully migrated issues from the list. Every upload is verified before native deletion; failed uploads are cleaned up without duplicates on retry, locked or restricted files are skipped unless `force` is set, uploader and timestamp metadata are preserved, and Markdown links in descriptions and comments become S3 notes.
- **New files wait for the current upload** — while an upload is running, the Attach button is disabled and dropped files are declined with a short notice, so overlapping uploads cannot overwrite each other or mix their audit comments.
- **Batched audit for bulk deletion** — Delete All sends one audit request per file source with only successfully deleted names instead of one request per file; disabling file-operation comments skips these requests entirely.
- **Warning when an issue with app files moves to another project** — a built-in workflow shows a non-blocking message when an issue with S3 files or locked files is moved: files are not deleted, but if Adv.Attachments is not attached to the new project, S3 files are not visible there and the lock tag is not protected until the app is attached or the issue is moved back.

### Under the hood

- Error responses carry more specific codes for situations a user can reach (`ADMIN_REQUIRED`, `DELETE_NOT_PERMITTED`, `LOCK_TOGGLE_DENIED`, `REACTIVATE_DENIED`, `LOCK_APPLY_FAILED`, `SENSITIVE_DISABLED`, `LOCKS_DISABLED_LEAVE`, `RESERVED_FILE_NAME`, `PRESIGN_FAILED`, `S3_CHECK_FAILED`, `CONFIG_UNKNOWN_FORMAT`, `CONFIG_DECRYPT_FAILED`, `CONFIG_INCOMPLETE`) and, where the text needs data, a `params` object; the `error` text is unchanged. External scripts that checked `ACCESS_DENIED`, `FEATURE_DISABLED`, `S3_ERROR`, `CONFIG_INVALID` or `VALIDATION` for these cases should switch to the new codes.
- One check decides whether an attachment has YouTrack visibility restrictions (lock, file list and admin migration).
- Rebuilt on the current YouTrack app platform; the UI and the REST API work as before.
- Clearer API behavior: malformed requests are rejected with a `400`, and error responses carry stable codes and consistent messages.
- Faster widget with a smaller startup download: previews load on demand, thumbnails are signed in batches, preferences are cached in the browser, unchanged file rows no longer re-render on background updates and hovering, offscreen cards skip layout work, and one tab syncs the lock state for all tabs of the same issue.
- Lower backend load and fewer redundant requests overall.
- **Leaner widget startup and polling** — context, settings and metadata now load through one startup request, redundant lock syncs after file lists are skipped, and S3 list responses carry sanitized metadata so no separate metadata read is needed.
- Removed legacy endpoint aliases — external consumers should use the canonical paths (`native/list`, `native/proxy`, `audit/upload-complete`, `audit/delete-complete`); the `app/identity` endpoint was removed because it returned no data.
- Removed superseded and dead settings: `sensitiveMarker`, `filesListViewSwitchThreshold`, `nativeRefreshIntervalSec` / `sensitivePollIntervalSec`, `sensitiveAccessComment`, `presignNoCache`, `s3EncryptedConnectionString`, `debugSigV4Logging` / `debugFrontLogging`. Replacements: **Display: Files list view**, **Advanced: Performance profile** and **Advanced: Operating mode (logging)** = `debug`; the lock indicator is always shown when locked files exist, and the sensitive audit log is always on when a bot is configured.

## v2.1.2

### Compatibility

- **Requires YouTrack 2026.2 or later.** On YouTrack 2025, keep using the 1.9.x line. Upgrading note: removed settings lose their stored values — check **Display: Files list view** and **Advanced: Performance profile** if the new defaults do not fit. With a bot configured, audit comments now appear even where "Log access" was off; where it was on but no bot is set, configure a bot — otherwise the audit log stops being written.
- **Admin page requires the Update App permission.** Approve the new Update App permission request when updating; administrators who have only Read App can no longer open the page.
- **Downgrading within the 2.x line.** Locks are preserved; going back to 1.9.x removes the lock state of 2.x versions (files stay restricted in YouTrack but are no longer locked in the app) — do not downgrade to 1.9.x.

### Changed

- **Progressive file listing with clear loading status** — YouTrack and S3 lists load in parallel and the first available files are usable immediately; a marked placeholder names the source still loading (with a "Still loading… (slow storage)" hint after ~5 s), and bulk actions wait for the complete list. Retry preserves visible files, selection and scroll position.
- **Stable list order and remembered preferences** — background refreshes, lock/unlock and permission changes no longer reshuffle files on screen (a full re-sort happens only on the sort button), and the grid/list view plus sort mode survive page reloads per user.
- **Notifications look native** — the app's messages are shown as YouTrack's own notifications in the main window instead of inside the widget panel.
- **Settings reorganized into groups** (Storage, Display, Comments, Sensitive, Advanced, Legacy read-only fallbacks), with three new settings:
  - **Storage: Presigned URL TTL (sec)** — one value for all operations or `upload/download/delete[/list]` (60–604800 each). Legacy per-operation TTLs apply while it is empty and will be removed in 2.2.
  - **Advanced: Performance profile** — `eco` (default; lock sync 30 s, native refresh 300 s), `responsive` (5 s / 60 s) or `manual_refresh` (sync on issue open, list load, tab return and access-denied). Replaces the individual poll/refresh settings.
  - **Comments: Visibility groups** — a multi-group audience for file-operation comments and sensitive access logs; the previous single-group values remain read-only fallbacks while it is empty and will be removed in 2.2.
- **Display: Files list view replaces the auto-switch threshold** — `grid_auto_20` (new default) or `grid_auto_50` switch to list at 20/50+ files; explicit `grid`/`list` never switches automatically.
- **Issue metadata always lives in YouTrack (`.adv-attachments-issue.json` marker and legacy `_meta.json` migration)** — removed the **Storage: Metadata storage** (`metaStorage`) setting; file metadata is always stored in YouTrack issue properties without extra S3 metadata requests. When files are uploaded, migrated from native attachments, or listed after an issue moves to another project, the app writes a lightweight `.adv-attachments-issue.json` ownership marker in the S3 folder (`storageId`, `issueId`, `projectShortName`, `idReadableHistory`) so folders remain traceable even after issue deletion; if the YouTrack server cannot reach S3, uploads are not delayed and marker writes pause for 5 minutes. Legacy `_meta.json` metadata is migrated automatically on the server the first time an issue is opened (a `_meta.json` in a format the app never wrote is left in place and reported on the admin page), or in bulk from the optional **Legacy metadata** block on **Administration → Integrations → Adv.Attachments → S3 Migration** for issues nobody opens (scan bucket, merge metadata into YouTrack keeping existing YouTrack data on conflicts, restore Sensitive locks, write `.adv-attachments-issue.json`, delete `_meta.json`, leave orphaned folders untouched, and report migrated files and restored or skipped locks). Uploading or deleting `_meta.json` and `.adv-attachments-issue.json` through the widget is blocked; native attachments with these names are migrated to S3 without the leading `.` or `_`; `_issue.json` is an ordinary file name.
- **Healthcheck tests S3 access from the YouTrack server** — **Run Healthcheck** in **S3 Connection Diagnostics** now also lists the bucket from the YouTrack server itself and shows the HTTP status, response time and clock skew or the network/TLS error: ownership markers and migrations run on the server, not in the browser.
- **More previewable formats** — CSV/TSV render as spreadsheet tables, font files (TTF/OTF/WOFF/WOFF2) show a live type specimen, and XML gets syntax highlighting.
- **More reliable storage links** — signed URLs tolerate server clock drift instead of expiring early, previews and downloads always use freshly generated links, and refreshing on tab return follows the download TTL so thumbnails no longer go stale.
- **Faster recovery when access is lost** — a denied preview/download immediately re-syncs the lock state and refreshes the list instead of waiting for the next poll.

### Security

- **Per-attachment visibility enforced in all native endpoints** — users who could not see a restricted attachment in YouTrack could list and read it through the widget. List, download and delete now mirror native permitted users/groups; restricted files disappear from the list and read back as "not found" (fail-closed when visibility cannot be determined). Found in a JetBrains YouTrack app audit.
- **Attachment deletion requires the Delete Attachment permission** — the endpoint only required Update Issue; it now requires `DELETE_ATTACHMENT_ISSUE` like native YouTrack and enforces per-attachment visibility. Found in a JetBrains YouTrack app audit.
- **Lock state moved out of the client-writable storage** — any user with Update Issue could clear the Sensitive Files locks and read locked files. Lock maps now live in a dedicated extension property that only the backend writes; legacy entries are adopted on first sync. Found in a JetBrains YouTrack app audit.
- **No S3 signing details in API responses and debug logs** — signed-request and configuration diagnostics are no longer returned to any user (administrators included), and debug logs no longer contain S3 credentials or signatures. If the log level was set to Debug on an earlier version, rotate the S3 access key.
- **Locked files are never left open when YouTrack rejects a visibility change** — if applying the lock restriction to an attachment failed halfway, the attachment could stay visible to everyone with Read Issue in the native YouTrack UI; new groups are now added before old ones are removed, so a failure leaves the file at least as restricted as before, and lock/unlock reports the error instead of success.
- **Locking and unlocking can no longer widen attachment visibility** — unlock now changes only files locked by the app and leaves restrictions set in YouTrack untouched; a file that already has YouTrack visibility restrictions cannot be locked (remove them first); locking requires **Sensitive: Access groups**; locking a file requires being able to see it in YouTrack; lock sync no longer clears the restriction of locked files when Access groups are emptied; a permanently locked file (or one whose issue is in the permanent-lock trigger state) can be unlocked or reactivated only by admins and Access group members — the uploader keeps access but no longer unlocks it; in "Disabled, leave locked" mode only admins and Access group members can unlock. When lock or unlock is unavailable for one of these reasons, the button stays visible with a crossed-out lock and explains the reason on click. Found in a JetBrains YouTrack app review.
- **A malformed ODT file can no longer freeze the preview window** — the archive library used by the ODT preview was updated to a version that rejects such files.
- **Links in DOCX and ODT previews are sanitized** — `javascript:` and other unsafe links and active HTML from a document could run in the preview window; ODT output now passes an allowlist sanitizer and DOCX links are restricted to `http(s):`, `mailto:` and in-document anchors.
- **Preview window no longer renders HTML from file names, content types or embedded DOCX HTML** — a crafted file name or content type, or an HTML part embedded in a DOCX, could run script in the preview window; names and types are now shown as plain text and embedded HTML parts are not rendered.

### Sensitive Files

- **Audit log is always on and bot-authored** — views/downloads (including denied attempts), lock/unlock and reactivation are written as restricted comments by "Comments: Author (bot user)"; without a bot the log is not written (a user could edit their own comments). Audience: "Comments: Visibility groups", else the legacy sensitive-log group, else only the bot — never public; consecutive access events within 30 s group into one comment. Behavior change vs 2.0.2: the log no longer defaults to Sensitive Groups — configure visibility groups to keep a wider audience.
- **Lock rights follow the file uploader, not the issue reporter** — users lock/unlock files they uploaded; sensitive groups and admins retain full rights. The reporter no longer has implicit lock/unlock or viewing access: visibility is based on uploader, Access Field, Access Groups and admins.
- **Deny groups** (**Sensitive: Deny groups**) — block specific groups from seeing locked files even when they match the Access Field (e.g. external contractors); Access Groups, uploaders and admins are unaffected.
- **Lock tag and indicator** — issues with locked files get a configurable tag (default `(_LOCKED_)`, `_none_` disables it) plus a locked-file counter in the widget header; a built-in workflow blocks manual tag removal while files are locked. Create and share the tag in advance, otherwise it is created as a private tag of the first user who opens such an issue. Upgrading: the app does not migrate tags — rename `!_LOCK_!` to `(_LOCKED_)` in YouTrack (or keep the old name in the setting); old-name tags are no longer protected.
- **Permanent Lock and bulk reactivation** — **Sensitive: Permanent lock trigger** permanently locks files when the issue reaches a trigger state (e.g. `_resolved_`), disabling dynamic field access (only admins, uploaders and sensitive groups retain access; red cross overlay in the UI). "Reactivate All Locks" in the toolbar clears permanent locks in one batch and is refused while the trigger condition still holds.
- **Locks from 1.9.x S3 metadata are restored** — on installations that stored metadata in S3 (the former **Storage: Metadata storage** = S3), Sensitive locks saved in `_meta.json` are restored during the legacy metadata migration when the attachment still has its YouTrack group restriction, the project's Sensitive mode is Enabled or "Disabled, leave locked" and Access groups are configured; the migration never opens access, and the bot leaves one audit comment per issue listing the restored files.
- **Dynamic visibility by state** (**Sensitive: Reveal states**) — limit Access Field users' access to specific issue states; defaults to `_all_`.
- **Smaller improvements** — "Download All" excludes locked files (no more 403s), locked files stay pinned to the top of the list, the Access Field setting supports `{}` escaping for names with commas, and access logging needs no extra client-side requests.

### Fixes

- **Preview window no longer opens blank on slow connections** — it shows a loading screen with the file name from the moment it opens.
- **RAR5 archives could not be downloaded or previewed** — clicking download did nothing; both now work for all file types.
- **Locked-file denials are handled consistently** across download and preview.
- **File-operation comments on YouTrack 2026.x** — they no longer fail with an internal error when no bot is configured (posting as the current user), and consecutive upload/delete comments now group correctly with a bot configured too.
- **Honest bulk operations** — "Download all" reports actual failures instead of always succeeding and cannot start duplicate batches; "Delete all" no longer counts files that disappeared mid-operation as failures and times out hung storage requests after 30 s.
- **Automatic refresh resumes after a 403 cooldown** instead of staying stale until a manual retry.
- **Reduced-motion support** — decorative animations are skipped when the OS asks to reduce motion.
- **Special characters in signed S3 parameters** — S3 query signing now percent-encodes reserved characters (`!`, `'`, `(`, `)`, `*`) per AWS Signature V4.
- **Files with `'`, `(`, `)`, `!`, `*` or `+` in the name could not be uploaded to S3** — the upload failed with a signature error; such files now upload, download and delete normally.
- **S3 uploader names and original timestamps are preserved** — refreshing the file list no longer drops the uploader of S3 files (in 2.0.x the uploader disappeared after the first refresh; uploaders already lost there cannot be recovered), and S3 items display their original upload date when stored in metadata.
- **Files with the same name in one upload no longer overwrite each other** — dropping several files with the same name at once stored them under one S3 key, so only the last one survived; they are now saved as `name.ext`, `name_1.ext`, `name_2.ext`.
- **Upload errors show the real cause** — any S3 HTTP error (for example 403 or 500) was reported as "S3 is not reachable"; the actual status is shown now, and the upload indicator stays on until the whole batch finishes.
- **Upload without S3 storage explains the size threshold** — a file at or above **Storage: Minimum file size (MB)** failed with "S3 configuration is incomplete" when no S3 connection string was saved. The error now names the file size and the threshold and tells you what to do: raise the setting (up to 500) or configure the S3 connection string.
- **Transient conflict on the first parallel S3 uploads** — creating the initial issue storage metadata could return `invalid_properties`; this specific case is now retried once instead of failing the upload immediately.
- **PowerPoint files are no longer previewed as XML text** — PPTX and other Office Open XML files without a dedicated renderer show the "No preview available" card instead of garbled text, and the size warning for large DOCX/ODT files is now visible.
- **Empty text files preview correctly** — previewing a zero-byte text file showed an error on storages that reject a range request for an empty object; the preview now shows the empty file.
- **No background errors for read-only users** — users who can read but not update an issue no longer trigger a failed metadata update (403) every time they open it.
- **No endless file list reloads** — when lock synchronization kept reporting changes, the widget could reload the list and re-sync locks many times per second; consecutive reloads triggered by lock sync are now limited.
- **Connection test in the S3 string generator** — an unreachable endpoint is reported as a failure instead of "PARTIAL — endpoint reachable", backend error messages are shown, form labels are linked to their fields, and the current app id is always sent.

### Improvements

- **Older S3 connection strings updated in one click** — the admin page flags a connection string saved in an older format and converts it on the server (keys never reach the browser); paste the new string into App Settings → Storage: S3 connection string and save.
- **File-type watermark instead of empty thumbnails** — cards without a thumbnail show a large translucent type label behind the file name.
- **Browse and extract individual files from ZIP archives without downloading the whole archive** — opening a ZIP preview reads only the archive directory instead of transferring the entire file, and individual files can be downloaded directly from the archive table.
- **Lower bandwidth and memory usage on large S3 files** — text and log previews fetch only the first 512 KB shown on screen, downloads of files 20 MB and larger stream directly through the browser instead of buffering in tab memory, and grid view skips auto-downloading full-resolution S3 image thumbnails over 10 MB.
- **Admin migration of native attachments to S3** — added the **S3 Migration** tab on **Administration → Integrations → Adv.Attachments** (requires Update App permission and works from the admin session without issuing a separate API token), alongside the REST API: scan connected projects for reclaimable volume and heavy issues (optionally including archived projects), pick a project to select issues with an extra YouTrack search query, confirm before starting, and migrate attachments step by step with pause, stop, and retry for failed issues; each upload is verified in S3 before deleting the native file (failed uploads are cleaned up and retries resume without duplicates), locked and visibility-restricted files are skipped unless `force` is set, original uploader and timestamp metadata are preserved, and Markdown links in the issue description and comments are replaced with an S3 note.
- **New files wait for the current upload** — while an upload is running, the Attach button is disabled and dropped files are declined with a short notice, so overlapping uploads cannot overwrite each other or mix their audit comments.
- **Batched audit for bulk deletion** — Delete All sends one audit request per file source with only successfully deleted names instead of one request per file; disabling file-operation comments skips these requests entirely.
- **Warning when an issue with app files moves to another project** — a built-in workflow shows a non-blocking message when an issue with S3 files or locked files is moved: files are not deleted, but if Adv.Attachments is not attached to the new project, S3 files are not visible there and the lock tag is not protected until the app is attached or the issue is moved back.

### Under the hood

- Rebuilt on the current YouTrack app platform; the UI and the REST API work as before.
- Clearer API behavior: malformed requests are rejected with a `400`, and error responses carry stable codes and consistent messages.
- Faster widget with a smaller startup download: previews load on demand, thumbnails are signed in batches, preferences are cached in the browser, unchanged file rows no longer re-render on background updates and hovering, offscreen cards skip layout work, and one tab syncs the lock state for all tabs of the same issue.
- Lower backend load and fewer redundant requests overall.
- **Leaner widget startup and polling** — context, settings and metadata now load through one startup request, redundant lock syncs after file lists are skipped, and S3 list responses carry sanitized metadata so no separate metadata read is needed.
- Removed legacy endpoint aliases — external consumers should use the canonical paths (`native/list`, `native/proxy`, `audit/upload-complete`, `audit/delete-complete`); the `app/identity` endpoint was removed because it returned no data.
- Removed superseded and dead settings: `sensitiveMarker`, `filesListViewSwitchThreshold`, `nativeRefreshIntervalSec` / `sensitivePollIntervalSec`, `sensitiveAccessComment`, `presignNoCache`, `s3EncryptedConnectionString`, `debugSigV4Logging` / `debugFrontLogging`. Replacements: **Display: Files list view**, **Advanced: Performance profile** and **Advanced: Operating mode (logging)** = `debug`; the lock indicator is always shown when locked files exist, and the sensitive audit log is always on when a bot is configured.

## v1.7.37

### Security

- **XSS fix in markdown preview** — HTML escaped before transformations; links and images sanitized with URL allowlist (`http(s):`, `data:image/*`), blocking `javascript:` and other dangerous schemes
- **`generateUUID` / `generateIV` weak randomness** — both now use `crypto.getRandomValues` with `Math.random` fallback; UUID updated to RFC 4122 v4

### Sensitive Files

- **Setting: Sensitive Files: Mode** — new per-project setting: `enabled` — locking active; `disabled_clear` *(default)* — feature off, existing locks removed automatically; `disabled_leave` — feature off, locked files stay locked until manually unlocked
- **Fix: files stayed locked after feature was disabled** — disabling now removes all attachment restrictions on next sync (`disabled_clear` mode)
- **Fix: lock button and file visibility did not update after Assignee change** — permissions re-evaluated on every sync poll and after file list load; safeguard against runaway re-sync chains added
- **Fix: performance issue with large user groups** — group membership check uses direct server-side lookup instead of loading all members into memory
- **Fix: locked files not shown after page load** — logic error prevented lock sync from running after successful file list load
- **Fix: admin bypass missing** — system admins can now always toggle locks regardless of group membership
- **Fix: sensitive feature not activating** — YouTrack returns array settings as managed collections; feature now detected correctly
- **Fix: stale lock entries** — deleted attachments left orphan lock records; sync now removes them automatically

### Fixes

- **Alert fallback** — RingUI alert fallback now correctly uses `warning` and `error` methods; removed non-existent `successMessage` call
- **`maxFileSizeMB` schema cap** — raised from 50 MB to 2048 MB to match "Set to 0 for unlimited" description

### Improvements

- **Delete confirmation** — Cancel is now the default button in delete dialogs to prevent accidental deletion
- **Timing diagnostics log level** — presign, upload, metadata and finalize timing logs downgraded from `warn` to `debug`
- **Dependencies** — updated to current versions

## v1.6.0

- **Internal refactoring** — improved code modularity and reduced complexity for faster future development
- **Fix: delete handler could act on stale selection** — resolved a rare edge case where deleting a file could clear the wrong selection
- **New issue draft support** — the panel no longer shows errors when creating a new issue; a friendly message is displayed until the issue is saved
- **Stability improvements** — minor internal fixes to file path handling

## v1.5.2

- **Zero configuration** — with `clockSkewAdjustSec = 0` (default) the widget automatically detects the time difference between the server and S3 and compensates all presigned URLs. Frontend now probes S3 directly and sends the time to the backend for compensation
- **Instant calibration** — S3 time is fetched before the first file listing, skew is applied immediately
- **Self-healing on 403** — if a presigned URL expires, frontend re-probes S3 time and regenerates the URL
- **Skeleton loading** — file cards show placeholder skeletons while S3 metadata loads, eliminating layout shift
- **Refactoring** — deduplicated shared logic across presign handlers and admin UI; fixed async handler reliability; extracted inline constants to module level

## v1.4.71

- **Fix: timer cascade in background tabs** — hidden tabs no longer accumulate retries every 16 seconds; refresh happens once instantly when user returns to the tab (seamless, no spinner)

## v1.4.69

- **Fix: 403 "Request has expired" on S3 operations** — automatic clock skew detection between YouTrack server and S3 was not working; now all presigned URLs are automatically compensated for server time drift
- **Reliability** — clock skew probe has a 5-second timeout to prevent slowdowns if S3 endpoint is temporarily unreachable
- **Setting: Clock Skew Adjustment** — `0` (default) = automatic detection, non-zero = manual override

## v1.4.67

- **Fix: precise native attachment deletion** — backend now matches by `name` + `created` timestamp instead of name-only; correctly deletes the exact file even when duplicate names exist. If exact match not found, returns 404 instead of silently deleting a wrong file
- **Native refresh interval** — extracted into `NATIVE_REFRESH_INTERVAL_MS` constant (60s) for easier tuning
- **UX: sequential loading flow** — settings load first (with spinner), then native files shown immediately, S3 files loaded in background with inline loader
- **Fix: infinite spinner when S3 not configured** — spinner now reliably clears after native files load; API calls wrapped with timeouts to prevent hanging
- **Fix: S3 config error no longer shown as user error** — missing S3 credentials silently skipped, EmptyState or native files displayed correctly
- **Fix: no file list flicker on silent refresh** — S3 files merged without replacing already-displayed native files
- **Default sort changed to oldest-first** — prevents visible reordering when S3 files load after native
- **Preview: download progress for archives** — ZIP/TAR/GZ previews now show real-time download progress
- **Fix: no more security warning on native attachment delete** — delete now goes through backend proxy instead of direct REST API call, eliminating the YouTrack "DELETE request to issues endpoint" trust warning
- **Fix: overlay icons not appearing on wrapped grid items** — hover icons (delete/download) now always mounted in DOM
- **CSS optimization** — removed ~40 redundant fallback values for Ring UI variables guaranteed by YouTrack iframe predefined styles; replaced hardcoded colors with Ring UI variables in admin widget
- **Refactoring** — deduplicated progress-reporting fetch logic across preview renderers
- **Docs: S3/MinIO CORS fix** — updated allowed origins in all CORS setup examples

## v1.4.52

- **Fix: 404 noise for issues without S3 files** — repeated `404 Not Found` errors in the browser console eliminated for issues that have no uploaded files
- **Fix: no more retry spam when S3 is not configured** — no more exponential backoff retries when S3 credentials are missing; one log entry, no retry loop
- **Optimization: skip S3 when not configured** — if S3 has no setup, presign/list is skipped entirely, only native attachments are shown (with 2-min auto-refresh)

## v1.4.37

- **Date formatting** — all dates now respect the user's YouTrack profile settings: timezone, date format pattern, 12/24h preference, and UI language; fetched once via REST API and cached for the session
- **Cleanup** — removed dead code: unused handlers, stale imports, deprecated helpers, orphaned utility module
- **Settings** — renamed connection string key with backward-compatible fallback; clarified that stored credentials are obfuscated, not encrypted, and readable by instance admins (per JetBrains Marketplace review feedback, see JT-88186); updated UI labels and documentation

## v1.4.34

- **Security** — removed insecure endpoint, hardened delete handler (server-side clock skew only)
- **Security** — added empty prefix guard in presigned URL generation
- **Performance** — S3 thumbnails no longer re-fetched on a timer; once loaded, they stay in browser cache permanently. Expired presigned URLs are retried on demand (only on `<img>` error), eliminating periodic thumbnail traffic entirely
- **Performance** — backend settings cached (30s TTL + inflight dedup) instead of per-thumbnail HTTP request
- **Performance** — concurrent presign requests for the same file key deduplicated via inflight guard
- **Performance** — React state updates skipped when nothing actually changes in thumb invalidation
- **Performance** — metadata write skipped on auto-refresh when counters unchanged (saves 3–5 HTTP requests/min in steady state); `storageId` fetch cached from meta
- **Performance** — deduplicated presign setup and backend settings loading across all call sites
- **Preview** — XLS and XLSB support via full SheetJS library (bundled); mini build used for XLSX
- **Preview** — text-based file thumbnails rendered as canvas previews (code, configs, logs, CSV, XML, etc.)
- **Reliability** — in-browser mutex serializes all meta read-modify-write cycles, preventing lost updates when upload and auto-refresh overlap
- **Native attachments** — upload/delete now logged to issue comments (same as S3), unified comment format
- **Cleanup** — removed all debug infrastructure and unused backend handlers from production bundle

## v1.3.476

- **Encryption hardening** — per-installation dynamic key (`a3x:` format) with backward-compatible fallback
- **Meta storage in YouTrack** — per-issue metadata moved to extension properties; bidirectional S3 ↔ YT lazy migration; `metaStorage` setting (`youtrack` / `s3`)
- **Document previews** — bundled local libs (no CDN); XLSX multi-sheet tabs; odf-kit replaces webodf (AGPL → Apache-2.0)
- **UI/UX improvements** — dark theme for thumbnails and previews; list view column alignment; typed thumbnail backgrounds
- **Build & backend cleanup** — debug files excluded from production; deduplicated code, dead code removal

## v1.3.400

- **Unified File View** — browse native YouTrack attachments and S3 files in one widget
- **Preview Without Download** — preview native attachments directly
- **Full native attachment management** — list, preview, download and delete
- **Progressive loading** — non-blocking UI, inline loaders, parallel fetch
- **JSON preview** — syntax-highlighted, auto-formatted
- **Markdown preview** — rendered with proper formatting
- **ZIP preview** — browse archive contents without downloading
- **Colored badges** — file-type badges with distinct colors
- **Renamed** — widget renamed to Adv.Attachments
- **Widget permissions** — added CREATE_ATTACHMENT_ISSUE, DELETE_ATTACHMENT_ISSUE

## v1.2.300

- **Configurable file size limits** — min/max upload sizes in MB with user-friendly messages
- **File operation comments** — automatic issue comments on upload/delete with grouping
- **Comment visibility control** — optional restriction to specific user groups
- **Backend minification** — all backend JS minified with Terser for smaller package

## v1.2.x

- **No credentials leak** — all sensitive data redacted from logs regardless of level
- **Auto clock skew detection** — transparent time sync between YouTrack and S3
- **Zero-flicker auto-refresh** — silent background updates every 60 seconds
- **Persistent thumbnails** — image previews preserved between refreshes
- **Lazy loading** — images load on-demand as you scroll
- **Office files preview** — XLSX, DOCX, ODT preview directly in YouTrack
- **Reorganized settings** — logical groups for S3, TTL, Widget UI
- **Modular backend** — refactored into organized modules

## v1.0.x

- **Initial Release**: S3-compatible storage integration for YouTrack Server with support for Amazon S3, MinIO, Wasabi, DigitalOcean Spaces, Backblaze B2, and any S3-compatible service.
- **Grid and List Views**: Browse attachments in modern grid view with thumbnails or compact list view. Automatic switching based on file count (default threshold: 20 files).
- **Direct File Operations**: Upload, download, and delete files directly via AWS Signature V4 presigned URLs without proxy overhead.
- **Improved Empty State**: When no files attached, header and actions are hidden, Attach button is prominently displayed with proper spacing.
- **24-Hour Time Format**: File timestamps always displayed in 24-hour format for consistency.
- **Enhanced Logging**: Detailed DEBUG logging for presigned URL operations helps troubleshoot connection issues with S3 providers.
- **Unified Request Handling**: Consistent request body parsing across all operations for reliability.
- **Security**: Implemented least-privilege permission model — read operations require READ_ISSUE, write operations require UPDATE_ISSUE, admin operations require ADMIN_READ_APP or ADMIN_UPDATE_APP.
- **Path Normalization**: Unified key building with base directory support to prevent double-prefixing and ensure correct file paths.
- **Centralized Presign Logic**: All presign URL requests and anti-cache handling centralized for maintainability and consistency.
