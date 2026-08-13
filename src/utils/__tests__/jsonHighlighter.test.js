import assert from 'node:assert/strict';
import { highlightJson } from '../jsonHighlighter.js';

console.log('=== RUNNING JSON HIGHLIGHTER TESTS ===');

// Test 1: Default highlightJson formats valid JSON string (for ResponseViewer)
console.log('\n[1] Testing default highlightJson (reformatting)...');
const minified = '{"a":1,"b":2}';
const formattedOutput = highlightJson(minified);
assert.ok(formattedOutput.includes('\n'), 'Default highlightJson should reformat single-line JSON to multi-line');

// Test 2: highlightJson with raw=true preserves exact raw string format (for BodyEditor backdrop)
console.log('\n[2] Testing highlightJson with raw=true (preserving raw input)...');
const rawOutput = highlightJson(minified, true);
assert.equal(rawOutput.includes('\n'), false, 'highlightJson with raw=true MUST NOT reformat or add newlines to raw single-line JSON');
assert.ok(rawOutput.includes('<span class="json-key">"a"</span>'), 'Should highlight keys');
assert.ok(rawOutput.includes('<span class="json-number">1</span>'), 'Should highlight numbers');

// Test 3: Raw JSON with custom indentation and spaces is preserved byte-for-byte
console.log('\n[3] Testing highlightJson with raw=true preserves custom spacing...');
const customSpacing = '{\n    "custom_key"  :  "val"\n}';
const customRawOutput = highlightJson(customSpacing, true);
console.log('OUTPUT:', JSON.stringify(customRawOutput));
assert.ok(customRawOutput.includes('    <span class="json-key">"custom_key"</span>'), 'Should preserve 4-space indent');

console.log('\n✅ JSON HIGHLIGHTER TESTS PASSED!');
