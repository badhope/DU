import { runEvalSuite } from './evals.ts'

async function main() {
  const results = await runEvalSuite()
  for (const item of results) {
    console.log(`${item.ok ? '✓' : '✗'} ${item.name} (${item.durationMs}ms) · ${item.detail}`)
  }
  const passed = results.filter((item) => item.ok).length
  console.log(`\n[agent-eval] ${passed}/${results.length} 通过`)
  if (passed !== results.length) process.exitCode = 1
}

await main()