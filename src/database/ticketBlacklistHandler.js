const connection = require('./connection.js')

function query(sql, values) {
    return new Promise((resolve, reject) => {
        connection.pool.query(sql, values, (err, result) => err ? reject(err) : resolve(result))
    })
}

exports.getEntry = async (id, guild) =>
    (await query('SELECT * FROM ticket_blacklist WHERE id = ? AND guild = ?', [id, guild]))[0] ?? null

exports.add = (id, guild, reason, moderator) =>
    query('INSERT INTO ticket_blacklist (id, guild, reason, moderator) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE reason = VALUES(reason), moderator = VALUES(moderator), date = CURRENT_TIMESTAMP', [id, guild, reason, moderator])

exports.remove = async (id, guild) =>
    (await query('DELETE FROM ticket_blacklist WHERE id = ? AND guild = ?', [id, guild])).affectedRows > 0

exports.list = (guild) =>
    query('SELECT * FROM ticket_blacklist WHERE guild = ? ORDER BY date DESC', [guild])
