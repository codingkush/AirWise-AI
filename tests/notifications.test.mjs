import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAirwiseNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../src/data/notifications.js'

describe('notifications unread/read state logic', () => {
  const highAqiInput = {
    air: { city: 'New Delhi', aqi: 184 },
    status: { label: 'Unhealthy', tone: 'unhealthy', advice: 'Limit outdoor exertion.' },
    cpcb: { available: false, errorCode: 'NETWORK_ERROR' },
    cpcbLoading: false,
    completedActionCount: 1,
    totalActionsCount: 3,
    language: 'en',
  }

  it('generates multiple unread notifications initially and keeps unrelated items unread when one is read', () => {
    const initial = buildAirwiseNotifications({ ...highAqiInput, readIds: [] })
    assert.equal(initial.length, 3)
    assert.equal(initial.filter((n) => !n.read).length, 3)

    // Reading only the first notification must leave the remaining 2 unread
    const afterFirstRead = markNotificationAsRead([], initial[0].id)
    const updated = buildAirwiseNotifications({ ...highAqiInput, readIds: afterFirstRead })
    assert.equal(updated[0].read, true)
    assert.equal(updated[1].read, false)
    assert.equal(updated[2].read, false)
    assert.equal(updated.filter((n) => !n.read).length, 2)
  })

  it('removes unread count only when all notifications are read', () => {
    const initial = buildAirwiseNotifications({ ...highAqiInput, readIds: [] })
    const allReadIds = markAllNotificationsAsRead([], initial)
    const afterAllRead = buildAirwiseNotifications({ ...highAqiInput, readIds: allReadIds })
    assert.equal(afterAllRead.every((n) => n.read), true)
    assert.equal(afterAllRead.filter((n) => !n.read).length, 0)
  })

  it('restores unread indicator when a new notification arrives (city or severity change)', () => {
    const initial = buildAirwiseNotifications({ ...highAqiInput, readIds: [] })
    const allReadIds = markAllNotificationsAsRead([], initial)

    // Switching to another city or severity produces new unread notifications
    const nextCity = buildAirwiseNotifications({
      ...highAqiInput,
      air: { city: 'Mumbai', aqi: 132 },
      status: { label: 'Sensitive', tone: 'sensitive', advice: 'Sensitive groups should reduce exposure.' },
      readIds: allReadIds,
    })
    assert.ok(nextCity.filter((n) => !n.read).length > 0)
  })
})
