# Insighta Labs+ CLI

A command-line interface for Insighta Labs+ that provides authentication, profile management, and data export capabilities.

## Installation

### Global Installation
```bash
npm install -g insighta-cli
```

Then use anywhere:
```bash
insighta login
insighta profiles list
```

### From Source
```bash
git clone <repo-url>
cd cli
npm install
npm start login
```

## Quick Start

### 1. Login with GitHub
```bash
insighta login
```

This will:
- Open your browser for GitHub authentication
- Store credentials securely at `~/.insighta/credentials.json`
- Show your username and role

### 2. Check Current User
```bash
insighta whoami
```

### 3. List Profiles
```bash
insighta profiles list
insighta profiles list --gender male --country NG
insighta profiles list --min-age 25 --max-age 40 --sort-by age --order desc
```

### 4. Search Profiles
```bash
insighta profiles search "young males from nigeria"
insighta profiles search "adults above 30"
```

### 5. Get Single Profile
```bash
insighta profiles get <profile-id>
```

### 6. Create Profile (Admin Only)
```bash
insighta profiles create --name "Harriet Tubman"
```

### 7. Export to CSV
```bash
insighta profiles export --format csv
insighta profiles export --format csv --gender male --country NG
```

### 8. Logout
```bash
insighta logout
```

## Commands

### Authentication

#### `insighta login`
Authenticate with GitHub using OAuth 2.0.

**Behavior:**
- Opens GitHub authentication page in your browser
- Saves access and refresh tokens to `~/.insighta/credentials.json`
- Auto-refreshes tokens when needed

#### `insighta logout`
Clear stored credentials and logout.

#### `insighta whoami`
Show current logged-in user and role.

### Profiles

#### `insighta profiles list [OPTIONS]`

List profiles with optional filtering and pagination.

**Options:**
- `--gender <gender>`: Filter by gender (male/female)
- `--age-group <group>`: Filter by age group (child/teenager/adult/senior)
- `--country <id>`: Filter by country code (e.g., NG, US)
- `--min-age <age>`: Minimum age
- `--max-age <age>`: Maximum age
- `--sort-by <field>`: Sort by field (age, created_at, gender_probability) - default: created_at
- `--order <order>`: Sort order (asc/desc) - default: desc
- `--page <page>`: Page number - default: 1
- `--limit <limit>`: Items per page - default: 10

**Examples:**
```bash
insighta profiles list
insighta profiles list --gender male
insighta profiles list --country NG --age-group adult
insighta profiles list --min-age 25 --max-age 40
insighta profiles list --sort-by age --order desc --page 2 --limit 20
```

#### `insighta profiles get <id>`

Get a single profile by ID.

**Example:**
```bash
insighta profiles get uuid-here
```

#### `insighta profiles search <query>`

Search profiles using natural language.

**Supports:**
- Gender: "male", "female", "man", "woman", "boy", "girl", etc.
- Age groups: "child", "teenager", "adult", "senior", "young"
- Age ranges: "above 30", "under 25", "between 20 and 40"
- Countries: "from Nigeria", "in United States"

**Examples:**
```bash
insighta profiles search "young males from nigeria"
insighta profiles search "adults above 30"
insighta profiles search "female teenagers"
insighta profiles search "seniors from US"
```

**Options:**
- `--page <page>`: Page number - default: 1
- `--limit <limit>`: Items per page - default: 10

#### `insighta profiles create --name "<name>"`

Create a new profile. **Admin only.**

**Example:**
```bash
insighta profiles create --name "Harriet Tubman"
```

#### `insighta profiles export [OPTIONS]`

Export profiles to CSV file in current directory.

**Options:**
- `--format <format>`: Export format - currently only CSV - default: csv
- `--gender <gender>`: Filter by gender
- `--age-group <group>`: Filter by age group
- `--country <id>`: Filter by country code
- `--min-age <age>`: Minimum age
- `--max-age <age>`: Maximum age

