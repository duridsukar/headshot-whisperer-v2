# Git Branching Strategy

## Overview

This project uses a modified Git Flow strategy for organized development and deployment.

```
main (production)
  └── stable, tested code ready for deployment
  └── tagged with version numbers (v1.0.0)
  └── only receives merges from release branches

develop (staging)
  └── integration branch for features
  └── always deployable
  └── receives merges from feature branches

feature/* (feature branches)
  └── feature/email-validation
  └── feature/rate-limiting-upgrade
  └── branched from: develop
  └── merged back to: develop (via PR)

bugfix/* (bugfix branches)
  └── bugfix/cors-headers
  └── bugfix/rate-limit-bypass
  └── branched from: develop
  └── merged back to: develop (via PR)

hotfix/* (emergency fixes)
  └── hotfix/api-crash
  └── branched from: main
  └── merged to: main AND develop
```

---

## Branch Protection Rules

### main
- Require pull request reviews (minimum 1)
- Dismiss stale pull requests
- Include administrators in restrictions
- Require status checks to pass
- Require branches to be up to date before merging
- No force pushes allowed
- No deletions allowed

### develop
- Require pull request reviews (minimum 1)
- Require status checks to pass
- Require branches to be up to date before merging
- No force pushes allowed

---

## Workflow

### Creating a Feature Branch

```bash
# Update develop branch
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/your-feature-name

# Make changes and commit
git add .
git commit -m "feat: description of feature"

# Push branch
git push -u origin feature/your-feature-name
```

### Opening a Pull Request

1. Go to GitHub repository
2. Click "New Pull Request"
3. Set:
   - **Base:** develop
   - **Compare:** feature/your-feature-name
4. Fill in template:
   ```markdown
   ## Description
   Brief description of changes

   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change

   ## Testing
   - [ ] Tested locally
   - [ ] No console errors
   - [ ] Rate limiting verified

   ## Checklist
   - [ ] No sensitive data committed
   - [ ] Code follows project style
   - [ ] Self-review completed
   ```
5. Submit PR and wait for review

### Merging to Develop

```bash
# After PR approval and status checks pass
git checkout develop
git pull origin develop
git merge feature/your-feature-name
git push origin develop

# Delete feature branch
git branch -d feature/your-feature-name
git push origin --delete feature/your-feature-name
```

### Creating Release

```bash
# Create release branch from develop
git checkout -b release/v1.0.0 develop

# Update version in package.json
# Update CHANGELOG.md
git add package.json CHANGELOG.md
git commit -m "chore: bump version to v1.0.0"

# Create PR to main
git push -u origin release/v1.0.0

# After approval, merge to main
git checkout main
git pull origin main
git merge --no-ff release/v1.0.0
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin main
git push origin v1.0.0

# Also merge back to develop
git checkout develop
git pull origin develop
git merge --no-ff release/v1.0.0
git push origin develop

# Delete release branch
git branch -d release/v1.0.0
git push origin --delete release/v1.0.0
```

### Hotfix Process (Emergency)

```bash
# Create hotfix from main
git checkout -b hotfix/fix-description main

# Make critical fix
git commit -m "fix: critical issue fixed"

# Merge to main
git checkout main
git merge --no-ff hotfix/fix-description
git tag -a v1.0.1 -m "Hotfix version 1.0.1"
git push origin main
git push origin v1.0.1

# Also merge to develop
git checkout develop
git merge --no-ff hotfix/fix-description
git push origin develop

# Delete hotfix branch
git branch -d hotfix/fix-description
git push origin --delete hotfix/fix-description
```

---

## Commit Message Convention

### Format
```
<type>: <subject>

<body>

<footer>
```

### Type
- `feat:` A new feature
- `fix:` A bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, semicolons, etc)
- `refactor:` Code refactoring
- `perf:` Performance improvements
- `test:` Adding tests
- `chore:` Build config, dependencies, etc

### Subject
- Use imperative mood ("add feature" not "added feature")
- Don't capitalize first letter
- No period at the end
- Maximum 50 characters

### Body
- Explain what and why, not how
- Wrap at 72 characters
- Separate from subject with blank line

### Examples

Good:
```
feat: add email validation for whitelist

Validate email format before accepting submissions.
Prevents invalid entries in waitlist. Uses regex
pattern matching for common email formats.

Closes #123
```

Bad:
```
fixed stuff

Added email validation.
```

---

## Current Status

**Main Branch:**
```
Commit: 3ed8584
Message: MVP Ready: Headshot Whisperer - Backend API with Rate Limiting & Email Collection
Status: Ready for develop branch creation
```

**Next Steps:**
1. Push to GitHub (requires authentication)
2. Create `develop` branch
3. Configure branch protection rules
4. Start feature development

---

## Useful Commands

```bash
# List all branches
git branch -a

# Delete local branch
git branch -d branch-name

# Delete remote branch
git push origin --delete branch-name

# Rename current branch
git branch -m new-name

# Show branch history
git log --graph --oneline --all

# Checkout previous branch
git checkout -

# Stash uncommitted changes
git stash

# Apply stashed changes
git stash pop

# Rebase branch on develop
git rebase develop

# Squash commits before merge
git rebase -i HEAD~3
```

---

**Document Version:** 1.0
**Last Updated:** November 16, 2025
