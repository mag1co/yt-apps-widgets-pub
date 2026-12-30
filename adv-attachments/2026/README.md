# Adv.Attachments for YouTrack

Unified attachment manager for YouTrack Server — native YouTrack attachments and S3 files in one widget.

Designed for YouTrack Server. Requires YouTrack Server 2026.2 or later; on YouTrack 2025.x, use the 1.9.x app line.

## Features

- **Native YouTrack attachments** — browse, preview and manage native issue attachments directly in the widget, no download required.
- **S3-compatible storage** — Amazon S3, MinIO, and any S3-compatible service for external file storage. Browser PUTs always send `If-None-Match: *`; services that support conditional writes reject an occupied key with `409` or `412`. The widget then tries another name up to three times and does not retry the same request without the condition.
- **Unified file view** — both native and S3 files displayed together with consistent UI.
- **Built-in file preview** for images, PDF, Office (XLSX, XLS, XLSB, XLSM, DOCX, ODT, ODS), CSV/TSV, JSON, Markdown, ZIP, text files and fonts (TTF/OTF/WOFF/WOFF2):
  - XLSX/XLS/XLSB: up to 1000 rows × 50 columns with multi-sheet tabs and truncation warnings
  - CSV/TSV: rendered as spreadsheet tables
  - DOCX/ODT: 30-second rendering timeout with size warnings for large files (>5MB)
  - JSON: syntax-highlighted with auto-formatting
  - XML: syntax-highlighted
  - Markdown: rendered with proper formatting
  - ZIP: browse archive contents without downloading
  - Fonts: live type specimen
  - Text/code files: canvas thumbnail previews in grid view (code, configs, logs, CSV, XML, etc.)
  - Selectable preview engine (built‑in or native browser) and open mode (tab or popup)
  - Unified header with file metadata (size, date) auto-updated from response headers
- **Progressive loading** — non-blocking UI shell, inline loaders, parallel native/S3 fetches, and automatic ListObjectsV2 pagination up to 100 pages per load; if a later S3 page fails, the previous list remains visible.
- **Grid/List views** with automatic switching, lazy-loaded image thumbnails, and responsive design.
- **AWS Signature V4** presigned URLs with native runtime-compatible cryptographic implementation.
- **MinIO optimized** with proper path‑style addressing and query parameter handling.
- **Clock skew auto-detection** and compensation for presigned URL signature issues.
- **Admin healthcheck**: presigned URL generation for list/put/get/delete plus a real bucket listing from the YouTrack server.
- **Safe admin API**: credentials never returned; only configuration flags are exposed.
- **Modular backend** architecture with separated concerns (crypto, handlers, utilities).
- **Optimized thumbnail caching** — thumbnails fetched once and stay in browser cache; expired presigned URLs retried on demand. Settings and presign requests are cached and deduplicated to minimize backend traffic.
- **Native attachment visibility enforced** — the widget's list, download and delete endpoints respect YouTrack's per-attachment visibility (permitted users/groups): restricted files are hidden from the list and read back as not found, and deleting requires the same Delete Attachment permission as native YouTrack.
- **Hardened lock-state storage** — Sensitive Files lock maps live in a dedicated backend-only extension property; the client-writable per-issue metadata endpoint cannot read or overwrite them.
- **Sensitive file lock** — lock native attachments to restrict access. Lock/unlock rights are per-file: the user who uploaded the file (`attachment.author`) can lock and unlock it. Sensitive groups and admins retain full toggle rights on all files. Locked files display a lock overlay in grid view and a lock badge in list view. Real-time polling detects field changes (e.g. Assignee) and automatically updates file visibility without page reload. When an issue has locked sensitive files, it is marked automatically — with a `(_LOCKED_)` tag (name configurable, `_none_` disables it, visible to managers, filterable in issue lists) and a lock indicator in the attachments widget header — and the tag is protected from manual removal by a workflow rule until all files are unlocked. Access to locked files (views/downloads, including denied attempts) and lock/unlock changes are securely logged as restricted issue comments posted by the configured Comments: Author (bot user); without a bot the sensitive audit log is not written.

