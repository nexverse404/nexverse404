/* ─────────────────────────────────────────────────────────
   Discord presence — status indicator ONLY.
   Everything else on this card is static / GitHub powered.
   Offline (or unavailable) → "?" instead of an offline glyph.
   ───────────────────────────────────────────────────────── */

const DISCORD_ID = "1515281742066614355";

const STATES = {
	online: { src: "./public/status/online.svg", label: "Online" },
	idle: { src: "./public/status/idle.svg", label: "Idle" },
	dnd: { src: "./public/status/dnd.svg", label: "Do Not Disturb" },
	streaming: { src: "./public/status/streaming.svg", label: "Streaming" },
};

const statusBox = document.getElementById("status-box");
const statusImage = document.getElementById("status-image");
const statusGlyph = document.getElementById("status-glyph");

let current = null;

function setStatus(state) {
	if (state === current) return;
	current = state;

	const known = STATES[state];

	if (known) {
		statusImage.src = known.src;
		statusImage.hidden = false;
		statusGlyph.hidden = true;
		statusBox.setAttribute("aria-label", known.label);
		statusBox.dataset.state = state;
	} else {
		// offline / unknown / not in the Lanyard server → "?" and nothing else.
		// (We can't tell "offline" from "not monitored", so never claim offline.)
		statusImage.hidden = true;
		statusImage.removeAttribute("src");
		statusGlyph.hidden = false;
		statusBox.setAttribute("aria-label", "Offline — status unavailable");
		statusBox.dataset.state = "offline";
	}
}

function readPresence(data) {
	if (!data || !data.discord_user) return;

	let state = data.discord_status || "offline";

	const activities = Array.isArray(data.activities) ? data.activities : [];
	const streaming = activities.some(
		(a) =>
			a.type === 1 &&
			typeof a.url === "string" &&
			/(twitch\.tv|youtube\.com)/.test(a.url)
	);
	if (streaming) state = "streaming";

	setStatus(state);
}

/* ── REST first (instant paint), then socket for live updates ── */

async function primeStatus() {
	try {
		const res = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_ID}`, {
			cache: "no-store",
		});
		if (!res.ok) throw new Error(res.status);
		const json = await res.json();
		if (!json.success) throw new Error("not monitored");
		readPresence(json.data);
	} catch {
		setStatus(null);
	}
}

let retry = 2000;
let socket;

function connect() {
	clearTimeout(connect.timer);

	try {
		socket = new WebSocket("wss://api.lanyard.rest/socket");
	} catch {
		scheduleRetry();
		return;
	}

	socket.onopen = () => {
		retry = 2000;
		socket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_ID } }));
	};

	socket.onmessage = (event) => {
		let payload;
		try {
			payload = JSON.parse(event.data);
		} catch {
			return;
		}

		// op 1 = hello (heartbeat interval), op 0 = event
		if (payload.op === 1) {
			const interval = payload.d?.heartbeat_interval ?? 30000;
			clearInterval(connect.heartbeat);
			connect.heartbeat = setInterval(() => {
				if (socket?.readyState === WebSocket.OPEN) {
					socket.send(JSON.stringify({ op: 3 }));
				}
			}, interval);
			return;
		}

		if (payload.t === "INIT_STATE") {
			const data = payload.d?.discord_user ? payload.d : payload.d?.[DISCORD_ID];
			readPresence(data);
		}

		if (payload.t === "PRESENCE_UPDATE") {
			readPresence(payload.d);
		}
	};

	socket.onerror = () => setStatus(null);

	socket.onclose = () => {
		clearInterval(connect.heartbeat);
		setStatus(null); // dropped connection → "?" until we hear back
		scheduleRetry();
	};
}

function scheduleRetry() {
	clearTimeout(connect.timer);
	connect.timer = setTimeout(connect, retry);
	retry = Math.min(retry * 1.8, 60000);
}

function start() {
	primeStatus();
	connect();
}

document.addEventListener("visibilitychange", () => {
	if (document.visibilityState !== "visible") return;
	primeStatus();
	if (!socket || socket.readyState > WebSocket.OPEN) connect();
});

start();
