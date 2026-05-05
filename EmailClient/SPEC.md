# Desktop Email Client - Project Specification

## Project Overview
- **Project Name**: MailVault Desktop
- **Project Type**: Desktop Email Client Application
- **Core Feature Summary**: A full-featured email client supporting IMAP/SMTP protocols with local caching, full-text search, multi-account management, and advanced email filtering
- **Target Users**: Professional users and businesses who need efficient email management with offline capabilities

## Technical Stack
- **Framework**: Electron 28.x
- **Frontend**: React 18.x + TypeScript 5.x
- **Bundler**: Vite 5.x
- **State Management**: Zustand
- **Database**: better-sqlite3 for local email cache
- **Email Library**: nodemailer (SMTP), imap (IMAP)
- **Full-text Search**: FlexSearch
- **UI Framework**: Tailwind CSS
- **Icons**: Lucide React

## Functionality Specification

### 1. Email Receiving (IMAP)
- Connect to IMAP servers with SSL/TLS support
- Fetch emails from INBOX and other folders
- Support for all standard IMAP commands
- Handle email flags (seen, flagged, deleted, etc.)
- Sync folder structure
- Incremental sync for efficiency
- Connection pooling for multiple accounts

### 2. Email Sending (SMTP)
- Send emails via SMTP with SSL/TLS
- Support for SMTP authentication
- Send attachments (single and multiple)
- Save sent emails to sent folder
- Handle SMTP errors gracefully

### 3. Local Email Cache (SQLite)
- Store emails locally in SQLite database
- Cache email headers, body, and attachments metadata
- Index emails for fast searching
- Store account configurations securely
- Automatic cleanup of old cached emails

### 4. Full-text Search (FlexSearch)
- Index email subjects, bodies, senders, recipients
- Real-time search suggestions
- Search across all accounts or specific account
- Highlight matching terms in results
- Support for advanced search operators

### 5. Multi-Account Management
- Add/Edit/Remove email accounts
- Securely store account credentials
- Quick account switching in UI
- Separate inbox views per account
- Unified search across all accounts

### 6. Email Filtering
- Create custom filters based on:
  - Sender/Recipient
  - Subject keywords
  - Body content
  - Date range
  - Attachments
- Apply filters automatically on receive
- Manual filter application to existing emails
- Filter actions: Move to folder, Mark as read, Flag, Delete

### 7. Email Organization
- Create custom folders
- Move/Copy emails between folders
- Mark emails as read/unread
- Flag/Unflag emails
- Delete emails (with trash support)
- Bulk operations on selected emails

## UI/UX Specification

### Window Structure
- **Main Window**: Primary application window (1200x800 minimum)
- **Compose Window**: Separate window for composing emails (800x600)
- **Settings Dialog**: Modal dialog for application settings

### Layout Structure
```
┌──────────────────────────────────────────────────────┐
│  Title Bar (Custom)                          [─][□][×]│
├──────────┬───────────────────────────────────────────┤
│          │  Toolbar                                  │
│  Sidebar │  [Compose] [Reply] [Forward] [Delete]     │
│          ├───────────────────────────────────────────┤
│ Accounts │  Email List                    │ Email    │
│ ──────── │  ┌─────────────────────────┐  │ View     │
│ ★ Account│  │ From    Subject   Date  │  │          │
│   Folder │  │ ────────────────────────│  │          │
│   • Inbox│  │ ☐ John   Hello    10:30 │  │          │
│   • Sent │  │ ☑ Jane   Meeting  09:15 │  │          │
│   • Draft│  │ ☐ Bob    Report   08:00 │  │          │
│   • Trash│  └─────────────────────────┘  │          │
│          │                               │          │
│ Filters  │  Search: [_______________] 🔍  │          │
│ ──────── │                               │          │
│ ☐ Unread │                               │          │
│ ☐ Starred│                               │          │
│ ☐ Attach │                               │          │
└──────────┴───────────────────────────────────────────┘
```

### Visual Design

#### Color Palette
- **Primary**: #2563EB (Blue 600)
- **Primary Hover**: #1D4ED8 (Blue 700)
- **Secondary**: #64748B (Slate 500)
- **Accent**: #10B981 (Emerald 500)
- **Background**: #F8FAFC (Slate 50)
- **Surface**: #FFFFFF (White)
- **Sidebar Background**: #1E293B (Slate 800)
- **Sidebar Text**: #E2E8F0 (Slate 200)
- **Text Primary**: #1E293B (Slate 800)
- **Text Secondary**: #64748B (Slate 500)
- **Border**: #E2E8F0 (Slate 200)
- **Error**: #EF4444 (Red 500)
- **Warning**: #F59E0B (Amber 500)
- **Success**: #10B981 (Emerald 500)