## Goal & Explanation

Provide a unified attachment management experience for YouTrack: view and manage native attachments alongside external S3 files in a single widget. Upload large files to S3, browse and preview inline without downloading. The app uses the YouTrack REST API for native attachments and the S3 endpoint you configure in Admin Settings; no other external services are required.

### For System Administrators

- **Simplified Backups** — Files stored externally in your S3 bucket, separate from YouTrack database. Back up file attachments independently using your S3 provider's backup tools.
- **Configurable File Size Limits** — Set maximum upload size up to 2 GB via settings (default 50 MB), or set to `0` for unlimited. Upload large files directly to S3 without impacting YouTrack performance.
- **Reduced Database Size** — Keep your YouTrack database lean and fast by offloading file storage to dedicated S3-compatible infrastructure.
- **Scalable Storage** — Use existing S3/MinIO infrastructure with unlimited scaling capacity. Pay only for actual storage used.

## Architecture

The app consists of three integrated components:

- **File Browser Widget** — Displays above the issue activity stream; unified view of native and S3 files with thumbnails, upload/download/delete operations
- **Admin Page** — Administration menu page: S3 connection string generator and re-encryption, S3 connection diagnostics (healthcheck, clock skew), native-to-S3 and legacy metadata migration. All other settings are in the app settings
- **File Previewer** — Standalone preview window for Office documents (XLSX, XLS, XLSB, XLSM, DOCX, ODT, ODS), CSV/TSV, images, PDFs, JSON, Markdown, ZIP, text/code files and fonts (TTF/OTF/WOFF/WOFF2) with built-in or native browser rendering

## Security

- **Credentials at rest** — the S3 connection string is stored in the app settings in obfuscated form (not encrypted) and is available only to YouTrack administrators; custom apps cannot use secret settings yet (JT-88186). Give the app an S3 key limited to its bucket and rotate it periodically.
- **Credentials never exposed via API** — admin endpoints return configuration flags only; secret values are redacted from all responses and logs.
- **Presigned URLs** — all S3 operations use short-lived presigned URLs (AWS Signature V4). No long-lived tokens are sent to the browser.
- **Least-privilege permissions** — the issue widget requests `READ_ISSUE`, `CREATE_ATTACHMENT_ISSUE` and `DELETE_ATTACHMENT_ISSUE`, the admin page requests `ADMIN_UPDATE_APP`. Every backend route also checks its own permission: viewing, listing and downloading files require `READ_ISSUE`; S3 uploads and deletes, lock/unlock and file metadata writes require `UPDATE_ISSUE`; deleting a native attachment requires `DELETE_ATTACHMENT_ISSUE`; configuration and migration endpoints require `ADMIN_READ_APP` or `ADMIN_UPDATE_APP`.
- **No external network requests** — the app contacts only your configured S3 endpoint. Preview libraries are bundled locally; no CDN or analytics services are used.
- **Per-issue file isolation** — files are scoped per issue. Each issue has its own isolated storage folder. If isolation cannot be established, the operation is blocked entirely — no fallback to shared access.
- **Privacy** — no telemetry, analytics, or personal data is collected or transmitted. All processing occurs within your YouTrack instance and your S3 storage.

## Getting Started

### 1. Install the app

Install Adv.Attachments from YouTrack Marketplace or upload manually to your YouTrack Server instance.

### 2. Obtain S3 credentials

Get Access Key ID and Secret Access Key from your S3 provider:

