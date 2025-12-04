import { test, expect } from '@playwright/test'

// This test exercises the minimal happy-path UX without assuming real API keys or Claude CLI.
// It tolerates either a fast error (missing API key) or a successful run if the environment is configured.

test('chat-based run flow: submit prompt → thinking banner → completion or failure', async ({ page }) => {
  await page.goto('/')

  // Ensure the chat input is visible
  const textarea = page.getByPlaceholder('Ask your agent or type a task...')
  await expect(textarea).toBeVisible()

  // Type a short prompt and send
  await textarea.fill('Test prompt from E2E')
  await page.getByRole('button', { name: 'Send' }).click()

  // Expect thinking banner or running tool text shortly after
  const thinking = page.getByText('Claude is thinking…')
  const runningTool = page.getByText('Running tool:')
  await Promise.race([
    thinking.waitFor({ state: 'visible', timeout: 10000 }),
    runningTool.waitFor({ state: 'visible', timeout: 10000 }),
  ])

  // Chat input should disable during run, then re-enable after Stop (or completion)
  await expect(textarea).toBeDisabled()

  // Try to stop the run to avoid long waits when backend is unreachable
  const stopBtn = page.getByRole('button', { name: 'Stop' })
  await Promise.race([
    stopBtn.waitFor({ state: 'visible', timeout: 5000 }),
    page.waitForTimeout(2000),
  ])
  if (await stopBtn.isVisible()) {
    await stopBtn.click()
  }

  await expect(textarea).toBeEnabled({ timeout: 10000 })
})

