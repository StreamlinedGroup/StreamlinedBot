const connection = require('./connection.js')

function query(sql, values) {
    return new Promise((resolve, reject) => {
        connection.pool.query(sql, values, (err, result) => err ? reject(err) : resolve(result))
    })
}

// days: null = warning, 'permanent', or a number of days
exports.addStrike = async (user, guild, reason, moderator, thread, days) => {
    const banUntil = days === null ? 'NULL' : days === 'permanent' ? "'9999-12-31 00:00:00'" : 'DATE_ADD(NOW(), INTERVAL ? DAY)'
    const values = [user, guild, reason, moderator, thread]
    if (typeof days === 'number') values.push(days)
    return (await query(`INSERT INTO suggestion_strikes (user, guild, reason, moderator, thread, ban_until) VALUES (?, ?, ?, ?, ?, ${banUntil})`, values)).insertId
}

exports.countStrikes = async (user, guild) =>
    (await query('SELECT COUNT(*) AS count FROM suggestion_strikes WHERE user = ? AND guild = ? AND revoked = 0', [user, guild]))[0].count

exports.getStrike = async (id, guild) =>
    (await query('SELECT * FROM suggestion_strikes WHERE id = ? AND guild = ?', [id, guild]))[0] ?? null

exports.revoke = (id, guild) =>
    query('UPDATE suggestion_strikes SET revoked = 1 WHERE id = ? AND guild = ?', [id, guild])

exports.history = (user, guild) =>
    query('SELECT * FROM suggestion_strikes WHERE user = ? AND guild = ? ORDER BY date ASC', [user, guild])

exports.hasActiveBan = async (user, guild) =>
    (await query('SELECT 1 FROM suggestion_strikes WHERE user = ? AND guild = ? AND revoked = 0 AND lifted = 0 AND ban_until > NOW() LIMIT 1', [user, guild])).length > 0

exports.expiredBans = () =>
    query('SELECT * FROM suggestion_strikes WHERE revoked = 0 AND lifted = 0 AND ban_until <= NOW()')

exports.markLifted = id =>
    query('UPDATE suggestion_strikes SET lifted = 1 WHERE id = ?', [id])

exports.listTerms = async guild =>
    (await query('SELECT term FROM suggestion_filter WHERE guild = ? ORDER BY term', [guild])).map(row => row.term)

exports.addTerm = (guild, term) =>
    query('INSERT IGNORE INTO suggestion_filter (guild, term) VALUES (?, ?)', [guild, term])

exports.removeTerm = async (guild, term) =>
    (await query('DELETE FROM suggestion_filter WHERE guild = ? AND term = ?', [guild, term])).affectedRows > 0
