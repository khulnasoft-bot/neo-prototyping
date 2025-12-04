import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OutputPanel } from '../../components/output-panel'

function tsNow() {
  return new Date().toISOString()
}

describe('OutputPanel - typed routing', () => {
  it('renders assistant text, tool_use, tool_result, system init, and result messages', () => {
    const messages = [
      {
        type: 'assistant',
        message: {
          content: [
            { type: 'text', text: 'Hello from assistant' },
            { type: 'tool_use', id: 'tool-1', name: 'Read', input: { path: '/tmp/file.txt' } },
          ],
        },
        timestamp: tsNow(),
      },
      {
        type: 'user',
        message: {
          content: [
            { type: 'tool_result', tool_use_id: 'tool-1', content: 'read complete', is_error: false },
          ],
        },
        timestamp: tsNow(),
      },
      {
        type: 'system',
        subtype: 'init',
        session_id: 'abcdef12',
        model: 'claude-3-5',
        tools: ['Read', 'Write'],
        timestamp: tsNow(),
      },
      {
        type: 'result',
        result: 'All done',
        duration_ms: 1200,
        num_turns: 3,
        timestamp: tsNow(),
      },
    ]

    render(
      <OutputPanel
        messages={messages as any}
        output={''}
        isRunning={false}
        executionStatus="ready"
        startTime={null}
        runId={null}
      />
    )

    // Assistant text
    expect(screen.getByText('ASSISTANT')).toBeInTheDocument()
    expect(screen.getByText('Hello from assistant')).toBeInTheDocument()

    // Tool use card
    expect(screen.getByText('TOOL USE')).toBeInTheDocument()
    expect(screen.getByText('Read')).toBeInTheDocument()

    // Tool result card
    expect(screen.getByText(/TOOL RESULT/)).toBeInTheDocument()

    // System init card
    expect(screen.getByText(/SYSTEM • init/)).toBeInTheDocument()

    // Result card and content
    expect(screen.getByText('RESULT')).toBeInTheDocument()
    expect(screen.getByText('All done')).toBeInTheDocument()
  })

  it('renders user text messages as USER cards (one item)', () => {
    const messages = [
      {
        type: 'user',
        message: { content: [{ type: 'text', text: 'My prompt' }] },
        timestamp: tsNow(),
      },
    ]

    render(
      <OutputPanel
        messages={messages as any}
        output={''}
        isRunning={false}
        executionStatus="ready"
        startTime={null}
        runId={null}
      />
    )

    expect(screen.getByText('USER')).toBeInTheDocument()
    expect(screen.getByText('My prompt')).toBeInTheDocument()
  })

  it('renders multiple user text items as separate USER cards', () => {
    const messages = [
      {
        type: 'user',
        message: { content: [
          { type: 'text', text: 'Part 1' },
          { type: 'text', text: 'Part 2' },
        ]},
        timestamp: tsNow(),
      },
    ]

    render(
      <OutputPanel
        messages={messages as any}
        output={''}
        isRunning={false}
        executionStatus="ready"
        startTime={null}
        runId={null}
      />
    )

    const userHeaders = screen.getAllByText('USER')
    expect(userHeaders.length).toBe(2)
    expect(screen.getByText('Part 1')).toBeInTheDocument()
    expect(screen.getByText('Part 2')).toBeInTheDocument()
  })
})

describe('OutputPanel - chat input enable/disable and view toggle', () => {
  it('disables chat input while running/streaming and enables after', () => {
    const { rerender } = render(
      <OutputPanel
        messages={[]}
        output={''}
        isRunning={true}
        executionStatus="executing"
        startTime={new Date()}
        runId={null}
        streamingState={{ isStreaming: true }}
      />
    )

    const textarea = screen.getByPlaceholderText('Ask your agent or type a task...') as HTMLTextAreaElement
    expect(textarea).toBeDisabled()
    // While busy, a Stop button is shown instead of Send
    const stopBtn = screen.getByRole('button', { name: /Stop/i })
    expect(stopBtn).toBeInTheDocument()

    rerender(
      <OutputPanel
        messages={[]}
        output={''}
        isRunning={false}
        executionStatus="ready"
        startTime={null}
        runId={null}
        streamingState={{ isStreaming: false }}
      />
    )

    expect(screen.getByPlaceholderText('Ask your agent or type a task...')).toBeEnabled()
    // Send remains disabled until there is input
    expect(screen.getByRole('button', { name: /Send/i })).toBeDisabled()
  })

  it('toggles between Formatted and Raw views', async () => {
    const messages = [
      {
        type: 'assistant',
        message: { content: [{ type: 'text', text: 'Hello from assistant' }] },
        timestamp: tsNow(),
      },
    ]

    render(
      <OutputPanel
        messages={messages as any}
        output={''}
        isRunning={false}
        executionStatus="ready"
        startTime={null}
        runId={null}
      />
    )

    // Initially formatted (typed components)
    expect(screen.getByText('ASSISTANT')).toBeInTheDocument()

    // Switch to Raw
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Raw/i }))
    expect(await screen.findAllByText('RAW MESSAGE')).toHaveLength(1)

    // Back to Formatted
    await user.click(screen.getByRole('button', { name: /Formatted/i }))
    expect(await screen.findByText('ASSISTANT')).toBeInTheDocument()
  })
})

