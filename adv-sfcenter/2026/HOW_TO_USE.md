# How to Use Adv.ServiceCenter

## For Admins / Project Leads

> **Permissions:** Managing forms, categories, and titles requires the `UPDATE_PROJECT` permission. Project Admins have this by default. Each Project Admin sees and manages only the forms belonging to their own project.

### 1. Enable Service Center for a project

1. Open **Project Settings → Portal** tab
2. Click **Enable Service Center**
3. The project is now connected to the service catalog

### 2. Manage categories

- Click **+ Add Category** to create a new category (e.g., "IT Requests", "HR")
- Categories group forms in the catalog for easier navigation
- A category cannot be deleted if it has forms assigned to it

### 3. Create and configure forms

1. Click **+ Add Form** to create a new form
2. Fill in **Title** (a unique slug is generated automatically and used for deep-link URLs)
3. Choose **Layout**: Single page or Wizard (multi-step)
4. Choose **Form Width**: Compact, Normal, or Wide
5. Choose **Access Level** — controls who can see and submit the form:
   - **Project Members** (default) — only users with read access to the linked project
   - **Link Only** — hidden from the portal catalog; any logged-in YouTrack user can access the form via a direct URL (same access rules as "All YouTrack Users" but without catalog visibility)
   - **All YouTrack Users** — visible in catalog to all logged-in users; no membership check. _Option is disabled if no ACL group is configured in App Settings, or if you are not a member of the configured group._
   - **Guests (external)** — publicly accessible; requires email field; see Guest Mode section. _Option is disabled if no ACL group is configured in App Settings, or if you are not a member of the configured group._
6. Add fields — 15 types available:
   - **Input**: string, textarea, select, multiselect, radio, checkbox, date, number, email, tags, hidden, attachment
   - **Decorative**: heading, paragraph, banner
7. For select-like fields, choose between manual options or **Source** from YouTrack enum custom fields
8. Set up **Field Mapping** to map form fields to YouTrack issue fields
9. Set up **Static Mapping** to set fixed values on created issues (e.g., Type, Priority); for multi-value fields (`enum[*]`, `version[*]`, etc.) a multi-select picker appears automatically
10. Configure **Summary Template**, **Description Template**, and **Initial Comment** with `{Field Label}` placeholders — the editor shows a live list of available placeholders based on the current form fields; guest forms also show `{__guest_email}`

> **Leaving Description Template empty is a valid choice:** the issue description is then generated automatically as a list of every answer that is not mapped to a custom field, with attached files listed as links at the end. Fill the template in only when you need a specific wording or layout.

### 4. Multi-step Wizard

To create a multi-step form (wizard):

1. Set **Layout → Wizard** in the form editor
2. Add fields as usual, then click **+ Add Step Break** to split the form into steps
3. Each step break creates a new page — fields above the first break become Step 1, fields between breaks become Step 2, etc.
4. On the portal, users see an arrow stepper with numbered steps and navigate with **Back** / **Next** buttons

### 5. Dynamic Options

Select, multiselect, radio, and tags fields can load options from YouTrack custom fields at runtime:

1. In the field settings, set **Source** to a YouTrack enum custom field (e.g., Priority, Type)
2. Options are fetched when the form is opened on the portal
3. Manual options and source options cannot be used together — source overrides manual options
4. **Option order** picks how the list is shown: _As in YouTrack_ (default), _A → Z_ or _Z → A_. Keep the default for workflow values, where the configured order carries meaning (To do → In Progress → Done); alphabetical suits long people lists

> **Note:** User-group fields cannot be used as a source, and a form cannot set a group field at all — group names describe who has access rather than what a request is about. Use a YouTrack workflow rule for that.

### 6. Reporter Mode

Controls who is set as the issue reporter on submission:

- **Current user** (default) — the logged-in user who submits the form becomes the reporter
- **Fixed login** — a specified YouTrack user (e.g., a service bot) is set as the reporter. The user must exist and have permission to create issues in the target project

Configure in the form editor under **Field Mapping → Reporter**.

> **Note:** For Guest forms, Reporter is automatically set to Fixed login (guests cannot be issue reporters).

### 7. Form Width

Controls the maximum width of the form on the portal:

- **Compact** — narrow, suitable for simple forms with few fields
- **Normal** (default) — standard width
- **Wide** — full-width, suitable for forms with many fields or long text areas

### 8. Guest Field Options Filter

For forms with **Access → Guests**, you can restrict which options guests see in select/radio/tags fields:

1. Open the field settings in the form editor
2. Set **Include** or **Exclude** values for guest users
3. On the portal, guests only see the allowed options; logged-in users see all options

This setting is only visible when the form's access level is **Guests**.

### 9. Conditional Static Mappings

Static mappings can be marked as **Guest only** — they are applied only when a guest submits the form:

1. In the form editor, go to **Static Mappings**
2. Check **Guest only** next to the mapping
3. When a logged-in user submits, the mapping is skipped

This is useful for setting a specific Type or Priority only for guest submissions.

