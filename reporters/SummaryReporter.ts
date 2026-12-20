import { Reporter, TestCase, TestResult, FullResult } from '@playwright/test/reporter';
import fs from 'fs';
import path from 'path';

// This summary is public in the CI, so a key never gets into it
function hideKeys(text: string): string {
  return text.replace(/\b(sk|rk)_(test|live)_\w+/g, '$1_$2_***');
}

/**
 * SummaryReporter: generates a clean test-results/summary.md after each run.
 * Shows pass/fail counts, duration, and lists all failed tests with their errors.
 */
export default class SummaryReporter implements Reporter {
  private passed = 0;
  private failed = 0;
  private skipped = 0;
  private failures: { title: string; error: string }[] = [];
  private startTime = Date.now();

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === 'passed') this.passed++;
    else if (result.status === 'failed' || result.status === 'timedOut') {
      this.failed++;
      this.failures.push({
        title: test.titlePath().join(' › '),
        error: hideKeys(result.error?.message?.split('\n')[0] ?? 'Unknown error'),
      });
    } else if (result.status === 'skipped') this.skipped++;
  }

  onEnd(result: FullResult) {
    const duration = ((Date.now() - this.startTime) / 1000).toFixed(1);
    const total = this.passed + this.failed + this.skipped;
    const status = result.status === 'passed' && total > 0 ? '✅ PASSED' : '❌ FAILED';

    const lines = [
      `# Test Run Summary`,
      ``,
      `**Status:** ${status}`,
      `**Duration:** ${duration}s`,
      `**Total:** ${total} | ✅ ${this.passed} passed | ❌ ${this.failed} failed | ⏭ ${this.skipped} skipped`,
      `**Date:** ${new Date().toISOString()}`,
      ``,
    ];

    if (this.failures.length > 0) {
      lines.push(`## Failed Tests`);
      lines.push(``);
      this.failures.forEach(f => {
        lines.push(`### ❌ ${f.title}`);
        lines.push(`\`\`\``);
        lines.push(f.error);
        lines.push(`\`\`\``);
        lines.push(``);
      });
    }

    const outputDir = 'test-results';
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'summary.md'), lines.join('\n'));

    console.log(`\n📊 Summary saved → test-results/summary.md`);
    console.log(`   ${status} — ${this.passed}/${total} tests passed in ${duration}s`);
  }
}
