/**
 * Rate Limit Test Script
 *
 * Tests that rate limiting works correctly by making multiple requests
 */

const API_URL = 'http://localhost:3001';

// Sample base64 image (1x1 transparent PNG)
const SAMPLE_IMAGE =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

interface TestResult {
  requestNum: number;
  status: number;
  success: boolean;
  error?: string;
  remaining?: number;
  resetAt?: string;
}

const makeRequest = async (sessionId: string): Promise<TestResult> => {
  try {
    const response = await fetch(`${API_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': sessionId,
      },
      body: JSON.stringify({
        base64Image: SAMPLE_IMAGE,
        mimeType: 'image/png',
        prompt: 'Test prompt',
      }),
    });

    const data = await response.json();
    const remaining = response.headers.get('x-session-ratelimit-remaining');
    const resetAt = response.headers.get('x-ratelimit-reset');

    return {
      requestNum: 0,
      status: response.status,
      success: response.ok,
      error: data.error?.message,
      remaining: remaining ? parseInt(remaining) : undefined,
      resetAt: resetAt || undefined,
    };
  } catch (error) {
    return {
      requestNum: 0,
      status: 0,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

const runTest = async () => {
  console.log('🧪 Rate Limit Test\n');
  console.log('Testing session rate limit (3 requests/hour)...\n');

  const sessionId = `test-session-${Date.now()}`;
  const results: TestResult[] = [];

  // Make 5 requests (should allow 3, block 2)
  for (let i = 1; i <= 5; i++) {
    console.log(`Request ${i}...`);
    const result = await makeRequest(sessionId);
    result.requestNum = i;
    results.push(result);

    console.log(
      `  Status: ${result.status} ${result.success ? '✅' : '❌'}`
    );
    console.log(`  Remaining: ${result.remaining ?? 'N/A'}`);
    if (result.error) {
      console.log(`  Error: ${result.error}`);
    }
    console.log('');

    // Small delay between requests
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Analysis
  console.log('\n📊 Test Results:\n');
  const allowed = results.filter((r) => r.success).length;
  const blocked = results.filter((r) => r.status === 429).length;

  console.log(`Total Requests: ${results.length}`);
  console.log(`Allowed: ${allowed} ✅`);
  console.log(`Blocked: ${blocked} ❌`);
  console.log('');

  // Count requests that hit rate limit vs other errors
  const rateLimited = results.filter((r) => r.status === 429).length;
  const processed = results.filter((r) => r.status !== 429).length;

  // Verify expected behavior
  // We expect: 3 processed (even if they error), 2 rate limited
  if (processed === 3 && rateLimited === 2) {
    console.log('✅ PASS: Rate limiting working correctly!');
    console.log('   - First 3 requests processed (not rate limited)');
    console.log('   - Next 2 requests blocked with 429');
    console.log('');
    console.log('Note: Some requests may have failed due to invalid test data,');
    console.log('but they were NOT blocked by rate limiting - this is expected.');
    process.exit(0);
  } else {
    console.log('❌ FAIL: Rate limiting not working as expected');
    console.log(`   Expected: 3 processed, 2 rate limited`);
    console.log(`   Got: ${processed} processed, ${rateLimited} rate limited`);
    process.exit(1);
  }
};

// Check if server is running
const checkServer = async () => {
  try {
    const response = await fetch(`${API_URL}/api/health`);
    if (response.ok) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

// Main
(async () => {
  console.log('Checking if server is running...');
  const serverRunning = await checkServer();

  if (!serverRunning) {
    console.error('❌ Server is not running on', API_URL);
    console.error('   Start the server with: npm run server');
    process.exit(1);
  }

  console.log('✅ Server is running\n');
  await runTest();
})();