### 10. Guest Preview

Admins can preview how the portal looks for guest users:

1. Open **Service Portal** in the sidebar
2. Click the dropdown menu (⋮) and toggle **Guest preview**
3. The catalog and forms are shown as a guest would see them (with a warning banner)

### 11. Publish

- Click **Publish** to make the form visible in the portal
- Only published forms from enabled projects appear in the catalog
- Copy the deep link URL to share a direct link to the form

---

### 12. App Settings (global)

Go to **Administration → Apps → Adv.ServiceCenter → Settings** to configure global options:

| Setting | Description |
| --- | --- |
| **Log Level** | Backend logging verbosity (`no_log`, `minimal`, `debug`) |
| **ACL: Who can create 'All YT-Users' forms** | Select a YouTrack group. Only members can set `All YouTrack Users` access on forms. Leave empty to disable the option for everyone. |
| **ACL: Who can create 'Guests' forms** | Select a YouTrack group. Only members can set `Guests (external)` access on forms. Leave empty to disable the option for everyone. |
| **Attachments: max size per file, MB** | Limit for files submitted through forms (default 10). Set it to the same value as **Server Settings → Max upload file size**: YouTrack does not apply its own limit to files attached by an app. Values above 50 are capped, and one submission may carry 50 MB in total. |

> **Note:** ACL settings take effect immediately. If a user is removed from the group, they can no longer save forms with the restricted access level (server-side check on save).

---

## For End Users

### Opening the portal

Click **Service Portal** in the YouTrack sidebar menu to open the catalog.

### Catalog view modes

The portal supports three view modes (toggle via icons in the toolbar):

- **Categories** — forms grouped by category with collapsible sections
- **Grouped** — forms grouped by project with category subgroups
- **List** — flat table of all forms, sortable by title, category, project and the star column (favorites first or last); the filter button in the **Project** header shows one project

With forms from two or more projects, the **Categories / Projects** switch groups the cards and the grouped list by category or by project. The portal remembers the view, sorting, grouping and the **My projects** filter in your browser.

### Finding a form

- Browse by category or use the **search bar** to find forms by title
- Click a form card to open it

### Favorite forms

- Click the **star** in the top-right corner of a card (at the start of a row in lists and the table) to add the form to **Favorites**; a muted outline star means the form is not a favorite yet
- Favorites are shown in their own block above the categories; in the table they come first with the default sorting
- The block is hidden while you search, the stars stay on the results
- Up to 20 favorites; they are stored in your YouTrack profile and follow you to any browser
- A form that is unpublished, deleted or no longer available to you disappears from Favorites by itself (an unpublished form comes back when it is published again, unless you changed your favorites in the meantime)
- Guests have no favorites: the guest account is shared by everyone
- Cards and rows in the Favorites block have a light amber background

### Access level icons

- The icon in the top-left corner of a card (next to the name in lists and the table) shows who may use the form: purple project icon — project members only, amber people icon — all YouTrack users, red globe — guests as well; the colors match the access tags in the admin list
- Hover the icon to see the access level; guests do not see these icons

### Forms of your projects

- The project key (bottom-right corner of a card, the Project column in the table) is a blue tag for projects whose team you are on; hover it to see "Your project"
- **My projects** in the toolbar shows only those forms; the button appears when you are on the team of some projects but not all of them. The Favorites block is not filtered
- Forms visible only to project members are always from your projects, so the highlight mostly helps to spot your projects among forms open to all users or guests

### Filling and submitting

1. Fill in the required fields (marked with asterisks)
2. For wizard forms, use **Next** / **Back** to navigate steps
3. An attachment field shows the size limits in force and refuses an oversized file right after it is picked
4. Click **Submit** to create a YouTrack issue
5. A success message with the issue ID appears after submission

### My Requests

Authenticated users can view all issues they submitted through Service Center forms:

1. Open **Service Portal** in the sidebar
2. Click the dropdown menu (⋯) and select **My Requests**
3. The table shows:
   - **Summary** — clickable link to the issue in YouTrack
   - **Form** — name of the form used; shown as _(deleted)_ if the form no longer exists
   - **Created** — submission date formatted to your YouTrack locale
4. Requests are ordered by creation date, newest first. The list is loaded page by page — use the pager and the page size selector at the bottom

> **Note:** My Requests is not available to guest users.

---

### Tracking submitted requests (guests)

After submitting a form, guest users see a **Track status** button. Clicking it opens a tracking page that shows:

- Issue summary
- Current status (colored badge: blue = active, green = resolved)
- Priority
- The form field values that were submitted
- Created / Updated / Resolved dates

The issue description and project name are deliberately **not** shown: the tracking link is served to whoever holds it, so it exposes only what the guest submitted themselves. The email a guest entered is not returned either — it stays in the issue description, where support staff read it.

The tracking link uses a secure HMAC-SHA256 token — it can be bookmarked and shared without exposing internal YouTrack data.

### Deep links

Forms have direct URLs. You can bookmark or share them — opening the link goes straight to the form.
