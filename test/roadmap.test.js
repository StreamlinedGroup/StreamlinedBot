const test = require('node:test')
const assert = require('node:assert')
const { parseBoard, match } = require('../src/utility/roadmap.js')

const board = {
    lists: [
        { id: 'l1', name: 'Beta', closed: false },
        { id: 'l2', name: 'Added', closed: false },
        { id: 'l3', name: 'Information', closed: false },
        { id: 'l4', name: 'Ideas', closed: true },
    ],
    cards: [
        { id: 'c1', idList: 'l1', name: 'Bigger servers', shortUrl: 'u1', closed: false },
        { id: 'c2', idList: 'l1', name: 'Settings', shortUrl: 'u2', closed: false },
        { id: 'c3', idList: 'l2', name: 'Phone support', shortUrl: 'u3', closed: false },
        { id: 'c4', idList: 'l3', name: 'Map will be expanded', shortUrl: 'u4', closed: false },
        { id: 'c5', idList: 'l4', name: 'Weather', shortUrl: 'u5', closed: false },
        { id: 'c6', idList: 'l1', name: 'Clock', shortUrl: 'u6', closed: true },
        { id: 'c7', idList: 'l1', name: 'General improvements', shortUrl: 'u7', closed: false },
    ],
    checklists: [
        { idCard: 'c2', checkItems: [{ name: 'Colorblind mode', state: 'incomplete' }, { name: 'Keybinds', state: 'complete' }] },
    ],
}
const entries = parseBoard(board)

test('only open cards in roadmap lists are used, generic names are dropped', () => {
    assert.deepStrictEqual(entries.map(e => e.name).sort(), ['Bigger servers', 'Colorblind mode', 'Keybinds', 'Phone support', 'Settings'])
})

test('matches titles that contain every meaningful word', () => {
    assert.deepStrictEqual(match('Please make the servers bigger', entries).map(e => e.name), ['Bigger servers'])
    assert.deepStrictEqual(match('Add a colorblind mode setting', entries).map(e => e.name), ['Colorblind mode', 'Settings'])
    const [keybinds] = match('Custom keybinds', entries)
    assert.strictEqual(keybinds.done, true)
    assert.strictEqual(keybinds.card, 'Settings')
    assert.strictEqual(match('Phone support', entries)[0].done, true)
})

test('does not match partial or unrelated titles', () => {
    assert.deepStrictEqual(match('Bigger stations', entries), [])
    assert.deepStrictEqual(match('Weather effects', entries), [])
    assert.deepStrictEqual(match('Add a clock', entries), [])
    assert.deepStrictEqual(match('General improvements to the UI', entries), [])
})
