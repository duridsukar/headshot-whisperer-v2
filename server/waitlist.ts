import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const EMAILS_FILE = path.join(DATA_DIR, 'emails.json');

interface WaitlistEntry {
  email: string;
  name?: string;
  timestamp: string;
  source: 'post-generation' | 'pricing-page' | 'waitlist-button';
  wantsUpdates: boolean;
}

interface WaitlistData {
  emails: WaitlistEntry[];
}

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// Load emails from file
function loadEmails(): WaitlistData {
  ensureDataDir();

  if (!fs.existsSync(EMAILS_FILE)) {
    return { emails: [] };
  }

  try {
    const data = fs.readFileSync(EMAILS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error loading emails:', err);
    return { emails: [] };
  }
}

// Save emails to file
function saveEmails(data: WaitlistData) {
  ensureDataDir();

  try {
    fs.writeFileSync(EMAILS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving emails:', err);
    throw new Error('Failed to save email');
  }
}

// Check if email already exists
function emailExists(email: string): boolean {
  const data = loadEmails();
  return data.emails.some(entry => entry.email.toLowerCase() === email.toLowerCase());
}

// Add email to waitlist
export function addToWaitlist(
  email: string,
  name: string | undefined,
  source: 'post-generation' | 'pricing-page' | 'waitlist-button',
  wantsUpdates: boolean
): { success: boolean; message: string; error?: string } {
  try {
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        success: false,
        message: 'Invalid email format',
        error: 'Invalid email format',
      };
    }

    const normalizedEmail = email.toLowerCase();

    // Check for duplicates
    if (emailExists(normalizedEmail)) {
      return {
        success: true,
        message: 'Email already registered',
      };
    }

    // Load existing data
    const data = loadEmails();

    // Create new entry
    const newEntry: WaitlistEntry = {
      email: normalizedEmail,
      name: name || undefined,
      timestamp: new Date().toISOString(),
      source,
      wantsUpdates,
    };

    // Add to array
    data.emails.push(newEntry);

    // Save updated data
    saveEmails(data);

    console.log(`[Waitlist] New email added: ${normalizedEmail} (source: ${source})`);

    return {
      success: true,
      message: 'Email added to waitlist',
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('[Error] Failed to add email to waitlist:', errorMessage);

    return {
      success: false,
      message: 'Failed to add email',
      error: errorMessage,
    };
  }
}

// Get all emails (for admin)
export function getAllEmails(): WaitlistEntry[] {
  const data = loadEmails();
  return data.emails;
}

// Get statistics
export function getWaitlistStats() {
  const data = loadEmails();
  const stats = {
    total: data.emails.length,
    bySource: {
      'post-generation': 0,
      'pricing-page': 0,
      'waitlist-button': 0,
    },
    wantsUpdates: 0,
  };

  data.emails.forEach(entry => {
    stats.bySource[entry.source]++;
    if (entry.wantsUpdates) stats.wantsUpdates++;
  });

  return stats;
}
