const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js')

const CARD_LIST_ID = process.env.TRELLO_DATA_ERASURE_LIST_ID // Trello list ID for data erasure requests, for now hardcoded

async function addTrelloCard(name, description, listId) {
    const params = new URLSearchParams({
        key: process.env.TRELLO_API_KEY,
        token: process.env.TRELLO_API_TOKEN,
        idList: listId,
        name: String(name),
        desc: description,
    })
    const response = await fetch(`https://api.trello.com/1/cards?${params}`, { method: 'POST' })
    if (!response.ok) throw new Error(`Trello API error ${response.status}: ${await response.text()}`)
    return response.json()
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('adddataerasure')
        .setDescription('Add data erasure request for a member')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setContexts(InteractionContextType.Guild)
        .addIntegerOption(option => option.setName('userid').setDescription('Roblox User ID').setRequired(true)),
    async execute(interaction) {
        const userID = interaction.options.getInteger('userid')
        if (userID) {
            await interaction.deferReply()
            addTrelloCard(userID, '', CARD_LIST_ID).then(card => {
                interaction.editReply(`Created data erasure request for Roblox User ID ${userID}: https://trello.com/c/${card.shortLink}`)
            }).catch(err => {
                interaction.editReply('There was an error creating the data erasure request.')
                console.log(err)
            })
        } else {
            interaction.reply('You must provide a valid Roblox User ID.')
        }
    }
};