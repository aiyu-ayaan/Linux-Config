// Reports every tab that plays media to the native host (host/media_bridge.py), which publishes each one as an
// MPRIS player. A tab joins once it becomes audible and stays, paused or not, until it has no media left or closes.
// The host sends back {cmd: 'toggle' | 'play' | 'pause', tab}.
const HOST = 'com.aiyu.media_bridge';
const known = new Set();
let port = null;
let last = '';

// Runs in the page: the longest media element with a source stands for the tab.
function probe() {
    const m = [...document.querySelectorAll('video, audio')].filter(e => e.currentSrc || e.src)
        .sort((a, b) => (b.duration || 0) - (a.duration || 0))[0];
    return m ? {paused: m.paused || m.ended} : null;
}

function control(action) {
    const m = [...document.querySelectorAll('video, audio')].filter(e => e.currentSrc || e.src)
        .sort((a, b) => (b.duration || 0) - (a.duration || 0))[0];
    if (!m)
        return;
    if (action === 'play' || (action === 'toggle' && m.paused))
        m.play();
    else
        m.pause();
}

async function state(tab) {
    try {
        const res = await chrome.scripting.executeScript({target: {tabId: tab.id, allFrames: true}, func: probe});
        const found = res.map(r => r.result).filter(Boolean);
        if (!found.length)
            return null;
        return {paused: found.every(f => f.paused)};
    } catch {
        return null; // chrome:// pages, closed tabs, pages still loading
    }
}

async function report() {
    for (const t of await chrome.tabs.query({audible: true}))
        known.add(t.id);
    const tabs = [];
    for (const id of [...known]) {
        const tab = await chrome.tabs.get(id).catch(() => null);
        const st = tab && await state(tab);
        if (!st) {
            known.delete(id);
            continue;
        }
        tabs.push({tab: id, title: tab.title.trim(), url: tab.url, paused: st.paused && !tab.audible});
    }
    const msg = JSON.stringify({tabs});
    if (msg !== last && connect()) {
        last = msg;
        port.postMessage({tabs});
    }
}

function connect() {
    if (port)
        return true;
    try {
        port = chrome.runtime.connectNative(HOST);
    } catch {
        return false;
    }
    last = '';
    port.onMessage.addListener(async m => {
        await chrome.scripting.executeScript({target: {tabId: m.tab, allFrames: true}, func: control, args: [m.cmd]})
            .catch(() => {});
        setTimeout(report, 300);
    });
    port.onDisconnect.addListener(() => {
        port = null;
    });
    return true;
}

chrome.tabs.onUpdated.addListener((id, change) => {
    if (change.audible)
        known.add(id);
    if ('audible' in change || 'title' in change)
        report();
});
chrome.tabs.onRemoved.addListener(id => known.delete(id) && report());
// The open native port keeps the service worker alive (Chrome 110+), so this timer keeps running.
setInterval(report, 2000);
connect();
report();
