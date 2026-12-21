const { handleLogButton } = require('../utility/suggestions.js')

module.exports = {
    data: {
        name: 'suggestion_delete_strike'
    },
    execute: interaction => handleLogButton(interaction, { remove: true, strike: true })
}
