const { handleLogButton } = require('../utility/suggestions.js')

module.exports = {
    data: {
        name: 'suggestion_strike'
    },
    execute: interaction => handleLogButton(interaction, { remove: false, strike: true })
}
