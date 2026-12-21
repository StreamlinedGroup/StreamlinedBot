// Replies to suggestion posts whose title matches a card (or checklist item) on the public Trello roadmap.
// shortcut: matches on the title only, word-for-word; synonyms ("expand map" vs "Map expansion") are missed.
const { EmbedBuilder } = require('discord.js')

const BOARD_URL = 'https://trello.com/b/XRMAfup0.json'
const LISTS = ['Alpha', 'Beta', 'Full-release', 'Next Major Update', 'Added'] // prefix match, e.g. 'Next Major Update (0.12)'; Vehicles is left to the train filter
const DONE_LIST = 'Added'
const CACHE_MS = 60 * 60 * 1000
const STOPWORDS = new Set(('a an the and or of for to in on at with by from is are be can could would should please add adding make more new better ' +
    'improve improved improvement general system game feature option ability able i we you it this that').split(' '))

const words = text => text.toLowerCase()
    .replace(/\(.*?\)/g, '') // "Engine startup sound (is in progress)"
    .split(/[^a-z0-9]+/)
    .map(word => word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word)
    .filter(word => word && !STOPWORDS.has(word))

exports.parseBoard = board => {
    const lists = new Map(board.lists.filter(list => !list.closed && LISTS.some(name => list.name.startsWith(name))).map(list => [list.id, list.name]))
    const entries = []
    for (const card of board.cards.filter(card => !card.closed && lists.has(card.idList))) {
        const list = lists.get(card.idList)
        const done = list === DONE_LIST
        entries.push({ name: card.name, url: card.shortUrl, list, done })
        if (done) continue // checklists of finished cards are mostly town/detail lists that match too eagerly
        for (const checklist of board.checklists.filter(checklist => checklist.idCard === card.id))
            for (const item of checklist.checkItems)
                entries.push({ name: item.name.trim(), card: card.name, url: card.shortUrl, list, done: done || item.state === 'complete' })
    }
    return entries.map(entry => ({ ...entry, words: words(entry.name) })).filter(entry => entry.words.length)
}

// An entry matches when every meaningful word of it is in the title; most specific first, at most 3
exports.match = (title, entries) => {
    const titleWords = new Set(words(title))
    const seen = new Set()
    return entries
        .filter(entry => entry.words.every(word => titleWords.has(word)))
        .sort((a, b) => b.words.length - a.words.length)
        .filter(entry => !seen.has(entry.name.toLowerCase()) && seen.add(entry.name.toLowerCase()))
        .slice(0, 3)
}

let cache = { entries: [], loadedAt: 0 }
async function getEntries() {
    if (Date.now() - cache.loadedAt > CACHE_MS) {
        try {
            const response = await fetch(BOARD_URL, { signal: AbortSignal.timeout(10000) })
            if (!response.ok) throw new Error(`Trello returned ${response.status}`)
            cache = { entries: exports.parseBoard(await response.json()), loadedAt: Date.now() }
        } catch (error) {
            console.error('Could not load the roadmap, using the last copy:', error.message) // retried on the next post
        }
    }
    return cache.entries
}

exports.replyIfOnRoadmap = async thread => {
    const matches = exports.match(thread.name, await getEntries())
    if (!matches.length) return
    const lines = matches.map(entry => `${entry.done ? '✅ Already in the game' : `🗺️ Planned (${entry.list})`}: [${entry.name}](${entry.url})${entry.card ? ` in ${entry.card}` : ''}`)
    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('This might already be on our roadmap')
        .setDescription(lines.join('\n'))
        .setFooter({ text: 'Suggesting something different? Add more details so others can tell them apart.' })
    await thread.send({ embeds: [embed] })
}
