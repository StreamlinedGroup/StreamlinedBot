const { handleLogButton } = require('../utility/suggestions.js')

module.exports = {
    data: {
        name: 'suggestion_delete'
    },
    execute: interaction => handleLogButton(interaction, { remove: true, strike: false })
}
