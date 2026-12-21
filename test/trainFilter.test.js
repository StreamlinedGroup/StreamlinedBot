const test = require('node:test')
const assert = require('node:assert')
const { classify } = require('../src/utility/trainFilter.js')

const terms = ['VIRM', 'Class 66']

test('blocks train requests in the title', () => {
    assert.strictEqual(classify('Add new trains', ''), 'block')
    assert.strictEqual(classify('New loco idea', ''), 'block')
    assert.strictEqual(classify('Please add the Class 66', '', terms), 'block')
    assert.strictEqual(classify('VIRM', '', terms), 'block')
    assert.strictEqual(classify('Add Class 66 locomotive', ''), 'block')
})

test('filter terms ignore spacing and punctuation between their parts', () => {
    const t = ['big boy', 'NS3300', 'Citroën 2CV']
    assert.strictEqual(classify('bigboy please', '', t), 'block')
    assert.strictEqual(classify('The Big-Boy', '', t), 'block')
    assert.strictEqual(classify('Add NS 3300', '', t), 'block')
    assert.strictEqual(classify('class66', '', terms), 'block')
    assert.strictEqual(classify('citroen', '', t), null)
    assert.strictEqual(classify('Citroën 2 CV', '', t), 'block')
    assert.strictEqual(classify('big boyfriend', '', t), null) // still whole words
    assert.strictEqual(classify('NS 33000', '', t), null)
    assert.strictEqual(classify('Better UI', '', ['-', '  ']), null)
})

test('sends body requests and train mentions in the title to review', () => {
    assert.strictEqual(classify('My idea', 'You should add a new train'), 'review')
    assert.strictEqual(classify('My idea', 'the virm would be cool', terms), 'review')
    assert.strictEqual(classify('Trains are too slow', ''), 'review')
})

test('ignores suggestions that only involve trains', () => {
    assert.strictEqual(classify('Add a new train station', ''), null)
    assert.strictEqual(classify('Train doors close too fast', ''), null)
    assert.strictEqual(classify('Timetable board', 'add a timetable for trains at every stop'), null)
    assert.strictEqual(classify('Better UI', 'The menu is confusing'), null)
    assert.strictEqual(classify('Virmalia station', '', terms), null) // term must be a whole word
})