- **Amazon S3**: [AWS IAM Access Keys Guide](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html)
- **MinIO**: [MinIO User Management](https://min.io/docs/minio/linux/administration/identity-access-management/minio-user-management.html)
- **Other S3-compatible**: Check your provider's documentation for API credentials (Wasabi, DigitalOcean Spaces, Backblaze B2, etc.)

### 3. Configure the app

On the Admin page (**Administration → Integrations → Adv.Attachments**), click **Generate Connection String** and enter:

- **Endpoint**: e.g., `https://s3.amazonaws.com` or `http://localhost:9000`
- **Region**: e.g., `us-east-1` (required even for MinIO)
- **Bucket**: Your S3 bucket name
- **Base directory**: Optional prefix for all files (e.g., `youtrack-attachments`)
- **Access Key ID and Secret Access Key**: From step 2
- **Force Path Style**: Enable for MinIO and some S3-compatible services
- **S3 Provider**: AWS or MinIO defaults

Paste the generated string into **Administration → Applications → Adv.Attachments → Settings → Storage: S3 connection string** and save. Other settings (presigned URL TTL, preview, comments, Sensitive Files) are on the same Settings tab — see [Settings](#settings).

### 4. Test configuration

In **S3 Connection Diagnostics** on the Admin page, click **Run Healthcheck** to verify presigned URL generation for all operations (list, upload, download, delete) and that the YouTrack server itself can list the bucket.

### 5. Start using

Navigate to any issue and use the Adv.Attachments widget above the activity stream to upload and manage files.

## Settings

Settings are grouped on the app Settings tab; global settings apply to the whole YouTrack instance, per-project settings can differ between projects.

### Storage (S3, global)

- **Storage: S3 connection string** — S3 connection settings (endpoint, region, bucket, keys, options) in obfuscated form, generated on the Admin page. Available only to YouTrack administrators.
- **Storage: Presigned URL TTL (sec)** — Lifetime of presigned URLs: one value for all operations, three values `upload/download/delete` (list stays 300), or four values `upload/download/delete/list` (e.g. `900/600/300/300`), each allowed 60–604800. Empty: the legacy per-operation values (read-only) are used, else `900/600/300/300`. The list URL is requested fresh on every load — it only lives this long inside a single request.
- **Storage: Clock skew adjustment (sec)** — Offset (sec) between YouTrack and S3 clocks; can be negative. `0` = auto-detect (recommended). Default: `0`.
- **Storage: Minimum file size (MB)** — Upload routing threshold (MB). Files below this go to native YouTrack; at or above go to S3. Set to `0` for everything to S3. Configurable up to 500 MB. Default: `10`.
- **Storage: Maximum file size (MB)** — Maximum file size (MB) for S3 uploads. Set to `0` for unlimited. Configurable up to 2048 MB. Default: `50`.

### Display

- **Display: Files list view** (per-project) — File list layout: `grid_auto_20` (default) or `grid_auto_50` — grid that switches to list at 20/50 or more files; `grid` / `list` — fixed layout, never switches automatically.
- **Display: Preview engine** (global) — File preview engine: `built_in` (bundled renderers) | `native` (browser). Default: `built_in`.
- **Display: Preview open mode** (global) — Where to open preview: `tab` | `popup`. Default: `popup`.
- **Display: Show thumbnails** (global) — Thumbnail loading mode: `all` (S3 + native) | `native_only` (skip S3 presign traffic) | `none` (no thumbnails). Default: `all`.

### Advanced (global)

- **Advanced: Performance profile** — Preset of background polling and refresh intervals. `eco` (default): lock sync 30s, native refresh 300s. `responsive`: 5s / 60s. `manual_refresh`: no background refresh — lock state syncs on issue open, after each list load, on tab return and after an access-denied response.
- **Advanced: Operating mode (logging)** — Logging level: `no_log` (off) | `minimal` (warnings and errors) | `debug` (verbose). Default: `no_log`. Debug details go only to the server and browser logs and never include the S3 access key ID, signatures or signing keys.

### Legacy (read-only, removed in a later version)

- **Legacy: Upload / Download / Delete / List URL TTL (sec)** — values from earlier versions, used only while **Storage: Presigned URL TTL** is empty.
- **Legacy: Comment visibility group** and **Legacy: Sensitive log visibility group** (per-project) — values from earlier versions, used only while **Comments: Visibility groups** is empty.

### Sensitive (per-project)

- **Sensitive: Mode** — Controls the locking feature. `enabled` — locking is active. `disabled_clear` *(default)* — feature disabled, all existing locks are removed automatically on next sync. `disabled_leave` — feature disabled, but existing locked files remain locked and can still be unlocked manually by permitted users.
- **Sensitive: Access field** (per-project) Issue field name(s) whose value (a user) gets access to locked files. Separate multiple fields with a comma. If a field name contains a comma, wrap it in curly braces (e.g. `{Managers, QA}`). Example: `Assignee, {Team, reviewers}`.
- **Sensitive: Access groups** (per-project) User groups that always have access to locked files and can lock/unlock them (e.g., `Project Admins`). Required for locking: without Access groups files cannot be locked. Files that already have visibility restrictions set in YouTrack cannot be locked either — remove the restriction first.
- **Sensitive: Deny groups** (per-project) User groups that are **blocked** from seeing locked files, even if they match the Access Field. Use this to exclude users (e.g. `Contractors`) who might appear in the Access Field but should never see sensitive files. Access Groups, file uploaders, and admins are not affected by this setting.
- **Sensitive: State field** (per-project) Issue field name used for state-based features (Permanent Lock Trigger, Reveal States). Must match the field name exactly (case-sensitive). Example: `State`. If left empty, state matching is skipped (only `_resolved_` trigger will still work).
- **Sensitive: Permanent lock trigger** (per-project) Trigger(s) that permanently lock sensitive files (point of no return). Once triggered, files become permanently hidden, and Dynamic User Visibility no longer applies. Special value `_resolved_` checks the issue's `isResolved` property. Example: `_resolved_`, or `Closed, {Won't fix}`.
- **Sensitive: Reveal states** (per-project) Issue state(s) in which the user from the Access Field can see and download locked files. Outside of these states, the file remains hidden for them. Special value `_all_` means no state restriction. Example: `In Progress, Review, {Code Review, QA}`.

**Who can lock/unlock:** The file uploader (`attachment.author`), members of Access Groups, and system admins. **Who can see a locked file:** The file uploader, the user from Access Field (subject to Reveal States, Permanent Lock, and Deny Groups), and members of Access Groups. Inside YouTrack itself (the native attachments section and the YouTrack REST API), access to a locked file is restricted by Access Groups only; users from the Access Field and the uploader get access to locked files through the widget. **Auto-sync:** The widget syncs lock state in the background (intervals come from the Performance profile). When a field or issue state change is detected, file visibility and lock status update automatically without page reload.

#### Lock tag and indicator

When an issue has locked sensitive files, the app marks it automatically:

- A **lock tag** is added to the issue (name — the **Sensitive: Lock tag name** setting, per-project, default `(_LOCKED_)`). The tag is visible to users in the issue UI and can be used to filter issues in lists and queries (e.g. `tag: {(_LOCKED_)}`), making sensitive issues easy for managers to spot. Set the name to `_none_` to disable the tag entirely — no tag is set, the workflow protects nothing, and existing tags are not removed automatically.
- A **lock indicator** is shown in the attachments widget header whenever the issue has locked files — a compact chip with the count of locked files (highlighted when any of them are permanently locked). The same indicator is shown to all users; a user who cannot see any of the files gets the explanation in the empty list instead.

- The tag is **added** when the first file is locked and **removed** when the last file is unlocked — fully in sync with the lock state.
- The tag is **protected from manual removal**: a workflow rule blocks deleting the configured tag while any sensitive file is still locked. To remove the tag, unlock all sensitive files first.
- The tag follows the lock state of the issue (the lock state is the source of truth, the tag is a derived UI indicator). Locking functionality itself is controlled by the Sensitive Files settings above.

The tag name is configurable via **Sensitive: Lock tag name** (`sensitiveTagName`, per-project), default `(_LOCKED_)`. Create and share the tag in advance — otherwise it is created as a private tag of the first user who opens such an issue. To change the name later, rename the existing tag in YouTrack first and then update the setting — the app does not replace the old tag on issues.

> **Upgrading to 2.0.3:** the default tag name changed from `!_LOCK_!` to `(_LOCKED_)`, and the app does not migrate tags automatically. Either rename the existing `!_LOCK_!` tag to `(_LOCKED_)` in YouTrack (keeps its sharing settings and color, applies to all issues at once) or set the setting to `!_LOCK_!` to keep the old name. To clean up issues that still carry the old tag: search `tag: {!_LOCK_!}`, select all issues, and apply the command `remove tag {!_LOCK_!} add tag {(_LOCKED_)}`. A tag with the previous name is no longer protected or removed by the app.

> The tag color (if you want a custom color for the lock tag) is configured once via the YouTrack UI or REST API — YouTrack does not expose tag color through the entity API used by the app.

### Comments

- **Comments: Author (bot user)** (global) — Bot user who posts all app comments. Required for the sensitive audit log (access to locked files, lock/unlock, reactivation): without a bot the audit log is not written, because a user could edit or delete audit comments posted under their own name. Empty: file-operation comments are posted as the acting user.
- **Comments: File operations** (per-project) — Auto-add comments on upload/delete with embedded preview cards. Default: `true`.
- **Comments: Visibility groups** (per-project) — Groups that see file-operation comments and the sensitive audit log; system admins always see restricted comments. Empty: file-operation comments use the legacy single group or are public; the audit log uses the legacy log group, else only the bot sees it — a sensitive log is never posted publicly. Consecutive access events within 30 seconds are appended as timestamped lines to a single grouped comment. Note: since 2.0.3 sensitive logs no longer default to the Sensitive Groups — configure the visibility groups explicitly if the logs should reach more readers.

### Upload routing

The widget automatically routes uploads based on file size and the `minFileSizeMB` setting:

- **Below threshold** → native YouTrack attachments (via REST API with `base64Content`)
- **At or above threshold** → S3 presigned PUT
- **S3 not configured** → files below the threshold still go to native YouTrack; files at or above the threshold fail with an error that names the file size and the threshold, because there is no S3 storage to upload to

Native upload uses the YouTrack `base64Content` JSON attribute, which adds ~33% encoding overhead. This works reliably for files up to ~10 MB. For larger files, S3 storage is recommended.

Recommended configurations:

- **Optimal (recommended)** — set `minFileSizeMB` to `1`–`5`. S3 object storage is optimized for larger objects; many tiny files (< 1 MB) increase per-request overhead and listing latency. Routing small files to native YouTrack keeps S3 efficient and reduces API calls.
- **Default** — `minFileSizeMB` at `10`. Conservative threshold; works out of the box.
- **S3 not configured** — raise `minFileSizeMB` above the size of your largest file (up to 500): only files below the threshold go to native YouTrack, larger ones fail with a message that points to this setting.
- **Everything to S3** — set `minFileSizeMB` to `0`. No files go to native storage.

## Usage

- Open an issue to use the attachments widget.
- **Attach files**: Drag & drop or click "Attach" button.
- **Browse files**: Switch between Grid and List views; sort by date, type, or name.
- **Preview files**: Double-click to open preview (supports images, PDF, text, XLSX, XLS, XLSB, XLSM, DOCX, ODT, ODS, CSV, TSV, JSON, Markdown, ZIP, code files, and fonts (TTF/OTF/WOFF/WOFF2)).
  - Native attachments preview directly without downloading.
  - Built-in preview uses bundled viewer libraries and renders in a popup/tab window.
  - Preview limits: XLSX/XLS/XLSB (1000×50), DOCX/ODT (30s timeout, 5MB warning).
  - Use "Download" button for full file access if preview is truncated or slow.
- **Download/Delete**: Hover over file for action buttons.

---

### Notes

- Settings are managed via the YouTrack App Settings and stored in YouTrack storage in production.
- For MinIO you typically need **Force Path Style** enabled in the connection string generator and a valid region (commonly `us-east-1`).
- Ensure required permissions are configured on your S3 provider side according to your organization’s policy. Configure only the settings visible in the app Admin page.
- S3 Healthcheck is triggered from the Admin page. It checks presigned URL generation and lists the bucket from the YouTrack server (ownership markers and migrations need this access); browser CORS does not apply to this check.
- **Moving issues between projects**: file metadata is stored in YouTrack extension properties on the issue. If an issue is moved to a project where Adv.Attachments is **not installed**, the metadata is preserved but inaccessible — the widget won't appear and no data is lost. Once the app is added to that project, the widget picks up existing metadata automatically, and the S3 ownership marker (`.adv-attachments-issue.json`) updates to the new issue ID on the next file listing. S3 files themselves are unaffected by project moves since they are stored by a stable `storageId` independent of the project key.
- **Privacy**: This app does not collect, transmit, or store any telemetry, analytics, or personal data. All processing occurs locally within your YouTrack instance and your configured S3 storage. The only external service contacted is your configured S3 endpoint. No CDN or third-party network requests are made.

#### Bundled preview libraries

- Built‑in preview uses locally bundled viewer libraries (no external CDN requests):
  - `xlsx` (Apache‑2.0) — spreadsheet rendering
  - `jszip` (MIT) — ZIP decompression for DOCX
  - `docx-preview` (Apache‑2.0) — Word document rendering
  - `odf-kit` (Apache‑2.0) — ODT document rendering See `THIRD_PARTY_NOTICES.md` → Bundled Preview Libraries.

### Troubleshooting

- **"S3 configuration is incomplete"** — generate the connection string on the Admin page, save it in **Storage: S3 connection string**, then run the Healthcheck.
- **403 errors**: verify bucket policy and credentials, check region/endpoint, and ensure MinIO path‑style is enabled when required.
  - The app includes automatic clock skew detection and retry logic for expired signatures.
- **Time skew**: if you see RequestTimeTooSkewed, the app will auto-detect and compensate. You can also manually set `clockSkewAdjustSec` in settings.
- **Preview issues**:
  - "Rendering timeout" for DOCX/ODT: file is too large (>5MB recommended limit). Use Download button.
  - "Showing X of Y rows" for XLSX/XLS/XLSB: spreadsheet exceeds 1000×50 limit. Use Download for full file.
  - Preview libraries fail to load: check browser console for errors. Switch to `native` preview engine in settings.
- **CORS Configuration**: YouTrack plugins run in iframe and send `Origin: null` header. S3/MinIO also requires CORS for browser file access. See complete setup guide: [SETUP_CORS.md](./SETUP_CORS.md).

Preview metadata (size/date) priority used by the app:

- Parameters passed from the file list (sizeBytes/lastModified) — highest priority.
- Response headers (Content-Length/Last-Modified) — used to fill missing fields when available via CORS ExposeHeaders.
- As a fallback, size is derived from the downloaded payload (ArrayBuffer/Blob) when headers/parameters are unavailable.

---

## Support

For questions and support, contact:

- Email: <apps@mag1.cc>

## License

This is proprietary software. See `LICENSE` and `EULA.md`.

- Distribution via JetBrains Marketplace — subscription/activation, entitlement scope (seats/instance) and billing are governed by JetBrains Marketplace. Our EULA also applies: `EULA.md`.
- Internal use by the licensor’s employer — allowed free of charge for the duration of employment and ends automatically upon its termination (see the simplified clause in `EULA.md`, details in `LICENSE`).
- This project is not affiliated with JetBrains. YouTrack is a trademark of JetBrains s.r.o. See `NOTICE`.
- Third‑party open‑source components are used under their respective licenses. See `THIRD_PARTY_NOTICES.md`.

## Vendor

- **Author**: mag1cc
- **Source**: [GitHub](https://github.com/mag1co/yt-apps-widgets-pub/tree/main/adv-attachments)
