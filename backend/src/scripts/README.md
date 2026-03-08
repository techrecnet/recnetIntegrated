# Admin Creation Scripts

## Create Admin User

This directory contains scripts to create a dummy admin user for development and testing purposes.

### Two Versions Available

#### 1. Interactive Version (`create-admin.ts`)
Prompts for password reset if admin already exists.

```bash
npm run create-admin
```

#### 2. Simple Non-Interactive Version (`create-admin-simple.ts`)
Better for CI/CD pipelines and automated setups.

```bash
npm run create-admin:simple
```

### Default Admin Credentials

**Email:** `admin@recnet.com`  
**Password:** `Admin@123`  
**Role:** `admin`

⚠️ **Important:** Change the password after first login in production!

### Environment Variables

You can customize admin credentials using environment variables (for simple version):

```bash
ADMIN_EMAIL=custom@example.com
ADMIN_PASSWORD=CustomPass123
ADMIN_FIRST_NAME=Custom
ADMIN_LAST_NAME=Admin
ADMIN_PHONE=+91-1234567890
npm run create-admin:simple
```

To force update an existing admin:
```bash
FORCE_UPDATE=true npm run create-admin:simple
```

### Features

- ✅ Automatically checks if admin already exists
- ✅ Offers password reset (interactive version)
- ✅ Force update option (simple version)
- ✅ Creates admin with proper role and permissions
- ✅ Hashes password securely using bcrypt
- ✅ Environment variable support

### Usage Examples

#### Create new admin:
```bash
npm run create-admin:simple
```

#### Create with custom credentials:
```bash
ADMIN_EMAIL=boss@company.com ADMIN_PASSWORD=SecurePass123 npm run create-admin:simple
```

#### Update existing admin password:
```bash
FORCE_UPDATE=true ADMIN_PASSWORD=NewPassword123 npm run create-admin:simple
```

### Customization

To permanently change admin credentials, edit the constants in the respective script files:

**For interactive version** (`create-admin.ts`):
```typescript
const ADMIN_DATA: AdminData = {
  email: 'your-admin@example.com',
  password: 'YourPassword123',
  firstName: 'Your',
  lastName: 'Name',
  phone: '+91-1234567890',
};
```

**For simple version** (`create-admin-simple.ts`):
```typescript
const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_EMAIL || 'admin@recnet.com',
  password: process.env.ADMIN_PASSWORD || 'Admin@123',
  firstName: process.env.ADMIN_FIRST_NAME || 'Super',
  lastName: process.env.ADMIN_LAST_NAME || 'Admin',
  phone: process.env.ADMIN_PHONE || '+91-9999999999',
};
```

### Troubleshooting

If the script fails:
1. ✅ Ensure MongoDB is running
2. ✅ Check your `.env` file has correct database credentials
3. ✅ Make sure you're in the `backend` directory when running the script
4. ✅ Verify you have proper network access to the database
5. ✅ Check console logs for specific error messages

### Integration with CI/CD

For automated deployments:

```yaml
# Example GitLab CI/GitHub Actions
- name: Create Admin User
  run: |
    ADMIN_EMAIL=${{ secrets.ADMIN_EMAIL }} \
    ADMIN_PASSWORD=${{ secrets.ADMIN_PASSWORD }} \
    npm run create-admin:simple
```