**Examples:**
```bash
insighta profiles export --format csv
insighta profiles export --format csv --gender male --country NG
insighta profiles export --format csv --min-age 20 --max-age 40
```

**Output:**
Saves file to current directory as `profiles_<timestamp>.csv`

## Token Management

### Automatic Token Refresh

The CLI automatically handles token lifecycle:

1. **Access Token** (3-minute expiry)
   - Used for API requests
   - Automatically refreshed when expired

2. **Refresh Token** (5-minute expiry)
   - Stored securely at `~/.insighta/credentials.json`
   - Single-use (invalidated after refresh)
   - Prompts re-login if expired

### Credential Storage

Credentials stored at `~/.insighta/credentials.json`:
```json
{
  "access_token": "jwt_token",
  "refresh_token": "opaque_token",
  "user": {
    "id": "uuid",
    "username": "github_username",
    "email": "user@example.com",
    "role": "analyst"
  },
  "access_token_expires_at": "2024-04-28T10:15:00Z",
  "refresh_token_expires_at": "2024-04-28T10:20:00Z"
}
```

**Permissions:** `600` (owner read/write only)

## Configuration

### API URL

Set custom backend URL:
```bash
export INSIGHTA_API_URL=https://api.yourdomain.com
insighta profiles list
```

Default: `http://localhost:8000`

## Error Handling

The CLI provides clear error messages:

```bash
# Not authenticated
$ insighta profiles list
✗ Error: Not logged in. Run "insighta login" first.

# Token expired
$ insighta profiles list
Access token expired, refreshing...
✓ Fetching profiles...

# Rate limited
$ insighta profiles list
✗ Error: Rate limit exceeded

# Admin-only operation as analyst
$ insighta profiles create --name "Test"
✗ Error: Only admins can create profiles
```

## Output Format

### Table Display

Profiles displayed in formatted table:
```
┌────────────┬─────────────┬────────┬──────────┬─────┬──────────┬─────────┬──────────────┬──────────┐
│ ID         │ Name        │ Gender │ Gender % │ Age │ Age      │ Country │ Country      │ Country  │
│            │             │        │          │     │ Group    │         │ Name         │ %        │
├────────────┼─────────────┼────────┼──────────┼─────┼──────────┼─────────┼──────────────┼──────────┤
│ uuid-123   │ John Doe    │ male   │ 95.0%    │ 28  │ adult    │ US      │ United       │ 89.0%    │
│            │             │        │          │     │          │         │ States       │          │
└────────────┴─────────────┴────────┴──────────┴─────┴──────────┴─────────┴──────────────┴──────────┘

Total: 2026 | Page: 1/203
```

### Loading States

Visual feedback during operations:
```
⠙ Fetching profiles...
✓ Fetching profiles...
```

## Development

### Setup
```bash
git clone <repo-url>
cd cli
npm install
```

### Run Locally
```bash
node bin/insighta.js login
node bin/insighta.js profiles list
```

### Lint
```bash
npm run lint
```

## Troubleshooting

### "Not logged in"
Run `insighta login` to authenticate.

### "Token refresh failed"
Run `insighta login` again to re-authenticate.

### API connection errors
Check that the backend is running at the configured URL:
```bash
curl http://localhost:8000/health
```

### Credentials file corrupted
Delete and re-login:
```bash
rm ~/.insighta/credentials.json
insighta login
```

## Architecture

The CLI is structured as follows:

```
insighta-cli/
├── bin/
│   └── insighta.js          # Global entry point
├── src/
│   ├── index.js             # Command parsing
│   ├── commands/            # Command implementations
│   │   ├── login.js
│   │   ├── logout.js
│   │   ├── whoami.js
│   │   └── profiles.js
│   ├── services/            # Core services
│   │   ├── api.js           # API client
│   │   ├── oauth.js         # OAuth handling
│   │   └── credentials.js   # Credential management
│   └── utils/               # Utilities
│       └── format.js        # Output formatting
└── package.json
```

## License

Proprietary - Insighta Labs
