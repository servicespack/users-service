import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { logger } from '../../config/logger'
import { HttpNotificationSender } from './http-notification-sender'

describe(HttpNotificationSender.name, () => {
  const baseUrl = 'http://localhost:3001'

  beforeEach(() => {
    vi.spyOn(logger, 'error').mockImplementation(() => logger)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should successfully post email to notifications-service', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl })

    await sender.sendEmail({
      to: 'john@example.com',
      subject: 'Welcome',
      content: 'Hello World',
    })

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/emails', expect.objectContaining({
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'no-reply@servicespack.com',
        to: 'john@example.com',
        subject: 'Welcome',
        content: 'Hello World',
      }),
    }))
  })

  it('should use input from when provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, defaultFrom: 'default@example.com' })

    await sender.sendEmail({
      from: 'custom@example.com',
      to: 'john@example.com',
      subject: 'Custom',
      content: 'Hello',
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: JSON.stringify({
          from: 'custom@example.com',
          to: 'john@example.com',
          subject: 'Custom',
          content: 'Hello',
        }),
      }),
    )
  })

  it('should include templateCode and variables in body when provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl })

    await sender.sendEmail({
      to: 'john@example.com',
      subject: 'Welcome',
      content: 'Hello',
      templateCode: 'verify-email',
      variables: { name: 'John', url: 'http://example.com' },
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: JSON.stringify({
          from: 'no-reply@servicespack.com',
          to: 'john@example.com',
          subject: 'Welcome',
          content: 'Hello',
          templateCode: 'verify-email',
          variables: { name: 'John', url: 'http://example.com' },
        }),
      }),
    )
  })

  it('should strip trailing slash from baseUrl', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl: 'http://localhost:3001/' })
    await sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' })

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/emails', expect.any(Object))
  })

  it('should throw error when suppressErrors is false and response is not ok (4xx)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Fail',
        content: 'Fail',
      }),
    ).rejects.toThrow('Failed to send email notification: Bad Request')

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ status: 400, statusText: 'Bad Request' }),
      'Notifications API responded with error',
    )
  })

  it('should suppress error when suppressErrors is true and response is not ok', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Error',
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, suppressErrors: true })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Fail',
        content: 'Fail',
      }),
    ).resolves.toBeUndefined()

    expect(logger.error).toHaveBeenCalled()
  })

  it('should throw error when suppressErrors is false and network error occurs', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Fail',
        content: 'Fail',
      }),
    ).rejects.toThrow('Network error')

    expect(logger.error).toHaveBeenCalled()
  })

  it('should suppress error when suppressErrors is true and network error occurs', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, suppressErrors: true })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Fail',
        content: 'Fail',
      }),
    ).resolves.toBeUndefined()

    expect(logger.error).toHaveBeenCalled()
  })

  it('should retry on 5xx server error and succeed eventually', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
      })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 2, retryDelay: 10, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Retry',
        content: 'Content',
      }),
    ).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('should retry on network error and succeed eventually', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('Temporary network glitch'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
      })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 2, retryDelay: 10, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Retry',
        content: 'Content',
      }),
    ).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('should exhaust all retries on persistent 5xx errors and log error', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Server Error',
      })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 2, retryDelay: 10, suppressErrors: true })

    await sender.sendEmail({
      to: 'john@example.com',
      subject: 'Retry',
      content: 'Content',
    })

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ status: 500, statusText: 'Server Error' }),
      'Notifications API responded with error',
    )
  })

  it('should throw last error after exhausting retries when suppressErrors is false', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValue(new Error('Persistent network error'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 1, retryDelay: 10, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Fail',
        content: 'Fail',
      }),
    ).rejects.toThrow('Persistent network error')

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(logger.error).toHaveBeenCalled()
  })

  it('should not retry on 4xx errors', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValue({
        ok: false,
        status: 422,
        statusText: 'Unprocessable Entity',
      })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 3, retryDelay: 10, suppressErrors: true })

    await sender.sendEmail({
      to: 'john@example.com',
      subject: 'Fail',
      content: 'Fail',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('should exhaust all retries on persistent network errors and log error', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValue(new Error('Network down'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 2, retryDelay: 10, suppressErrors: true })

    await sender.sendEmail({
      to: 'john@example.com',
      subject: 'Fail',
      content: 'Fail',
    })

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.any(Error) }),
      'Failed to communicate with notifications-service',
    )
  })

  it('should timeout and abort request when request exceeds timeout', async () => {
    const fetchMock = vi.fn().mockImplementation(async (_url, options) => {
      return new Promise((resolve, reject) => {
        const signal = options?.signal
        if (signal) {
          signal.addEventListener('abort', () => {
            reject(new Error('aborted'))
          })
        }
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, timeout: 50, retries: 0, suppressErrors: false })

    await expect(
      sender.sendEmail({
        to: 'john@example.com',
        subject: 'Timeout',
        content: 'Content',
      }),
    ).rejects.toThrow()

    expect(logger.error).toHaveBeenCalled()
  })

  it('should default suppressErrors to undefined (suppressed) and not throw on error', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Server Error',
    })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl })

    await expect(
      sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' }),
    ).resolves.toBeUndefined()
  })

  it('should not throw after exhausting retries when suppressErrors is not explicitly false', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network down'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 1, retryDelay: 10 })

    await expect(
      sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' }),
    ).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('should throw after exhausting retries when suppressErrors is explicitly false', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network down'))
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 1, retryDelay: 10, suppressErrors: false })

    await expect(
      sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' }),
    ).rejects.toThrow('Network down')

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('should use retryDelay of 0 when explicitly set to 0', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('First error'))
      .mockResolvedValueOnce({ ok: true, status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout')
    const sender = new HttpNotificationSender({ baseUrl, retries: 1, retryDelay: 0, suppressErrors: false })

    await sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    // When retryDelay is 0, setTimeout should be called with 0, not 100
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 0)

    setTimeoutSpy.mockRestore()
  })

  it('should handle exact boundary of attempt === retries', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('Error 1'))
      .mockRejectedValueOnce(new Error('Error 2'))
      .mockResolvedValueOnce({ ok: true, status: 200 })
    vi.stubGlobal('fetch', fetchMock)

    const sender = new HttpNotificationSender({ baseUrl, retries: 2, retryDelay: 10, suppressErrors: false })

    await sender.sendEmail({ to: 'a@b.com', subject: 'S', content: 'C' })

    // Should retry exactly 2 times after initial attempt (total 3 calls)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
