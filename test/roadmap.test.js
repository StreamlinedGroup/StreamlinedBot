const test = require('node:test')
const assert = require('node:assert')
const { parseBoard, match } = require('../src/utility/roadmap.js')

const board = {
    lists: [
        { id: 'l1', name: 'Beta', closed: false },
        { id: 'l2', name: 'Added', closed: false },
        { id: 'l3', name: 'Information', closed: false },
        { id: 'l4', name: 'Ideas', closed: true },
        { id: 'l5', name: 'Vehicles', closed: false },
    ],
    cards: [
        { id: 'c1', idList: 'l1', name: 'Bigger servers', shortUrl: 'u1', closed: false },
        { id: 'c2', idList: 'l1', name: 'Settings', shortUrl: 'u2', closed: false },
        { id: 'c3', idList: 'l2', name: 'Phone support', shortUrl: 'u3', closed: false },
        { id: 'c4', idList: 'l3', name: 'Map will be expanded', shortUrl: 'u4', closed: false },
        { id: 'c5', idList: 'l4', name: 'Weather', shortUrl: 'u5', closed: false },
        { id: 'c6', idList: 'l1', name: 'Clock', shortUrl: 'u6', closed: true },
        { id: 'c7', idList: 'l1', name: 'General improvements', shortUrl: 'u7', closed: false },
        { id: 'c8', idList: 'l5', name: 'Locomotives', shortUrl: 'u8', closed: false },
    ],
    checklists: [
        { idCard: 'c2', checkItems: [{ name: 'Colorblind mode', state: 'incomplete' }, { name: 'Keybinds', state: 'complete' }] },
        { idCard: 'c8', checkItems: [
            { name: 'NS 3300 - J15 sounds', state: 'complete' },
            { name: 'BR 50 (NS 4901-4906)', state: 'incomplete' },
            { name: 'SM 51-52 "Grote Zweden"', state: 'incomplete' },
            { name: 'NS Cl 1001-68 (SS ?)', state: 'incomplete' },
            { name: 'NS 3800 (streamlined)', state: 'incomplete' },
            { name: 'ON 30', state: 'incomplete' },
        ] },
    ],
}
const entries = parseBoard(board)

test('only open cards in roadmap lists are used, generic names are dropped', () => {
    assert.deepStrictEqual(entries.filter(e => !e.vehicle).map(e => e.name).sort(), ['Bigger servers', 'Colorblind mode', 'Keybinds', 'Phone support', 'Settings'])
})

test('vehicles match on any of their names, not on their category card', () => {
    const vehicle = text => match(text, entries.filter(e => e.vehicle)).map(e => e.name)
    assert.deepStrictEqual(vehicle('Add the NS 3300'), ['NS 3300'])
    assert.deepStrictEqual(vehicle('Can you add\nthe BR 50 please'), ['BR 50 (NS 4901-4906)'])
    assert.deepStrictEqual(vehicle('NS 4901-4906'), ['BR 50 (NS 4901-4906)'])
    assert.deepStrictEqual(vehicle('Grote Zweden when'), ['SM 51-52 "Grote Zweden"'])
    assert.deepStrictEqual(vehicle('New locomotives'), [])
    assert.deepStrictEqual(vehicle('Add the SS 13'), []) // the lone "SS" alias is too short to count
    assert.deepStrictEqual(vehicle('Add the Big Boy'), [])
    assert.deepStrictEqual(vehicle('Streamlined needs a new train'), []) // "(streamlined)" is a description, not a name
    assert.deepStrictEqual(vehicle('Trains with 30 wagons'), [])
    assert.deepStrictEqual(vehicle('NS 3800 please'), ['NS 3800 (streamlined)'])
    assert.deepStrictEqual(vehicle('Add the NS3300'), ['NS 3300']) // spacing between letters and numbers doesn't matter
    assert.deepStrictEqual(vehicle('br50 please'), ['BR 50 (NS 4901-4906)'])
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