#### Typography
- **Font Family**: Inter, system-ui, -apple-system, sans-serif
- **Heading Large**: 24px, font-weight 700
- **Heading Medium**: 18px, font-weight 600
- **Body**: 14px, font-weight 400
- **Small**: 12px, font-weight 400
- **Mono**: 'Fira Code', monospace (for code/technical content)

#### Spacing System
- Base unit: 4px
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px
- Component padding: 12px (small), 16px (medium), 24px (large)
- Section margins: 24px

#### Visual Effects
- Border radius: 6px (buttons), 8px (cards), 12px (modals)
- Shadow small: 0 1px 2px rgba(0,0,0,0.05)
- Shadow medium: 0 4px 6px rgba(0,0,0,0.1)
- Shadow large: 0 10px 15px rgba(0,0,0,0.15)
- Transitions: 150ms ease-in-out

### Components

#### Email List Item
- Checkbox for selection
- Star icon for flagging
- Sender name (bold if unread)
- Subject line (truncated)
- Preview text (single line, truncated)
- Date/time
- Attachment indicator icon
- States: default, hover, selected, unread

#### Email View
- Header: From, To, CC, Subject, Date
- Action buttons: Reply, Reply All, Forward, Delete, Print
- Body content (HTML rendered)
- Attachments section (list with download)
- Quoted text handling for replies

#### Compose Window
- To field with autocomplete
- CC/BCC fields (collapsible)
- Subject field
- Rich text editor (basic formatting)
- Attachment button
- Send button
- Save draft button
- Discard button

#### Sidebar
- Account selector dropdown
- Folder tree (expandable)
- Filter checkboxes
- New folder button
- Settings gear icon

## Data Models

### Account
```typescript
interface Account {
  id: string;
  name: string;
  email: string;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  username: string;
  password: string; // encrypted
  useSSL: boolean;
  isDefault: boolean;
  createdAt: Date;
}
```

### Email
```typescript
interface Email {
  id: string;
  accountId: string;
  messageId: string;
  folderId: string;
  from: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body: string;
  bodyHtml: string;
  date: Date;
  flags: string[];
  hasAttachments: boolean;
  isRead: boolean;
  isFlagged: boolean;
  isDeleted: boolean;
  size: number;
  uid: number;
}
```

### Folder
```typescript
interface Folder {
  id: string;
  accountId: string;
  name: string;
  path: string;
  type: 'inbox' | 'sent' | 'drafts' | 'trash' | 'custom';
  totalEmails: number;
  unreadCount: number;
}
```

### Filter
```typescript
interface Filter {
  id: string;
  accountId: string;
  name: string;
  conditions: FilterCondition[];
  actions: FilterAction[];
  isEnabled: boolean;
  order: number;
}

interface FilterCondition {
  field: 'from' | 'to' | 'cc' | 'subject' | 'body' | 'date' | 'hasAttachment';
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan';
  value: string;
}

interface FilterAction {
  type: 'moveTo' | 'markAsRead' | 'flag' | 'delete' | 'label';
  value: string;
}
```

## Module Architecture

### Main Process Modules
- **EmailService**: IMAP/SMTP connection management
- **DatabaseService**: SQLite operations
- **SearchService**: FlexSearch indexing
- **AccountService**: Account CRUD operations
- **FilterService**: Email filtering logic
- **CryptoService**: Credential encryption/decryption

### Renderer Process Modules
- **App**: Root React component
- **stores**: Zustand stores for state management
- **components**: Reusable UI components
- **pages**: Main view components
- **hooks**: Custom React hooks
- **utils**: Helper functions

## Acceptance Criteria

### Core Functionality
- [ ] Can add email account with IMAP/SMTP settings
- [ ] Successfully connects to IMAP server and fetches emails
- [ ] Displays email list with sender, subject, date
- [ ] Can view full email content including HTML
- [ ] Can compose and send new emails
- [ ] Can reply and forward emails
- [ ] Emails are cached locally in SQLite

### Search & Filter
- [ ] Can search emails by subject, sender, body
- [ ] Search results appear in real-time
- [ ] Can create and apply filters
- [ ] Filters work on incoming emails

### Multi-Account
- [ ] Can add multiple accounts
- [ ] Can switch between accounts
- [ ] Each account shows its own emails
- [ ] Unified search across all accounts

### UI/UX
- [ ] Application window opens correctly
- [ ] Sidebar shows accounts and folders
- [ ] Email list is scrollable
- [ ] Can select multiple emails
- [ ] Responsive layout on window resize

### Data Integrity
- [ ] Emails persist after app restart
- [ ] Account settings are saved
- [ ] Search index persists after restart
- [ ] Filters persist after restart

### Performance
- [ ] Email list loads within 2 seconds (100 emails)
- [ ] Search returns results within 500ms
- [ ] UI remains responsive during sync
