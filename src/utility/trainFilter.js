// Decides whether a suggestion post asks for a new train. Pure, so it can be tested without Discord or the database.
// shortcut: regex intent detection misses creative phrasing; swap in an LLM classifier if the mod-review queue gets noisy.

const TRAIN = '(?:trains?|locos?|locomotives?|rolling ?stock|emus?|dmus?|multiple units?)'
// "new train station", "train doors" etc. are about something else than adding a train
const NOT_ABOUT_TRAIN = '(?!\\s+(?:stations?|stops?|lines?|routes?|tracks?|doors?|drivers?|horns?|sounds?|lights?|signals?|speeds?|schedules?|timetables?|services?|depots?))'
// up to 3 filler words ("add the BR 189 loco"); a preposition means the train is not the thing being added ("add a timetable for trains")
const FILLER = '(?:\\s+(?!(?:for|to|at|on|in|with|of|when|if|and|so)\\b)[\\w-]+){0,3}?'
const REQUEST = new RegExp(`\\b(?:add|adding|new|introduce|bring)\\b${FILLER}\\s+${TRAIN}\\b${NOT_ABOUT_TRAIN}`, 'i')
const MENTION = new RegExp(`\\b${TRAIN}\\b${NOT_ABOUT_TRAIN}`, 'i')

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function strong(text, terms) {
    return REQUEST.test(text) || terms.some(term => new RegExp(`(?<!\\w)${escape(term)}(?!\\w)`, 'i').test(text))
}

// terms: loco names/codes moderators added with /suggestion filter add
// Returns 'block' (remove automatically), 'review' (ask a moderator) or null
exports.classify = (title, body, terms = []) => {
    if (strong(title, terms)) return 'block'
    if (strong(body, terms) || MENTION.test(title)) return 'review'
    return null
}
