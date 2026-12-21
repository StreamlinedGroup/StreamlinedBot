// Matches suggestion posts against the public Trello roadmap: features (cards and checklist items) and vehicles (the Vehicles list's checklists).
// shortcut: word-for-word matching; synonyms ("expand map" vs "Map expansion") are missed.
const { EmbedBuilder } = require('discord.js')

const BOARD_URL = 'https://trello.com/b/XRMAfup0.json'
const LISTS = ['Alpha', 'Beta', 'Full-release', 'Next Major Update', 'Added', 'Vehicles'] // prefix match, e.g. 'Next Major Update (0.12)'
const DONE_LIST = 'Added'
const VEHICLE_LIST = 'Vehicles'
const CACHE_MS = 60 * 60 * 1000
const STOPWORDS = new Set(('a an the and or of for to in on at with by from is are be can could would should please add adding make more new better ' +
    'improve improved improvement general system game feature option ability able i we you it this that').split(' '))

const words = text => text.toLowerCase()
    .replace(/(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/g, ' ') // "NS3300" = "NS 3300", "Mat54" = "Mat'54", "DE1" = "DE 1"
    .split(/[^a-z0-9]+/)
    .map(word => word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word)
    .filter(word => word && !STOPWORDS.has(word))

// Every name a vehicle goes by: 'BR 50 (NS 4901-4906)' -> 'BR 50', 'NS 4901-4906'; 'SM 51-52 "Grote Zweden"' -> 'SM 51-52', 'Grote Zweden'
// Brackets without a number are descriptions ("NS 3800 (streamlined)", "BB 300 (SNCF)"), not names
const vehicleNames = name => [name.replace(/\(.*?\)|".*?"/g, ''), ...[...name.matchAll(/\((.*?\d.*?)\)|"(.*?)"/g)].map(m => m[1] ?? m[2])]
// lone numbers ("ON 30" loses "on" as a stopword) and short codes like "SS" would match far too much
const usable = alias => alias.some(word => /[a-z]/.test(word)) && (alias.length > 1 || alias[0].length > 3 || /\d/.test(alias[0]))

exports.parseBoard = board => {
    const lists = new Map(board.lists.filter(list => !list.closed && LISTS.some(name => list.name.startsWith(name))).map(list => [list.id, list.name]))
    const entries = []
    for (const card of board.cards.filter(card => !card.closed && lists.has(card.idList))) {
        const list = lists.get(card.idList)
        const done = list === DONE_LIST
        const vehicle = list.startsWith(VEHICLE_LIST)
        if (!vehicle) entries.push({ name: card.name, url: card.shortUrl, list, done }) // vehicle cards are categories like "Locomotives"
        if (done) continue // checklists of finished cards are mostly town/detail lists that match too eagerly
        for (const checklist of board.checklists.filter(checklist => checklist.idCard === card.id))
            for (const item of checklist.checkItems) {
                const name = (vehicle ? item.name.split(' - ')[0].replace(/^.*:\s*/, '') : item.name).trim() // "NS 3300 - J15 sounds", "Alpha: NBDS118"
                entries.push({ name, card: card.name, url: card.shortUrl, list, done: item.state === 'complete', vehicle })
            }
    }
    return entries
        .map(entry => ({ ...entry, aliases: (entry.vehicle ? vehicleNames(entry.name) : [entry.name.replace(/\(.*?\)/g, '')]).map(words).filter(alias => alias.length && usable(alias)) }))
        .filter(entry => entry.aliases.length)
}

// An entry matches when every meaningful word of one of its names is in the text; most specific first, at most 3
exports.match = (text, entries) => {
    const textWords = new Set(words(text))
    const seen = new Set()
    return entries
        .map(entry => ({ entry, score: Math.max(0, ...entry.aliases.filter(alias => alias.every(word => textWords.has(word))).map(alias => alias.length)) }))
        .filter(({ score }) => score)
        .sort((a, b) => b.score - a.score)
        .map(({ entry }) => entry)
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

exports.findMatches = async (text, { vehiclesOnly = false } = {}) =>
    exports.match(text, (await getEntries()).filter(entry => !vehiclesOnly || entry.vehicle))

exports.reply = async (thread, matches) => {
    if (!matches.length) return
    const lines = matches.map(entry => `${entry.done ? 'Already in the game' : `Planned (${entry.list})`}: [${entry.name}](${entry.url})${entry.card ? ` in ${entry.card}` : ''}`)
    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('This might already be on our roadmap')
        .setDescription(lines.join('\n'))
        .setFooter({ text: 'Suggesting something different? Add more details so others can tell them apart.' })
    await thread.send({ embeds: [embed] })
}
