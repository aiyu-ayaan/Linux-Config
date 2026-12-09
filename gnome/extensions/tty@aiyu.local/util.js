// Pure helpers (no GNOME imports), so test.mjs can run them under node.

// "Google Chrome" -> chrome, "Visual Studio Code" -> code: the last word is the one people say
export function shortAppName(name) {
    const words = (name ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (words.at(-1) ?? '?').slice(0, 10);
}

export function formatRate(bytesPerSec) {
    if (bytesPerSec < 1024)
        return `${Math.round(bytesPerSec)}B`;
    if (bytesPerSec < 1024 * 1024)
        return `${Math.round(bytesPerSec / 1024)}K`;
    return `${(bytesPerSec / 1024 / 1024).toFixed(1)}M`;
}

// Nearest window whose centre lies in direction dx (-1 left, 1 right); off-axis distance costs double
export function pickDirectional(cur, others, dx) {
    let best = null, bestScore = Infinity;
    for (const o of others) {
        const along = (o.x - cur.x) * dx, across = Math.abs(o.y - cur.y);
        if (along <= 0)
            continue;
        const score = along + 2 * across;
        if (score < bestScore) {
            bestScore = score;
            best = o;
        }
    }
    return best;
}

// shortcut.md -> [{title, rows: [[keys, action], ...]}]
export function parseShortcuts(md) {
    const sections = [];
    for (const line of md.split('\n')) {
        const h = line.match(/^##\s+(.*)/);
        if (h) {
            sections.push({title: h[1].trim(), rows: []});
            continue;
        }
        const cells = line.split('|').slice(1, -1).map(c => c.replace(/`|\*\*/g, '').trim());
        if (sections.length && cells.length >= 2 && !/^-+$/.test(cells[0]) && cells[0] !== 'Keys')
            sections.at(-1).rows.push([cells[0], cells[1]]);
    }
    return sections.filter(s => s.rows.length);
}
