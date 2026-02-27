import { compress, decompress } from './index.js';

async function runTests() {
  console.log("Starting tests...\n");

  const tests = [
    { name: "ASCII English", data: "Hello, World!" },
    { name: "Simplified Chinese", data: "你好，世界！" },
    { name: "Chinese-English Mix", data: "Hello 你好 World 世界！" },
    { name: "Long Chinese Text", data: "静夜思\n李白\n床前明月光，疑是地上霜。\n举头望明月，低头思故乡。" },
    { name: "Emoji Emoticons", data: "中文🎉混合✨Emoji🌟测试🀄️" },
    { name: "Special Unicode", data: "日本語한국العربية🎨" },
    { name: "Empty String", data: "" },
    { name: "Single Character A", data: "A" },
    { name: "Single Chinese Character", data: "中" },
    { name: "Single Emoji Character", data: "🎉" },
    { name: "2-byte Boundary", data: "ab" },
    { name: "3-byte Boundary", data: "abc" },
    { name: "4-byte Boundary", data: "abcd" },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const compressed = compress(test.data);
      const result = await decompress(compressed);

      if (result === test.data) {
        console.log(`[✓] ${test.name}: Passed (${test.data.length} chars -> ${compressed.length} chars)`);
        passed++;
      } else {
        console.log(`[✗] ${test.name}: Failed`);
        console.log(`  Original: "${test.data}" (${Array.from(new TextEncoder().encode(test.data))})`);
        console.log(`  Result: "${result}" (${Array.from(new TextEncoder().encode(result))})`);
        failed++;
      }
    } catch (e) {
      console.log(`[✗] ${test.name}: Error - ${e.message}`);
      failed++;
    }
  }

  // Binary data test
  try {
    const binary = new Uint8Array([0x00, 0xFF, 0xAB, 0xCD, 0xEF]);
    const compressed = compress(binary);
    const decompressed = await decompress(compressed, false);
    const match = binary.every((v, i) => v === decompressed[i]);

    console.log(`[${match ? '✓' : '✗'}] Binary Data: ${match ? 'Passed' : 'Failed'}`);
    if (match) passed++; else failed++;
  } catch (e) {
    console.log(`[✗] Binary Data: Error - ${e.message}`);
    failed++;
  }

  console.log(`\n========== Test Results ==========`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Success Rate: ${(passed / (passed + failed) * 100).toFixed(1)}%`);
}

// Run tests
let startTime = Date.now();
runTests().catch(console.error).then(() => console.log(`Test execution time: ${(Date.now() - startTime) / 1000} seconds`));