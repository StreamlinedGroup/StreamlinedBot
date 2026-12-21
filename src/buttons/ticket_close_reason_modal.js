const { closeTicket } = require('./ticket_close_confirm.js')

module.exports = {
    data: {
        name: 'ticket_close_reason_modal'
    },
    async execute(interaction) {
        await closeTicket(interaction, interaction.fields.getTextInputValue('reason'))
    }
}
