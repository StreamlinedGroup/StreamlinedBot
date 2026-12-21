const { handleLogButton } = require('../utility/suggestions.js')

module.exports = {
    data: {
        name: 'suggestion_ignore'
    },
    execute: interaction => handleLogButton(interaction, { remove: false, strike: false })
}
