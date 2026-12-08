import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateLedger, membersOnDate, parsePaise, suggestPayments, type Ledger } from '../src/features/expenses/lib/ledger.ts'

test('rupee input converts exactly to integer paise', () => {
  assert.equal(parsePaise('0.29'), 29)
  assert.equal(parsePaise('120.5'), 12050)
  assert.throws(() => parsePaise('1.001'))
  assert.throws(() => parsePaise('1e3'))
  assert.throws(() => parsePaise('1000000000.01'))
})

const members: Ledger['members'] = [
  { user_id: 'a', display_name: 'Ana', role: 'admin', joined_on: '2026-12-01', left_on: null },
  { user_id: 'b', display_name: 'Bea', role: 'member', joined_on: '2026-12-02', left_on: '2026-12-03' },
  { user_id: 'b', display_name: 'Bea', role: 'member', joined_on: '2026-12-05', left_on: null },
]

test('date eligibility respects joins, departures and gaps after rejoining', () => {
  const ids = (date: string) => membersOnDate(members, date).map((member) => member.user_id)
  assert.deepEqual(ids('2026-12-01'), ['a'])
  assert.deepEqual(ids('2026-12-02'), ['a', 'b'])
  assert.deepEqual(ids('2026-12-03'), ['a', 'b'])
  assert.deepEqual(ids('2026-12-04'), ['a'])
  assert.deepEqual(ids('2026-12-05'), ['a', 'b'])
})

test('stored historical shares and partial repayments drive balances and spending totals', () => {
  const ledger: Ledger = {
    trip: { id: 'trip', name: 'Trip' },
    stops: [],
    members: members.slice(0, 2),
    expenses: [{
      id: 'expense', trip_id: 'trip', paid_by: 'a', title: 'Lunch', notes: null, category: 'food',
      amount_paise: 101, split_method: 'equal', spent_on: '2026-12-02', stop_id: null, location_name: null,
      latitude: null, longitude: null, created_by: 'a', created_at: '', updated_at: '',
      shares: [{ user_id: 'a', share_paise: 51 }, { user_id: 'b', share_paise: 50 }],
    }],
    settlements: [{
      id: 'payment', trip_id: 'trip', from_user_id: 'b', to_user_id: 'a', amount_paise: 20,
      settled_on: '2026-12-05', note: null, created_by: 'a', created_at: '',
    }],
  }
  const result = calculateLedger(ledger)
  assert.deepEqual([...result.balances], [['a', 30], ['b', -30]])
  assert.deepEqual(suggestPayments(result.balances), [{ from: 'b', to: 'a', amount: 30 }])
  assert.equal(result.byCategory.get('food'), 101)
  assert.equal(result.byDay.get('2026-12-02'), 101)
  assert.equal(result.byMember.get('b'), 50)
})

test('settlement suggestions use the minimum when independent groups are possible', () => {
  const balances = new Map([['a', -10], ['b', -8], ['c', -4], ['d', 12], ['e', 10]])
  const suggestions = suggestPayments(balances)
  assert.equal(suggestions.length, 3)
  for (const { from, to, amount } of suggestions) {
    balances.set(from, balances.get(from)! + amount)
    balances.set(to, balances.get(to)! - amount)
  }
  assert.deepEqual([...balances.values()], [0, 0, 0, 0, 0])
})
